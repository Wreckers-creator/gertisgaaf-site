import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { getAdminState, runAdminAction } from '@/lib/community'

export const dynamic = 'force-dynamic'

const position = z.number().int().min(0).max(24)
const id = z.number().int().positive()
const text = z.string().trim().min(2).max(120)

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('moderate'), id, status: z.enum(['approved', 'rejected']) }),
  z.object({ action: z.literal('edit'), id, text }),
  z.object({ action: z.literal('newCard'), title: z.string().trim().min(2).max(60) }),
  z
    .object({ action: z.literal('place'), position, challengeId: id.optional(), text: text.optional() })
    .refine((v) => v.challengeId || v.text, 'Kies een challenge of typ tekst'),
  z.object({ action: z.literal('clearCell'), position }),
  z.object({ action: z.literal('toggle'), position }),
  z.object({ action: z.literal('autofill') }),
  z.object({ action: z.literal('setReward'), challengeId: id.optional(), text: z.string().trim().max(120).optional() }),
  z.object({ action: z.literal('approveAll') }),
  z.object({ action: z.literal('approvePlace'), id }),
  z.object({ action: z.literal('approveReward'), id }),
  z.object({ action: z.literal('markDone'), id, done: z.boolean() }),
  z.object({ action: z.literal('create'), text, kind: z.enum(['challenge', 'opdracht']), approved: z.literal(true) }),
])

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  return Response.json(await getAdminState(), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldige actie' }, { status: 400 })
  }
  try {
    await runAdminAction(parsed.data)
    return Response.json(await getAdminState())
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : 'Mislukt' }, { status: 400 })
  }
}
