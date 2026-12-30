import { getPlayerOfWeek } from '@/lib/player-of-week'

export const dynamic = 'force-dynamic'

export async function GET() {
  return Response.json({ player: await getPlayerOfWeek() }, { headers: { 'Cache-Control': 'no-store' } })
}
