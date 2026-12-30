import { z } from 'zod'
import { getBellSub } from '@/lib/bell-perk'
import { getLobbyPublic, joinLobby, LOBBY_NAME_MAX } from '@/lib/lobby'

export const dynamic = 'force-dynamic'

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()

const bodySchema = z.object({
  name: z.string().transform(clean).pipe(z.string().min(2, 'Naam is te kort').max(LOBBY_NAME_MAX, 'Naam is te lang')),
  website: z.string().max(0).optional(),
})

const ownerKey = (subId: number) => `sub:${subId}`

export async function GET(req: Request) {
  const sub = await getBellSub(req)
  const lobby = await getLobbyPublic(sub ? ownerKey(sub.id) : null)
  return Response.json(
    { ...lobby, bell: Boolean(sub), name: sub?.gameName ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(req: Request) {
  const sub = await getBellSub(req)
  if (!sub) return Response.json({ error: 'Zet eerst het belletje aan.' }, { status: 403 })
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldige naam' }, { status: 400 })
  }
  const key = ownerKey(sub.id)
  const result = await joinLobby(parsed.data.name, key)
  if (!result.ok) return Response.json({ error: result.error }, { status: 409 })
  return Response.json({ ...(await getLobbyPublic(key)), bell: true, name: sub.gameName })
}
