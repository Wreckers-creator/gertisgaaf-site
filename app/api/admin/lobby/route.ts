import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { clearLobby, getLobbyAdmin, pickNext, setLobbyOpen } from '@/lib/lobby'

export const dynamic = 'force-dynamic'

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('open'), open: z.boolean() }),
  z.object({ action: z.literal('next') }),
  z.object({ action: z.literal('clear') }),
])

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  return Response.json(await getLobbyAdmin(), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Ongeldige actie' }, { status: 400 })
  const a = parsed.data
  if (a.action === 'open') await setLobbyOpen(a.open)
  else if (a.action === 'next') await pickNext()
  else await clearLobby()
  return Response.json(await getLobbyAdmin())
}
