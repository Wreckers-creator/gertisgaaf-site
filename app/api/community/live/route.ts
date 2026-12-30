import { after } from 'next/server'
import { getLiveStatus } from '@/lib/live'
import { runLiveNotifier } from '@/lib/notify'

export const dynamic = 'force-dynamic'

export async function GET() {
  const status = await getLiveStatus()
  // Visitors refreshing the page detect a new stream sooner than the once-a-minute cron.
  if (status.anyLive) {
    after(() =>
      runLiveNotifier().catch((e) => console.error('[notify] run mislukt:', e instanceof Error ? e.message : e)),
    )
  }
  return Response.json(status, {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=8, stale-while-revalidate=5' },
  })
}
