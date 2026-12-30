import { requireAdmin } from '@/lib/auth'
import { sql } from '@/lib/db'

export const dynamic = 'force-dynamic'

export type Subscriber = {
  id: number
  channel: 'sms' | 'email'
  contact: string
  verified_at: string | null
  last_notified_on: string | null
}

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const subscribers = (await sql`
    SELECT id, channel, contact, verified_at, last_notified_on
    FROM gg_notify_subs
    WHERE verified
    ORDER BY verified_at DESC NULLS LAST, id DESC
  `) as Subscriber[]
  return Response.json({ subscribers }, { headers: { 'Cache-Control': 'no-store' } })
}
