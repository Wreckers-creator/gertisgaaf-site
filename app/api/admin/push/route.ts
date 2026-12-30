import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { cleanManualMessage, MANUAL_MESSAGE_MAX, NotifyError, sendManualToAll } from '@/lib/notify'
import {
  amsterdamToUtc,
  ANNOUNCEMENT_LINKS,
  clearAnnouncement,
  clearNextStream,
  setNextStream,
  closeQuestion,
  createQuestion,
  deleteAnswer,
  deleteQuestion,
  featureAnswer,
  getAdminQuestions,
  getSettings,
  reopenQuestion,
  setAnnouncement,
  setIdeasOpen,
  type AnnouncementLink,
} from '@/lib/push'

export const dynamic = 'force-dynamic'

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()
const id = z.number().int().positive()
const linkValues = ANNOUNCEMENT_LINKS.map((l) => l.href) as [string, ...string[]]

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('announce'),
    text: z.string().transform(clean).pipe(z.string().min(3, 'Bericht is te kort').max(120, 'Maximaal 120 tekens')),
    link: z.enum(linkValues),
  }),
  z.object({ action: z.literal('clearAnnouncement') }),
  z.object({
    action: z.literal('nextStream'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Kies een datum'),
    time: z.string().regex(/^\d{2}:\d{2}$/, 'Kies een tijd'),
    title: z.string().transform(clean).pipe(z.string().max(60, 'Maximaal 60 tekens')),
  }),
  z.object({ action: z.literal('clearNextStream') }),
  z.object({ action: z.literal('ideasOpen'), open: z.boolean() }),
  z.object({
    action: z.literal('ask'),
    question: z.string().transform(clean).pipe(z.string().min(3, 'Vraag is te kort').max(140, 'Vraag is te lang')),
    notify: z.boolean(),
  }),
  z.object({ action: z.literal('close'), id }),
  z.object({ action: z.literal('reopen'), id }),
  z.object({ action: z.literal('delete'), id }),
  z.object({ action: z.literal('feature'), questionId: id, answerId: id.nullable() }),
  z.object({ action: z.literal('deleteAnswer'), answerId: id }),
])

async function state(notice?: string) {
  const [settings, questions] = await Promise.all([getSettings(), getAdminQuestions()])
  return { settings, questions, notice }
}

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  return Response.json(await state(), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Ongeldige actie' }, { status: 400 })
  const a = parsed.data
  let notice: string | undefined

  switch (a.action) {
    case 'announce':
      await setAnnouncement(a.text, a.link as AnnouncementLink)
      break
    case 'clearAnnouncement':
      await clearAnnouncement()
      break
    case 'nextStream': {
      const at = amsterdamToUtc(a.date, a.time)
      if (!at) return Response.json({ error: 'Ongeldige datum of tijd' }, { status: 400 })
      if (at.getTime() < Date.now() - 60 * 60 * 1000) {
        return Response.json({ error: 'Dat moment is al geweest' }, { status: 400 })
      }
      if (at.getTime() > Date.now() + 31 * 24 * 60 * 60 * 1000) {
        return Response.json({ error: 'Kies een moment binnen een maand' }, { status: 400 })
      }
      await setNextStream(at, a.title)
      break
    }
    case 'clearNextStream':
      await clearNextStream()
      break
    case 'ideasOpen':
      await setIdeasOpen(a.open)
      break
    case 'ask': {
      await createQuestion(a.question)
      if (a.notify) {
        const full = `Nieuwe vraag: ${a.question}`
        const message = full.length > MANUAL_MESSAGE_MAX ? `${full.slice(0, MANUAL_MESSAGE_MAX - 1)}…` : full
        try {
          const { sent } = await sendManualToAll(cleanManualMessage(message))
          notice = `Vraag staat live en ${sent} ${sent === 1 ? 'persoon kreeg' : 'mensen kregen'} een melding.`
        } catch (e) {
          notice = `Vraag staat live, maar de melding ging niet: ${e instanceof NotifyError ? e.message : 'onbekende fout'}`
        }
      }
      break
    }
    case 'close':
      await closeQuestion(a.id)
      break
    case 'reopen':
      await reopenQuestion(a.id)
      break
    case 'delete':
      await deleteQuestion(a.id)
      break
    case 'feature':
      await featureAnswer(a.questionId, a.answerId)
      break
    case 'deleteAnswer':
      await deleteAnswer(a.answerId)
      break
  }
  return Response.json(await state(notice))
}
