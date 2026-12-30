import { z } from 'zod'
import { ipHash } from '@/lib/auth'
import { submitChallenge } from '@/lib/community'
import { getSettings } from '@/lib/push'

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()

const bodySchema = z.object({
  name: z.string().transform(clean).pipe(z.string().min(2, 'Naam is te kort').max(30, 'Naam is te lang')),
  text: z.string().transform(clean).pipe(z.string().min(6, 'Beschrijf je idee iets beter').max(120, 'Maximaal 120 tekens')),
  kind: z.enum(['challenge', 'opdracht']),
  website: z.string().max(0).optional(),
})

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldige invoer' }, { status: 400 })
  }
  if (!(await getSettings()).ideasOpen) {
    return Response.json({ error: 'Ideeën insturen staat even dicht. Kom later terug!' }, { status: 403 })
  }
  const { name, text, kind } = parsed.data
  const result = await submitChallenge({ name, text, kind, ipHash: ipHash(req) })
  if (!result.ok) {
    const error =
      result.reason === 'rate'
        ? 'Rustig aan! Je kunt maximaal 3 ideeën per 10 minuten insturen.'
        : 'Dit idee is al ingestuurd. Stem er hieronder op!'
    return Response.json({ error }, { status: result.reason === 'rate' ? 429 : 409 })
  }
  return Response.json({ ok: true })
}
