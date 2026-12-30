'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { CalendarClock, Lock, Megaphone, RotateCcw, Star, Trash2 } from 'lucide-react'
import { formatStreamMoment } from './next-stream-card'
import { ANNOUNCEMENT_LINKS, type AdminQuestion, type Answer, type PublicSettings } from '@/lib/push-shared'
import { cn } from '@/lib/utils'
import { fetcher, postJson } from './use-community'

type AdminPushState = { settings: PublicSettings; questions: AdminQuestion[]; notice?: string }

const card = 'flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6'
const title = 'font-display text-3xl uppercase leading-none tracking-wide'
const input =
  'min-h-12 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-primary'

function useAdminPush() {
  const swr = useSWR<AdminPushState>('/api/admin/push', fetcher, {
    refreshInterval: 3000,
    refreshWhenHidden: false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function act(body: object) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const next: AdminPushState = await postJson('/api/admin/push', body)
      await swr.mutate(next, { revalidate: false })
      if (next.notice) setNotice(next.notice)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Mislukt')
      return false
    } finally {
      setBusy(false)
    }
  }

  return { data: swr.data, busy, error, notice, act }
}

function Feedback({ error, notice }: { error: string | null; notice?: string | null }) {
  if (error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    )
  if (notice)
    return (
      <p role="status" className="text-sm text-teal">
        {notice}
      </p>
    )
  return null
}

const amsterdamToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' })

export function AdminNextStream() {
  const { data, busy, error, act } = useAdminPush()
  const [date, setDate] = useState(amsterdamToday)
  const [time, setTime] = useState('20:00')
  const [what, setWhat] = useState('')
  const current = data?.settings.nextStream

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (await act({ action: 'nextStream', date, time, title: what })) setWhat('')
  }

  const moment = current ? formatStreamMoment(current.at) : null

  return (
    <section aria-labelledby="ns-title" className={card}>
      <h2 id="ns-title" className={title}>
        Volgende stream
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Vul in wanneer je weer live gaat. Staat op de homepage en verdwijnt vanzelf na de stream.
      </p>

      {current && moment ? (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/50 bg-background p-3">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div className="flex min-w-0 flex-col">
              <p className="font-bold">
                {moment.day} · {moment.time}
              </p>
              {current.title && <p className="text-sm text-muted-foreground">{current.title}</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ action: 'clearNextStream' })}
            className="flex min-h-11 items-center justify-center rounded-lg border border-border text-sm font-bold disabled:opacity-60"
          >
            Haal weg
          </button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Er staat nu geen stream gepland.</p>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="ns-date" className="text-sm font-bold">
              Dag
            </label>
            <input
              id="ns-date"
              type="date"
              value={date}
              min={amsterdamToday()}
              onChange={(e) => setDate(e.target.value)}
              required
              className={input}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="ns-time" className="text-sm font-bold">
              Tijd
            </label>
            <input
              id="ns-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
              className={input}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ns-what" className="text-sm font-bold">
            Wat gaan we doen? <span className="font-normal text-muted-foreground">(mag leeg)</span>
          </label>
          <input
            id="ns-what"
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            maxLength={60}
            placeholder="bv. GTA met jullie challenges"
            className={input}
          />
        </div>
        <Feedback error={error} />
        <button
          type="submit"
          disabled={busy}
          className="cta-glow flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
        >
          {current ? 'Vervang' : 'Zet op de site'}
        </button>
      </form>
    </section>
  )
}

