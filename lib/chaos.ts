import 'server-only'
import { sql } from '@/lib/db'
import { CHAOS_MAX_PER_STREAM, chaosLabel, type AdminChaosItem, type ChaosItem, type ChaosStatus } from '@/lib/chaos-shared'

export * from '@/lib/chaos-shared'

const SNAPSHOT_TTL_MS = 3000
let snap: { at: number; value: ChaosItem[] } | null = null
let ensured = false

async function ensureChaos() {
  if (ensured) return
  await sql`ALTER TABLE gg_chaos ADD COLUMN IF NOT EXISTS challenge text`
  await sql`ALTER TABLE gg_chaos DROP CONSTRAINT IF EXISTS gg_chaos_status_check`
  await sql`ALTER TABLE gg_chaos ADD CONSTRAINT gg_chaos_status_check CHECK (status IN ('pending','approved','rejected','done','skipped'))`
  ensured = true
}

type Row = { id: number; option_id: string; challenge: string | null; name?: string; status: ChaosStatus; created_at?: string }

function toItem(r: Row): ChaosItem {
  const challenge = r.challenge?.trim() ? r.challenge.trim() : null
  return { id: r.id, optionId: r.option_id, challenge, label: challenge ?? chaosLabel(r.option_id), emoji: '🎮', name: r.name ?? '', status: r.status, createdAt: r.created_at ?? '' }
}

// Publiek ziet alleen door Luuk goedgekeurde in-game challenges (+ recent gedaan). Geen limiet op totaal.
export async function getPublicQueue(): Promise<ChaosItem[]> {
  if (snap && Date.now() - snap.at < SNAPSHOT_TTL_MS) return snap.value
  await ensureChaos()
  const rows = (await sql`
    SELECT id, option_id, challenge, name, status, created_at FROM gg_chaos
    WHERE status = 'approved' OR (status = 'done' AND handled_at > now() - interval '2 hours')
    ORDER BY (status = 'approved') DESC, created_at ASC
  `) as Row[]
  const value = rows.map(toItem)
  snap = { at: Date.now(), value }
  return value
}

// Bezoekers typen zelf een in-game challenge. Geen limiet op totaal aantal of aantal mensen;
// alleen max 2 per stream (streamdag, Europe/Amsterdam) per persoon (naam of ip).
export async function submitChaos(challenge: string, name: string, ipHash: string) {
  await ensureChaos()
  const text = challenge.trim().slice(0, 140)
  if (text.length < 3) return { ok: false as const, reason: 'invalid' as const }
  const [{ mine }] = (await sql`
    SELECT COUNT(*)::int AS mine FROM gg_chaos
    WHERE status <> 'rejected'
      AND created_at >= date_trunc('day', now() AT TIME ZONE 'Europe/Amsterdam') AT TIME ZONE 'Europe/Amsterdam'
      AND (ip_hash = ${ipHash} OR lower(name) = lower(${name}))
  `) as { mine: number }[]
  if (mine >= CHAOS_MAX_PER_STREAM) return { ok: false as const, reason: 'limit' as const }
  await sql`INSERT INTO gg_chaos (option_id, challenge, name, ip_hash, status) VALUES ('custom', ${text}, ${name}, ${ipHash}, 'pending')`
  snap = null
  return { ok: true as const }
}

// Luuk ziet ALLE challenges: eerst alles wat nog goedgekeurd moet worden, daarna de goedgekeurde wachtrij. Geen limiet.
export async function getAdminChaos(): Promise<AdminChaosItem[]> {
  await ensureChaos()
  const rows = (await sql`
    SELECT id, option_id, challenge, name, status, created_at FROM gg_chaos
    WHERE status IN ('pending', 'approved')
    ORDER BY (status = 'pending') DESC, created_at ASC
  `) as Row[]
  return rows.map((r) => ({ ...toItem(r), name: r.name ?? '', createdAt: r.created_at ?? '' }))
}

export async function handleChaos(id: number, status: 'approved' | 'rejected' | 'done' | 'skipped') {
  await ensureChaos()
  if (status === 'approved' || status === 'rejected') {
    await sql`UPDATE gg_chaos SET status = ${status}, handled_at = CASE WHEN ${status} = 'rejected' THEN now() ELSE handled_at END WHERE id = ${id} AND status = 'pending'`
  } else {
    await sql`UPDATE gg_chaos SET status = ${status}, handled_at = now() WHERE id = ${id} AND status IN ('pending', 'approved')`
  }
  snap = null
}

export async function clearChaos() {
  await ensureChaos()
  await sql`UPDATE gg_chaos SET status = 'skipped', handled_at = now() WHERE status IN ('pending', 'approved')`
  snap = null
}
