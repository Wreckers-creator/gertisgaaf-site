import { destroySession, readSessionCookie, SESSION_COOKIE } from '@/lib/auth'

export async function POST(req: Request) {
  await destroySession(readSessionCookie(req))
  const res = Response.json({ ok: true })
  res.headers.append('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`)
  return res
}
