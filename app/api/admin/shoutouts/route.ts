import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { approveShoutout, getAdminShoutouts, removeShoutout } from '@/lib/shoutouts'

export const dynamic = 'force-dynamic'

const actionSchema = z.object({
  action: z.enum(['approve', 'remove']),
  id: z.number().int().positive(),
})

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  return Response.json({ shoutouts: await getAdminShoutouts() }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Ongeldige actie' }, { status: 400 })
  if (parsed.data.action === 'approve') await approveShoutout(parsed.data.id)
  else await removeShoutout(parsed.data.id)
  return Response.json({ shoutouts: await getAdminShoutouts() })
}
