import { randomBytes } from 'node:crypto'
import { sha256 } from '@/lib/auth'
import { sql } from '@/lib/db'

const BELL_COOKIE = 'gg_bell'
const BELL_COOKIE_DAYS = 365

export async function createBellDevice(subId: number) {
  const token = randomBytes(24).toString('base64url')
  await sql.query('INSERT INTO gg_bell_devices (token_hash, sub_id) VALUES ($1, $2)', [sha256(token), subId])
  return `${BELL_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${BELL_COOKIE_DAYS * 86400}`
}

function readBellCookie(req: Request) {
  const cookie = req.headers.get('cookie') ?? ''
  const match = cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${BELL_COOKIE}=`))
  return match ? decodeURIComponent(match.slice(BELL_COOKIE.length + 1)) : undefined
}

export type BellSub = { id: number; gameName: string | null }

export async function getBellSub(req: Request): Promise<BellSub | null> {
  const token = readBellCookie(req)
  if (!token || !/^[A-Za-z0-9_-]{30,40}$/.test(token)) return null
  const rows = await sql.query(
    `SELECT s.id, s.game_name FROM gg_bell_devices d JOIN gg_notify_subs s ON s.id = d.sub_id
     WHERE d.token_hash = $1 AND s.verified`,
    [sha256(token)],
  )
  const row = rows[0]
  return row ? { id: row.id as number, gameName: (row.game_name as string | null) ?? null } : null
}
