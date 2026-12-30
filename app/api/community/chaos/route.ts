import { z } from 'zod'
import { ipHash } from '@/lib/auth'
import { CHAOS_CHALLENGE_MAX, CHAOS_NAME_MAX, CHAOS_OPTION_IDS, chaosLabel, getPublicQueue, submitChaos } from '@/lib/chaos'
import { getLiveStatus } from '@/lib/live'

export const dynamic = 'force-dynamic'

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()

const bodySchema = z.object({
  challenge: z.string().transform(clean).pipe(z.string().min(3, 'Typ een in-game challenge').max(CHAOS_CHALLENGE_MAX, 'Challenge is te lang (max 140 tekens)')).optional(),
  optionId: z.enum(CHAOS_OPTION_IDS).optional(),
  name: z.string().transform(clean).pipe(z.string().min(2, 'Naam is te kort').max(CHAOS_NAME_MAX, 'Naam is te lang')),
  website: z.string().max(0).optional(),
}).refine((b) => Boolean(b.challenge || b.optionId), { message: 'Typ een in-game challenge' })

export async function GET() {
  const [live, queue] = await Promise.all([getLiveStatus(), getPublicQueue()])
  return Response.json({ live: live.anyLive, queue }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldige challenge' }, { status: 400 })
  const live = await getLiveStatus()
  if (!live.anyLive) return Response.json({ error: 'Dit kan alleen als we live zijn.' }, { status: 409 })
  const text = parsed.data.challenge ?? chaosLabel(parsed.data.optionId ?? '')
  const result = await submitChaos(text, parsed.data.name, ipHash(req))
  if (!result.ok) {
    const error = result.reason === 'limit' ? 'Je hebt deze stream al 2 challenges gestuurd. Dat is het maximum per persoon per stream.' : 'Typ een in-game challenge van minstens 3 tekens.'
    return Response.json({ error }, { status: 429 })
  }
  return Response.json({ ok: true, message: 'Verstuurd! Luuk keurt je in-game challenge eerst goed.', queue: await getPublicQueue() })
}