export function AdminAnnouncement() {
  const { data, busy, error, act } = useAdminPush()
  const [text, setText] = useState('')
  const [link, setLink] = useState<string>('')
  const current = data?.settings.announcement

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (await act({ action: 'announce', text, link })) setText('')
  }

  return (
    <section aria-labelledby="ann-title" className={card}>
      <h2 id="ann-title" className={title}>
        Mededeling
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Een balk bovenaan elke pagina. Handig voor &quot;We gaan om 20:00 live&quot; of &quot;Stem nu mee&quot;.
      </p>

      {current ? (
        <div className="flex flex-col gap-3 rounded-xl bg-primary p-3 text-primary-foreground">
          <p className="flex items-start gap-2 text-sm font-bold leading-snug">
            <Megaphone className="mt-0.5 size-4 shrink-0" aria-hidden />
            {current.text}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ action: 'clearAnnouncement' })}
            className="flex min-h-11 items-center justify-center rounded-lg bg-background/15 text-sm font-bold disabled:opacity-60"
          >
            Haal weg
          </button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Er staat nu geen mededeling.</p>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="ann-text" className="text-sm font-bold">
            Bericht
          </label>
          <input
            id="ann-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={120}
            required
            placeholder="bv. Vanavond om 20:00 live!"
            className={input}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ann-link" className="text-sm font-bold">
            Knop naar
          </label>
          <select id="ann-link" value={link} onChange={(e) => setLink(e.target.value)} className={input}>
            {ANNOUNCEMENT_LINKS.map((l) => (
              <option key={l.href} value={l.href}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <Feedback error={error} />
        <button
          type="submit"
          disabled={busy}
          className="cta-glow flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
        >
          {current ? 'Vervang mededeling' : 'Zet mededeling live'}
        </button>
      </form>
    </section>
  )
}

export function AdminIdeasToggle() {
  const { data, busy, error, act } = useAdminPush()
  const open = data?.settings.ideasOpen ?? true

  return (
    <section aria-labelledby="ideas-title" className={card}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="ideas-title" className={title}>
            Ideeën insturen
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {open ? 'Kijkers kunnen nu ideeën insturen.' : 'Insturen staat dicht. Kijkers zien een nette melding.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={open}
          aria-labelledby="ideas-title"
          disabled={busy || !data}
          onClick={() => act({ action: 'ideasOpen', open: !open })}
          className={cn(
            'relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60',
            open ? 'bg-teal' : 'bg-muted',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'absolute top-1 size-6 rounded-full bg-foreground transition-transform',
              open ? 'translate-x-7' : 'translate-x-1',
            )}
          />
        </button>
      </div>
      <Feedback error={error} />
    </section>
  )
}

function AnswerList({
  question,
  busy,
  act,
}: {
  question: AdminQuestion
  busy: boolean
  act: (body: object) => Promise<boolean>
}) {
  if (!question.answers.length) return <p className="text-sm text-muted-foreground">Nog geen antwoorden.</p>
  return (
    <ul className="flex flex-col gap-2">
      {question.answers.map((a: Answer) => {
        const featured = question.featuredAnswerId === a.id
        return (
          <li
            key={a.id}
            className={cn(
              'flex items-start gap-2 rounded-xl border p-3',
              featured ? 'border-accent bg-accent/10' : 'border-border',
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-pretty break-words leading-relaxed">{a.text}</p>
              <p className="text-sm text-muted-foreground">{a.name}</p>
            </div>
            <button
              type="button"
              disabled={busy}
              aria-pressed={featured}
              aria-label={featured ? `Niet meer uitlichten: ${a.name}` : `Uitlichten: ${a.name}`}
              onClick={() => act({ action: 'feature', questionId: question.id, answerId: featured ? null : a.id })}
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-lg border disabled:opacity-60',
                featured ? 'border-accent text-accent' : 'border-border text-muted-foreground',
              )}
            >
              <Star className={cn('size-4', featured && 'fill-current')} aria-hidden />
            </button>
            <button
              type="button"
              disabled={busy}
              aria-label={`Verwijder antwoord van ${a.name}`}
              onClick={() => confirm('Dit antwoord verwijderen?') && act({ action: 'deleteAnswer', answerId: a.id })}
              className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function AdminQuestions() {
  const { data, busy, error, notice, act } = useAdminPush()
  const [question, setQuestion] = useState('')
  const [notify, setNotify] = useState(false)

  const questions = data?.questions ?? []
  const open = questions.find((q) => q.status === 'open')
  const history = questions.filter((q) => q !== open)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (await act({ action: 'ask', question, notify })) {
      setQuestion('')
      setNotify(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="q-live" className={card}>
        <h2 id="q-live" className={title}>
          Vraag nu live
        </h2>
        {open ? (
          <>
            <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-widest">
              <span className="flex items-center gap-2 text-teal">
                <span aria-hidden className="rec-dot size-2 rounded-full bg-destructive" />
                Kijkers antwoorden
              </span>
              <span className="tabular-nums text-muted-foreground">{open.total} antwoorden</span>
            </div>
            <p className="text-balance text-xl font-bold leading-snug">{open.question}</p>
            <p className="text-sm text-muted-foreground">Tik op de ster om een antwoord publiek uit te lichten.</p>
            <AnswerList question={open} busy={busy} act={act} />
            <button
              type="button"
              disabled={busy}
              onClick={() => act({ action: 'close', id: open.id })}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-accent font-bold text-accent disabled:opacity-60"
            >
              <Lock className="size-4" aria-hidden />
              Sluit vraag
            </button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Geen vraag live. Stel er hieronder een, kijkers zien hem op Stemmen.</p>
        )}
      </section>

      <form onSubmit={submit} className={card}>
        <h2 className={title}>Nieuwe vraag</h2>
        <div className="flex flex-col gap-2">
          <label htmlFor="q-new" className="text-sm font-bold">
            Vraag aan de community
          </label>
          <input
            id="q-new"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={140}
            required
            placeholder="bv. Welke naam geven we de nieuwe auto?"
            className={input}
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
          <input
            type="checkbox"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
            className="size-5 accent-[var(--primary)]"
          />
          Stuur ook een melding naar abonnees
        </label>
        {open && <p className="text-xs text-muted-foreground">Deze vervangt de vraag die nu live staat.</p>}
        <Feedback error={error} notice={notice} />
        <button
          type="submit"
          disabled={busy}
          className="cta-glow flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
        >
          Zet vraag live
        </button>
      </form>

      {history.length > 0 && (
        <section aria-labelledby="q-history" className={card}>
          <h2 id="q-history" className={title}>
            Eerdere vragen
          </h2>
          <ul className="flex flex-col gap-4">
            {history.map((q) => (
              <li key={q.id} className="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0">
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer items-start justify-between gap-2">
                    <span className="text-pretty font-bold leading-snug">{q.question}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{q.total} antwoorden</span>
                  </summary>
                  <div className="pt-3">
                    <AnswerList question={q} busy={busy} act={act} />
                  </div>
                </details>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => act({ action: 'reopen', id: q.id })}
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-sm font-bold disabled:opacity-60"
                  >
                    <RotateCcw className="size-4" aria-hidden />
                    Heropen
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Verwijder vraag: ${q.question}`}
                    onClick={() => confirm('Vraag en alle antwoorden verwijderen?') && act({ action: 'delete', id: q.id })}
                    className="flex size-11 items-center justify-center rounded-lg border border-destructive/60 text-destructive disabled:opacity-60"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
