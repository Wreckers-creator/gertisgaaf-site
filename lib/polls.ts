import { sql } from '@/lib/db'

export type PollOption = { id: number; label: string; votes: number }
export type Poll = {
  id: number
  question: string
  status: 'open' | 'closed'
  createdAt: string
  closedAt: string | null
  total: number
  options: PollOption[]
  myVote: number | null
}

type PollRow = { id: number; question: string; status: 'open' | 'closed'; created_at: string; closed_at: string | null }

async function hydrate(rows: PollRow[], voter?: string): Promise<Poll[]> {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const options = (await sql`
    SELECT o.id, o.poll_id, o.label, COUNT(v.voter_hash)::int AS votes
    FROM gg_poll_options o
    LEFT JOIN gg_poll_votes v ON v.option_id = o.id
    WHERE o.poll_id = ANY(${ids})
    GROUP BY o.id
    ORDER BY o.poll_id, o.position
  `) as { id: number; poll_id: number; label: string; votes: number }[]
  const mine = voter
    ? ((await sql`SELECT poll_id, option_id FROM gg_poll_votes WHERE voter_hash = ${voter} AND poll_id = ANY(${ids})`) as {
        poll_id: number
        option_id: number
      }[])
    : []

  return rows.map((r) => {
    const opts = options.filter((o) => o.poll_id === r.id).map(({ id, label, votes }) => ({ id, label, votes }))
    return {
      id: r.id,
      question: r.question,
      status: r.status,
      createdAt: r.created_at,
      closedAt: r.closed_at,
      total: opts.reduce((sum, o) => sum + o.votes, 0),
      options: opts,
      myVote: mine.find((m) => m.poll_id === r.id)?.option_id ?? null,
    }
  })
}

// Viewers poll every 200ms. One shared snapshot per ~150ms keeps DB load independent of viewer count.
const SNAPSHOT_TTL_MS = 150
const MISSING_VOTE_TTL_MS = 2000
let snapshot: { at: number; poll: Poll | null } | null = null
let inflight: Promise<Poll | null> | null = null
const voteCache = new Map<string, { optionId: number | null; at: number }>()

export function invalidatePollCache() {
  snapshot = null
}

async function loadSnapshot(): Promise<Poll | null> {
  if (snapshot && Date.now() - snapshot.at < SNAPSHOT_TTL_MS) return snapshot.poll
  inflight ??= (async () => {
    const rows = (await sql`
      SELECT id, question, status, created_at, closed_at FROM gg_polls
      ORDER BY (status = 'open') DESC, created_at DESC
      LIMIT 1
    `) as PollRow[]
    const poll = (await hydrate(rows))[0] ?? null
    snapshot = { at: Date.now(), poll }
    return poll
  })()
    .catch((error) => {
      // A brief database hiccup should not blank the live poll; serve the last known standings.
      if (snapshot) return snapshot.poll
      throw error
    })
    .finally(() => {
    inflight = null
  })
  return inflight
}

async function myVoteFor(pollId: number, voter: string): Promise<number | null> {
  const key = `${pollId}:${voter}`
  const cached = voteCache.get(key)
  if (cached && (cached.optionId !== null || Date.now() - cached.at < MISSING_VOTE_TTL_MS)) return cached.optionId
  const [row] = (await sql`SELECT option_id FROM gg_poll_votes WHERE poll_id = ${pollId} AND voter_hash = ${voter}`) as {
    option_id: number
  }[]
  const optionId = row?.option_id ?? null
  if (voteCache.size > 50_000) voteCache.clear()
  voteCache.set(key, { optionId, at: Date.now() })
  return optionId
}

export async function getCurrentPoll(voter?: string): Promise<Poll | null> {
  const poll = await loadSnapshot()
  if (!poll || !voter) return poll
  return { ...poll, myVote: await myVoteFor(poll.id, voter) }
}

export async function getPollHistory(limit = 10): Promise<Poll[]> {
  const rows = (await sql`
    SELECT id, question, status, created_at, closed_at FROM gg_polls
    ORDER BY created_at DESC LIMIT ${limit}
  `) as PollRow[]
  return hydrate(rows)
}

export async function votePoll(optionId: number, voter: string) {
  const rows = (await sql`
    INSERT INTO gg_poll_votes (poll_id, option_id, voter_hash)
    SELECT o.poll_id, o.id, ${voter}
    FROM gg_poll_options o JOIN gg_polls p ON p.id = o.poll_id
    WHERE o.id = ${optionId} AND p.status = 'open'
    ON CONFLICT (poll_id, voter_hash) DO NOTHING
    RETURNING poll_id
  `) as { poll_id: number }[]
  if (rows.length) {
    voteCache.set(`${rows[0].poll_id}:${voter}`, { optionId, at: Date.now() })
    invalidatePollCache()
    return { ok: true as const }
  }
  const open = (await sql`
    SELECT 1 FROM gg_poll_options o JOIN gg_polls p ON p.id = o.poll_id WHERE o.id = ${optionId} AND p.status = 'open'
  `) as unknown[]
  return { ok: false as const, reason: open.length ? ('already' as const) : ('closed' as const) }
}

export async function createPoll(question: string, options: string[]) {
  await sql`UPDATE gg_polls SET status = 'closed', closed_at = now() WHERE status = 'open'`
  const [poll] = (await sql`INSERT INTO gg_polls (question) VALUES (${question}) RETURNING id`) as { id: number }[]
  const positions = options.map((_, i) => i)
  await sql`
    INSERT INTO gg_poll_options (poll_id, position, label)
    SELECT ${poll.id}, p, l FROM unnest(${positions}::int[], ${options}::text[]) AS t(p, l)
  `
  invalidatePollCache()
}

export async function closePoll(id: number) {
  await sql`UPDATE gg_polls SET status = 'closed', closed_at = now() WHERE id = ${id} AND status = 'open'`
  invalidatePollCache()
}

export async function reopenPoll(id: number) {
  await sql`UPDATE gg_polls SET status = 'closed', closed_at = now() WHERE status = 'open' AND id <> ${id}`
  await sql`UPDATE gg_polls SET status = 'open', closed_at = NULL WHERE id = ${id}`
  invalidatePollCache()
}

export async function deletePoll(id: number) {
  await sql`DELETE FROM gg_polls WHERE id = ${id}`
  invalidatePollCache()
}
