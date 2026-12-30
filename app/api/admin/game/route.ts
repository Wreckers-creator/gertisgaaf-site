import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { deleteScore, getAdminScores, resetScores } from '@/lib/game'

export const dynamic = 'force-dynamic'

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('delete'), id: z.number().int().positive() }),
  z.object({ action: z.literal('reset') }),
])

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  return Response.json(await getAdminScores(), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Ongeldige invoer' }, { status: 400 })
  if (parsed.data.action === 'delete') await deleteScore(parsed.data.id)
  else await resetScores()
  return Response.json({ ok: true })
}
