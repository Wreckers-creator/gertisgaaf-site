import { getPublicState } from '@/lib/community'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return Response.json(await getPublicState(), { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ error: 'Community tijdelijk niet bereikbaar' }, { status: 503 })
  }
}
