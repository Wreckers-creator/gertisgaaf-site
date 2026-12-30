import { z } from 'zod'
import { clientIp, sha256 } from '@/lib/auth'
import { getCurrentPoll, votePoll } from '@/lib/polls'

export const dynamic = 'force-dynamic'

function voterOf(req: Request) {
  return sha256(`poll:${clientIp(req)}:${req.headers.get('user-agent') ?? ''}`)
}

export async function GET(req: Request) {
  const poll = await getCurrentPoll(voterOf(req))
  return Response.json({ poll }, { headers: { 'Cache-Control': 'no-store' } })
}

const bodySchema = z.object({ optionId: z.number().int().positive() })

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Ongeldige stem' }, { status: 400 })
  const voter = voterOf(req)
  const result = await votePoll(parsed.data.optionId, voter)
  if (!result.ok) {
    return Response.json(
      { error: result.reason === 'already' ? 'Je hebt al gestemd op deze poll' : 'Deze poll is gesloten' },
      { status: result.reason === 'already' ? 409 : 410 },
    )
  }
  return Response.json({ poll: await getCurrentPoll(voter) })
}
