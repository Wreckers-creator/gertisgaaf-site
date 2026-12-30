import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { closePoll, createPoll, deletePoll, getPollHistory, reopenPoll } from '@/lib/polls'

export const dynamic = 'force-dynamic'

const id = z.number().int().positive()
const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    question: z.string().trim().min(3, 'Vraag is te kort').max(140, 'Vraag is te lang'),
    options: z
      .array(z.string().trim().min(1).max(60, 'Optie is te lang'))
      .min(2, 'Minimaal 2 opties')
      .max(6, 'Maximaal 6 opties')
      .refine((o) => new Set(o.map((x) => x.toLowerCase())).size === o.length, 'Opties moeten verschillend zijn'),
  }),
  z.object({ action: z.literal('close'), id }),
  z.object({ action: z.literal('reopen'), id }),
  z.object({ action: z.literal('delete'), id }),
])

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  return Response.json({ polls: await getPollHistory() }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldige actie' }, { status: 400 })
  const a = parsed.data
  if (a.action === 'create') await createPoll(a.question, a.options)
  else if (a.action === 'close') await closePoll(a.id)
  else if (a.action === 'reopen') await reopenPoll(a.id)
  else await deletePoll(a.id)
  return Response.json({ polls: await getPollHistory() })
}
