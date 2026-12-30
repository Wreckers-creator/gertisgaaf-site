import 'server-only'
import { sql } from '@/lib/db'
import type { AdminShoutout, Shoutout } from '@/lib/shoutouts-shared'

export * from '@/lib/shoutouts-shared'

const PUBLIC_LIMIT = 12
const PER_HOUR_LIMIT = 3
const SNAPSHOT_TTL_MS = 3000

let snap: { at: number; value: Shoutout[] } | null = null

export async function getApprovedShoutouts(): Promise<Shoutout[]> {
  if (snap && Date.now() - snap.at < SNAPSHOT_TTL_MS) return snap.value
  const value = (await sql`
    SELECT id, name, text FROM gg_shoutouts
    WHERE status = 'approved'
    ORDER BY approved_at DESC
    LIMIT ${PUBLIC_LIMIT}
  `) as Shoutout[]
  snap = { at: Date.now(), value }
  return value
}

export async function submitShoutout(name: string, text: string, ipHash: string) {
  const [{ recent }] = (await sql`
    SELECT COUNT(*)::int AS recent FROM gg_shoutouts
    WHERE ip_hash = ${ipHash} AND created_at > now() - interval '1 hour'
  `) as { recent: number }[]
  if (recent >= PER_HOUR_LIMIT) return { ok: false as const }
  await sql`INSERT INTO gg_shoutouts (name, text, ip_hash) VALUES (${name}, ${text}, ${ipHash})`
  return { ok: true as const }
}

export async function getAdminShoutouts(): Promise<AdminShoutout[]> {
  const rows = (await sql`
    SELECT id, name, text, status, created_at FROM gg_shoutouts
    WHERE status = 'pending' OR (status = 'approved' AND approved_at > now() - interval '30 days')
    ORDER BY (status = 'pending') DESC, created_at DESC
    LIMIT 100
  `) as { id: number; name: string; text: string; status: 'pending' | 'approved'; created_at: string }[]
  return rows.map((r) => ({ id: r.id, name: r.name, text: r.text, status: r.status, createdAt: r.created_at }))
}

export async function approveShoutout(id: number) {
  await sql`UPDATE gg_shoutouts SET status = 'approved', approved_at = now() WHERE id = ${id} AND status = 'pending'`
  snap = null
}

export async function removeShoutout(id: number) {
  await sql`DELETE FROM gg_shoutouts WHERE id = ${id}`
  snap = null
}
