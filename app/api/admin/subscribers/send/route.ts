import { requireAdmin } from '@/lib/auth'
import { cleanManualMessage, NotifyError, sendManualToAll, sendManualToOne } from '@/lib/notify'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { target?: unknown; message?: unknown } | null
  const target = body?.target

  try {
    const message = cleanManualMessage(body?.message)
    if (target === 'all') return Response.json(await sendManualToAll(message))
    if (typeof target === 'number' && Number.isSafeInteger(target) && target > 0) {
      return Response.json(await sendManualToOne(target, message))
    }
    return Response.json({ error: 'Ongeldige ontvanger' }, { status: 400 })
  } catch (e) {
    if (e instanceof NotifyError) return Response.json({ error: e.message }, { status: e.status })
    console.error('[notify] handmatig versturen mislukt:', e instanceof Error ? e.message : e)
    return Response.json({ error: 'Er ging iets mis' }, { status: 500 })
  }
}
