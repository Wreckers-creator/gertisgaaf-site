import { z } from 'zod'
import { ipHash } from '@/lib/auth'
import { createBellDevice, getBellSub } from '@/lib/bell-perk'
import {
  notifyConfig,
  NotifyError,
  startSubscription,
  unsubscribe,
  unsubscribeWithCode,
  verifySubscription,
} from '@/lib/notify'

export const dynamic = 'force-dynamic'

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start'), channel: z.enum(['sms', 'email']), contact: z.string().min(3).max(254) }),
  z.object({
    action: z.literal('verify'),
    channel: z.enum(['sms', 'email']),
    contact: z.string().min(3).max(254),
    code: z.string().trim().max(10),
  }),
  z.object({
    action: z.literal('off'),
    channel: z.enum(['sms', 'email']),
    contact: z.string().min(3).max(254),
    code: z.string().trim().max(10),
  }),
  z.object({ action: z.literal('unsubscribe'), token: z.string().max(60) }),
])

export async function GET(req: Request) {
  const sub = await getBellSub(req).catch(() => null)
  return Response.json({ ...notifyConfig(), on: Boolean(sub) }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Ongeldige aanvraag' }, { status: 400 })
  const body = parsed.data
  try {
    if (body.action === 'start') return Response.json(await startSubscription(body.channel, body.contact, ipHash(req)))
    if (body.action === 'verify') {
      const { masked, subId } = await verifySubscription(body.channel, body.contact, body.code)
      const res = Response.json({ masked, bonus: true })
      res.headers.append('Set-Cookie', await createBellDevice(subId))
      return res
    }
    if (body.action === 'off') {
      await unsubscribeWithCode(body.channel, body.contact, body.code)
      return Response.json({ ok: true })
    }
    const ok = await unsubscribe(body.token)
    return Response.json({ ok })
  } catch (e) {
    if (e instanceof NotifyError) return Response.json({ error: e.message }, { status: e.status })
    console.error('[notify] fout:', e instanceof Error ? e.message : e)
    return Response.json({ error: 'Er ging iets mis. Probeer het later opnieuw.' }, { status: 500 })
  }
}
