import { getMapLocations } from '@/lib/map'

export const dynamic = 'force-dynamic'

export async function GET() {
  return Response.json(await getMapLocations(), {
    headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=300' },
  })
}
