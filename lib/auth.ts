import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { sql } from '@/lib/db'

const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>

export const SESSION_COOKIE = 'gg_session'
export const SESSION_DAYS = 30
const MAX_FAILED_LOGINS = 8
const LOGIN_WINDOW_MINUTES = 15

export function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
}

export function ipHash(req: Request) {
  return sha256(`gg:${clientIp(req)}`)
}

export async function isSessionValid(token: string | undefined) {
  if (!token || token.length < 32) return false
  const rows = await sql.query('SELECT 1 FROM gg_sessions WHERE token_hash = $1 AND expires_at > now()', [sha256(token)])
  return rows.length > 0
}

export function readSessionCookie(req: Request) {
  const cookie = req.headers.get('cookie') ?? ''
  const match = cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${SESSION_COOKIE}=`))
  return match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined
}

export async function requireAdmin(req: Request) {
  return isSessionValid(readSessionCookie(req))
}

export async function isLoginBlocked(hash: string) {
  const rows = await sql.query(
    `SELECT count(*)::int AS n FROM gg_login_attempts WHERE ip_hash = $1 AND created_at > now() - interval '${LOGIN_WINDOW_MINUTES} minutes'`,
    [hash],
  )
  return (rows[0]?.n ?? 0) >= MAX_FAILED_LOGINS
}

export async function recordFailedLogin(hash: string) {
  await sql.query('INSERT INTO gg_login_attempts (ip_hash) VALUES ($1)', [hash])
}

export async function verifyPassword(password: string) {
  const rows = await sql.query(`SELECT value FROM gg_admin WHERE key = 'password'`)
  const stored = rows[0]?.value as string | undefined
  if (!stored) return false
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const expected = Buffer.from(hash, 'hex')
  const actual = await scryptAsync(password, salt, expected.length)
  return timingSafeEqual(actual, expected)
}

export async function createSession() {
  const token = randomBytes(32).toString('base64url')
  await sql.query(`INSERT INTO gg_sessions (token_hash, expires_at) VALUES ($1, now() + interval '${SESSION_DAYS} days')`, [sha256(token)])
  await sql.query('DELETE FROM gg_sessions WHERE expires_at < now()')
  return token
}

export async function destroySession(token: string | undefined) {
  if (token) await sql.query('DELETE FROM gg_sessions WHERE token_hash = $1', [sha256(token)])
}
