import { runLiveNotifier } from '@/lib/notify'
import { trackNextStream } from '@/lib/push'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

// Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set.
// The run itself is safe to trigger: it only notifies on a real offline-to-live change,
// at most once per 90 minutes and once per subscriber per day.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Niet toegestaan' }, { status: 401 })
  }
  await trackNextStream().catch((e) =>
    console.error('[cron] volgende stream bijhouden mislukt:', e instanceof Error ? e.message : e),
  )
  return Response.json(await runLiveNotifier())
}
