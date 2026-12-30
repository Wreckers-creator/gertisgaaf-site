import 'server-only'
import { sql } from '@/lib/db'
import type {
  AdminQuestion,
  Announcement,
  AnnouncementLink,
  NextStream,
  PublicQuestion,
  PublicSettings,
} from '@/lib/push-shared'
import { getLiveStatus, type LiveStatus, type Platform } from '@/lib/live'
import { decideNextStream, LIVE_COUNTS_FROM_MS, type StoredNextStream } from '@/lib/next-stream-rules'

export * from '@/lib/push-shared'

const SNAPSHOT_TTL_MS = 2000
let settingsSnap: { at: number; value: PublicSettings } | null = null
let questionSnap: { at: number; value: Omit<PublicQuestion, 'answered'> | null } | null = null

function invalidate() {
  settingsSnap = null
  questionSnap = null
}

export async function getSettings(): Promise<PublicSettings> {
  if (settingsSnap && Date.now() - settingsSnap.at < SNAPSHOT_TTL_MS) return settingsSnap.value
  const rows = (await sql`
    SELECT key, value FROM gg_settings WHERE key IN ('ideas_open', 'announcement', 'next_stream')
  `) as {
    key: string
    value: unknown
  }[]
  const ideas = rows.find((r) => r.key === 'ideas_open')
  const ann = rows.find((r) => r.key === 'announcement')?.value as Announcement | null | undefined
  const next = rows.find((r) => r.key === 'next_stream')?.value as StoredNextStream | null | undefined
  const nextValid = next?.at && (await nextStreamStillRelevant(next)) ? { at: next.at, title: next.title ?? '' } : null
  const value: PublicSettings = {
    ideasOpen: ideas ? ideas.value !== false : true,
    announcement: ann && ann.text ? ann : null,
    nextStream: nextValid,
  }
  settingsSnap = { at: Date.now(), value }
  return value
}

async function nextStreamStillRelevant(next: StoredNextStream): Promise<boolean> {
  const now = Date.now()
  const at = Date.parse(next.at)
  let status: LiveStatus | null = null
  if (Number.isFinite(at) && now >= at - LIVE_COUNTS_FROM_MS) {
    try {
      status = await getLiveStatus()
    } catch (e) {
      console.error('[push] live-status voor volgende stream mislukt:', e instanceof Error ? e.message : e)
    }
  }
  const { visible, markLive } = decideNextStream(next, now, status)
  if (markLive) await markNextStreamLive(next.at, markLive, next.livePlatforms)
  return visible
}

/** Called every minute by the cron, so the live moment is saved even when nobody visits during the stream. */
export async function trackNextStream() {
  settingsSnap = null
  await getSettings()
}

async function markNextStreamLive(at: string, platforms: Platform[], earlier: Platform[] = []) {
  const all = [...new Set([...earlier, ...platforms])]
  try {
    await sql`
      UPDATE gg_settings
      SET value = value || jsonb_build_object('lastLiveAt', ${new Date().toISOString()}::text, 'livePlatforms', ${JSON.stringify(all)}::jsonb),
          updated_at = now()
      WHERE key = 'next_stream' AND value->>'at' = ${at}
    `
  } catch (e) {
    console.error('[push] live-moment opslaan mislukt:', e instanceof Error ? e.message : e)
  }
}

async function setSetting(key: string, value: unknown) {
  await sql`
    INSERT INTO gg_settings (key, value, updated_at) VALUES (${key}, ${JSON.stringify(value)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
  `
  invalidate()
}

export const setIdeasOpen = (open: boolean) => setSetting('ideas_open', open)

export function setAnnouncement(text: string, link: AnnouncementLink) {
  return setSetting('announcement', { text, link, updatedAt: new Date().toISOString() } satisfies Announcement)
}

export const clearAnnouncement = () => setSetting('announcement', null)

export const setNextStream = (at: Date, title: string) =>
  setSetting('next_stream', { at: at.toISOString(), title } satisfies NextStream)

export const clearNextStream = () => setSetting('next_stream', null)

/** Converts a wall-clock date/time in Amsterdam to the matching UTC instant (DST-aware). */
export function amsterdamToUtc(date: string, time: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const t = /^(\d{2}):(\d{2})$/.exec(time)
  if (!m || !t) return null
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +t[1], +t[2])
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Amsterdam',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  const offsetAt = (instant: number) => {
    const p = Object.fromEntries(fmt.formatToParts(instant).map((x) => [x.type, x.value]))
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - instant
  }
  let guess = wall - offsetAt(wall)
  guess = wall - offsetAt(guess)
  return Number.isNaN(guess) ? null : new Date(guess)
}

