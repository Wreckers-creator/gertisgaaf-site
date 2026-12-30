import 'server-only'
import { sql } from '@/lib/db'

export const LOBBY_NAME_MAX = 24

export type LobbyPublic = {
  open: boolean
  waiting: number
  current: string | null
  mine: 'waiting' | 'picked' | null
}

export type LobbyAdmin = {
  open: boolean
  waiting: number
  current: { id: number; name: string } | null
  done: string[]
}

async function isOpen() {
  const [row] = (await sql`SELECT open FROM gg_lobby_state WHERE id = 1`) as { open: boolean }[]
  return row?.open ?? false
}

async function counts() {
  const [row] = (await sql`
    SELECT COUNT(*) FILTER (WHERE status = 'waiting')::int AS waiting FROM gg_lobby
  `) as { waiting: number }[]
  const [current] = (await sql`
    SELECT id, name FROM gg_lobby WHERE status = 'picked' ORDER BY picked_at DESC LIMIT 1
  `) as { id: number; name: string }[]
  return { waiting: row.waiting, current: current ?? null }
}

export async function getLobbyPublic(ownerKey: string | null): Promise<LobbyPublic> {
  const open = await isOpen()
  if (!open) return { open, waiting: 0, current: null, mine: null }
  const { waiting, current } = await counts()
  const [mine] = ownerKey
    ? ((await sql`
        SELECT status FROM gg_lobby WHERE ip_hash = ${ownerKey} AND status IN ('waiting', 'picked') LIMIT 1
      `) as { status: 'waiting' | 'picked' }[])
    : []
  return { open, waiting, current: current?.name ?? null, mine: mine?.status ?? null }
}

/** ownerKey identifies the bell subscriber; one active sign-up per subscriber, again allowed once played. */
export async function joinLobby(name: string, ownerKey: string) {
  if (!(await isOpen())) return { ok: false as const, error: 'Aanmelden is nu dicht.' }
  const rows = await sql`
    INSERT INTO gg_lobby (name, ip_hash) VALUES (${name}, ${ownerKey})
    ON CONFLICT (ip_hash) WHERE status IN ('waiting', 'picked') DO NOTHING
    RETURNING id
  `
  if (rows.length === 0) return { ok: false as const, error: 'Je staat er al in!' }
  return { ok: true as const }
}

export async function getLobbyAdmin(): Promise<LobbyAdmin> {
  const open = await isOpen()
  const { waiting, current } = await counts()
  const done = (await sql`
    SELECT name FROM gg_lobby WHERE status = 'done' ORDER BY picked_at DESC LIMIT 20
  `) as { name: string }[]
  return { open, waiting, current, done: done.map((d) => d.name) }
}

export async function setLobbyOpen(open: boolean) {
  await sql`UPDATE gg_lobby_state SET open = ${open} WHERE id = 1`
}

export async function pickNext() {
  await sql`UPDATE gg_lobby SET status = 'done' WHERE status = 'picked'`
  await sql`
    UPDATE gg_lobby SET status = 'picked', picked_at = now()
    WHERE id = (SELECT id FROM gg_lobby WHERE status = 'waiting' ORDER BY random() LIMIT 1)
  `
}

export async function clearLobby() {
  await sql`DELETE FROM gg_lobby`
}
