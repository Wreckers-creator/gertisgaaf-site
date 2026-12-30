import { z } from 'zod'
import { ipHash } from '@/lib/auth'
import { getBellSub } from '@/lib/bell-perk'
import { finishRun, getLeaderboard, getPlayerBest, startRun } from '@/lib/game'
import { GAME_IDS, isGameId } from '@/lib/games'

export const dynamic = 'force-dynamic'

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()
const gameField = z.enum(GAME_IDS).default('bobcat')

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start'), game: gameField }),
  z.object({
    action: z.literal('finish'),
    game: gameField,
    token: z.string().min(16).max(64),
    name: z.string().transform(clean).pipe(z.string().min(2, 'Naam is te kort').max(30, 'Naam is te lang')).optional(),
    score: z.number().int().min(1, 'Je hebt nog geen punten').max(2000),
  }),
])

const NO_BELL = 'Zet eerst het belletje aan om mee te spelen.'

export async function GET(req: Request) {
  const requested = new URL(req.url).searchParams.get('game')
  const game = isGameId(requested) ? requested : 'bobcat'
  const [top, sub] = await Promise.all([getLeaderboard(game, 10), getBellSub(req)])
  const best = sub ? await getPlayerBest(sub.id, game) : 0
  return Response.json({ top, bell: !!sub, name: sub?.gameName ?? null, best }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldige invoer' }, { status: 400 })
  const body = parsed.data
  const hash = ipHash(req)
  const sub = await getBellSub(req)
  if (!sub) return Response.json({ error: NO_BELL }, { status: 403 })

  if (body.action === 'start') {
    const token = await startRun(hash, sub.id, body.game)
    if (!token) return Response.json({ error: 'Even pauze! Probeer het over een paar minuten weer.' }, { status: 429 })
    return Response.json({ token })
  }

  const result = await finishRun({ game: body.game, token: body.token, name: body.name, score: body.score, ipHash: hash, sub })
  if (!result.ok) {
    const errors = {
      expired: 'Dit potje is verlopen. Speel nog een keer!',
      'name-missing': 'Kies eerst een naam.',
      'name-taken': 'Deze naam is al van iemand anders. Kies een andere.',
      invalid: 'Deze score klopt niet. Speel nog een keer!',
    } as const
    const status = result.reason === 'name-missing' || result.reason === 'name-taken' ? 409 : 400
    return Response.json({ error: errors[result.reason] }, { status })
  }
  return Response.json({ ok: true, rank: result.rank, name: result.name })
}