async function loadOpenQuestion() {
  if (questionSnap && Date.now() - questionSnap.at < SNAPSHOT_TTL_MS) return questionSnap.value
  const [row] = (await sql`
    SELECT q.id, q.question, a.name AS f_name, a.text AS f_text
    FROM gg_questions q
    LEFT JOIN gg_question_answers a ON a.id = q.featured_answer_id
    WHERE q.status = 'open'
    LIMIT 1
  `) as { id: number; question: string; f_name: string | null; f_text: string | null }[]
  const value = row
    ? {
        id: row.id,
        question: row.question,
        featured: row.f_name && row.f_text ? { name: row.f_name, text: row.f_text } : null,
      }
    : null
  questionSnap = { at: Date.now(), value }
  return value
}

export async function getOpenQuestion(voter: string): Promise<PublicQuestion | null> {
  const q = await loadOpenQuestion()
  if (!q) return null
  const mine = (await sql`
    SELECT 1 FROM gg_question_answers WHERE question_id = ${q.id} AND voter_hash = ${voter}
  `) as unknown[]
  return { ...q, answered: mine.length > 0 }
}

export async function answerQuestion(questionId: number, name: string, text: string, voter: string) {
  const rows = (await sql`
    INSERT INTO gg_question_answers (question_id, name, text, voter_hash)
    SELECT id, ${name}, ${text}, ${voter} FROM gg_questions WHERE id = ${questionId} AND status = 'open'
    ON CONFLICT (question_id, voter_hash) DO NOTHING
    RETURNING id
  `) as { id: number }[]
  if (rows.length) return { ok: true as const }
  const open = (await sql`SELECT 1 FROM gg_questions WHERE id = ${questionId} AND status = 'open'`) as unknown[]
  return { ok: false as const, reason: open.length ? ('already' as const) : ('closed' as const) }
}

export async function getAdminQuestions(): Promise<AdminQuestion[]> {
  const qs = (await sql`
    SELECT id, question, status, created_at, featured_answer_id FROM gg_questions
    ORDER BY (status = 'open') DESC, created_at DESC LIMIT 10
  `) as { id: number; question: string; status: 'open' | 'closed'; created_at: string; featured_answer_id: number | null }[]
  if (!qs.length) return []
  const ids = qs.map((q) => q.id)
  const answers = (await sql`
    SELECT id, question_id, name, text, created_at FROM (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY question_id ORDER BY created_at DESC) AS rn
      FROM gg_question_answers WHERE question_id = ANY(${ids})
    ) t WHERE rn <= 200 ORDER BY created_at DESC
  `) as { id: number; question_id: number; name: string; text: string; created_at: string }[]
  const totals = (await sql`
    SELECT question_id, COUNT(*)::int AS total FROM gg_question_answers WHERE question_id = ANY(${ids}) GROUP BY question_id
  `) as { question_id: number; total: number }[]
  return qs.map((q) => ({
    id: q.id,
    question: q.question,
    status: q.status,
    createdAt: q.created_at,
    featuredAnswerId: q.featured_answer_id,
    total: totals.find((t) => t.question_id === q.id)?.total ?? 0,
    answers: answers
      .filter((a) => a.question_id === q.id)
      .map((a) => ({ id: a.id, name: a.name, text: a.text, createdAt: a.created_at })),
  }))
}

export async function createQuestion(question: string) {
  await sql`UPDATE gg_questions SET status = 'closed', closed_at = now() WHERE status = 'open'`
  await sql`INSERT INTO gg_questions (question) VALUES (${question})`
  invalidate()
}

export async function closeQuestion(id: number) {
  await sql`UPDATE gg_questions SET status = 'closed', closed_at = now() WHERE id = ${id}`
  invalidate()
}

export async function reopenQuestion(id: number) {
  await sql`UPDATE gg_questions SET status = 'closed', closed_at = now() WHERE status = 'open' AND id <> ${id}`
  await sql`UPDATE gg_questions SET status = 'open', closed_at = NULL WHERE id = ${id}`
  invalidate()
}

export async function deleteQuestion(id: number) {
  await sql`DELETE FROM gg_questions WHERE id = ${id}`
  invalidate()
}

export async function featureAnswer(questionId: number, answerId: number | null) {
  await sql`
    UPDATE gg_questions SET featured_answer_id = ${answerId}
    WHERE id = ${questionId}
      AND (${answerId}::int IS NULL OR EXISTS (
        SELECT 1 FROM gg_question_answers WHERE id = ${answerId}::int AND question_id = ${questionId}
      ))
  `
  invalidate()
}

export async function deleteAnswer(answerId: number) {
  await sql`UPDATE gg_questions SET featured_answer_id = NULL WHERE featured_answer_id = ${answerId}`
  await sql`DELETE FROM gg_question_answers WHERE id = ${answerId}`
  invalidate()
}
