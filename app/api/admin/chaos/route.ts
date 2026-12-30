import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { clearChaos, getAdminChaos, handleChaos } from '@/lib/chaos'

export const dynamic = 'force-dynamic'

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.enum(['approved', 'rejected', 'done', 'skipped']), id: z.number().int().positive() }),
  z.object({ action: z.literal('clear') }),
])

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  return Response.json({ items: await getAdminChaos() }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Ongeldige actie' }, { status: 400 })
  if (parsed.data.action === 'clear') await clearChaos()
  else await handleChaos(parsed.data.id, parsed.data.action)
  return Response.json({ items: await getAdminChaos() })
}
