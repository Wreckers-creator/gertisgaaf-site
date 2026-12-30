import { z } from 'zod'
import { clientIp, sha256 } from '@/lib/auth'
import { answerQuestion, getOpenQuestion, getSettings } from '@/lib/push'

export const dynamic = 'force-dynamic'

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()

function voterOf(req: Request) {
  return sha256(`question:${clientIp(req)}:${req.headers.get('user-agent') ?? ''}`)
}

async function state(req: Request) {
  const [settings, question] = await Promise.all([getSettings(), getOpenQuestion(voterOf(req))])
  return { settings, question }
}

export async function GET(req: Request) {
  return Response.json(await state(req), { headers: { 'Cache-Control': 'no-store' } })
}

const bodySchema = z.object({
  questionId: z.number().int().positive(),
  name: z.string().transform(clean).pipe(z.string().min(2, 'Naam is te kort').max(30, 'Naam is te lang')),
  text: z.string().transform(clean).pipe(z.string().min(2, 'Antwoord is te kort').max(200, 'Maximaal 200 tekens')),
  website: z.string().max(0).optional(),
})

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldig antwoord' }, { status: 400 })
  }
  const { questionId, name, text } = parsed.data
  const result = await answerQuestion(questionId, name, text, voterOf(req))
  if (!result.ok) {
    return Response.json(
      { error: result.reason === 'already' ? 'Je hebt deze vraag al beantwoord' : 'Deze vraag is gesloten' },
      { status: result.reason === 'already' ? 409 : 410 },
    )
  }
  return Response.json(await state(req))
}
