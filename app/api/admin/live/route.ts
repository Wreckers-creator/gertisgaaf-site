import { after } from 'next/server'
import { z } from 'zod'
import { runLiveNotifier, subscriberCounts } from '@/lib/notify'
import { requireAdmin } from '@/lib/auth'
import { getLiveStatus, MANUAL_PLATFORMS, setManualLive } from '@/lib/live'

export const dynamic = 'force-dynamic'

const bodySchema = z.object({ platform: z.enum(MANUAL_PLATFORMS), live: z.boolean() })

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const [status, notify] = await Promise.all([getLiveStatus(), subscriberCounts()])
  return Response.json({ ...status, notify }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Ongeldige actie' }, { status: 400 })
  const status = await setManualLive(parsed.data.platform, parsed.data.live)
  after(() =>
    runLiveNotifier().catch((e) => console.error('[notify] run mislukt:', e instanceof Error ? e.message : e)),
  )
  return Response.json(status)
}
