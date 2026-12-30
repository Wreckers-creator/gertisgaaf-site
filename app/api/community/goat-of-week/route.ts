import { getGoatOfWeek } from '@/lib/goat-of-week'

export const dynamic = 'force-dynamic'

export async function GET() {
  const goat = await getGoatOfWeek()
  return Response.json(goat, { headers: { 'Cache-Control': 'no-store' } })
}
