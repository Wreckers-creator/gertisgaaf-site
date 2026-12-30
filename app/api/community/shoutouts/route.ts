import { z } from 'zod'
import { ipHash } from '@/lib/auth'
import { getApprovedShoutouts, SHOUTOUT_NAME_MAX, SHOUTOUT_TEXT_MAX, submitShoutout } from '@/lib/shoutouts'

export const dynamic = 'force-dynamic'

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()

const bodySchema = z.object({
  name: z.string().transform(clean).pipe(z.string().min(2, 'Naam is te kort').max(SHOUTOUT_NAME_MAX, 'Naam is te lang')),
  text: z
    .string()
    .transform(clean)
    .pipe(z.string().min(3, 'Bericht is te kort').max(SHOUTOUT_TEXT_MAX, `Maximaal ${SHOUTOUT_TEXT_MAX} tekens`)),
  website: z.string().max(0).optional(),
})

export async function GET() {
  return Response.json({ shoutouts: await getApprovedShoutouts() }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldig bericht' }, { status: 400 })
  }
  const result = await submitShoutout(parsed.data.name, parsed.data.text, ipHash(req))
  if (!result.ok) return Response.json({ error: 'Je hebt er net al een paar gestuurd. Probeer het later nog eens.' }, { status: 429 })
  return Response.json({ ok: true })
}
