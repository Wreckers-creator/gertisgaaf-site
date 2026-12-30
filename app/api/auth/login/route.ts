import { z } from 'zod'
import {
  createSession,
  ipHash,
  isLoginBlocked,
  recordFailedLogin,
  SESSION_COOKIE,
  SESSION_DAYS,
  verifyPassword,
} from '@/lib/auth'

const bodySchema = z.object({ password: z.string().min(1).max(200) })

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Vul je wachtwoord in' }, { status: 400 })

  const hash = ipHash(req)
  if (await isLoginBlocked(hash)) {
    return Response.json({ error: 'Te vaak fout geprobeerd. Wacht een kwartier.' }, { status: 429 })
  }

  if (!(await verifyPassword(parsed.data.password))) {
    await recordFailedLogin(hash)
    return Response.json({ error: 'Wachtwoord klopt niet' }, { status: 401 })
  }

  const token = await createSession()
  const res = Response.json({ ok: true })
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${SESSION_DAYS * 86400}`,
  )
  return res
}
