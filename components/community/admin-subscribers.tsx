'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Check, Loader2, Send } from 'lucide-react'
import type { Subscriber } from '@/app/api/admin/subscribers/route'
import { fetcher, postJson } from './use-community'

type Filter = 'all' | 'sms' | 'email'
type Target = number | 'all'
type Feedback = { tone: 'ok' | 'error'; text: string }

const MESSAGE_MAX = 100

const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })

function formatContact(s: Subscriber) {
  if (s.channel === 'email') return s.contact
  const local = s.contact.startsWith('31') ? `0${s.contact.slice(2)}` : `+${s.contact}`
  return local.replace(/^(\d{2})(\d{4})(\d{4})$/, '$1 $2 $3')
}

export function AdminSubscribers() {
  const { data, error } = useSWR<{ subscribers: Subscriber[] }>('/api/admin/subscribers', fetcher, {
    refreshInterval: 30_000,
  })
  const [filter, setFilter] = useState<Filter>('all')
  const [confirming, setConfirming] = useState<Target | null>(null)
  const [sending, setSending] = useState<Target | null>(null)
  const [sentIds, setSentIds] = useState<Set<number>>(new Set())
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [message, setMessage] = useState('')

  const all = data?.subscribers ?? []
  const sms = all.filter((s) => s.channel === 'sms').length
  const email = all.length - sms
  const shown = filter === 'all' ? all : all.filter((s) => s.channel === filter)

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'Alles', count: all.length },
    { id: 'sms', label: 'SMS', count: sms },
    { id: 'email', label: 'Mail', count: email },
  ]

  async function send(target: Target) {
    if (confirming !== target) {
      setConfirming(target)
      setFeedback(null)
      return
    }
    setConfirming(null)
    setSending(target)
    setFeedback(null)
    try {
      const res = (await postJson('/api/admin/subscribers/send', { target, message: message.trim() })) as { sent: number; failed: number }
      if (target === 'all') {
        setFeedback({
          tone: res.failed > 0 ? 'error' : 'ok',
          text: `${res.sent} ${res.sent === 1 ? 'melding' : 'meldingen'} verstuurd${res.failed > 0 ? `, ${res.failed} mislukt` : ''}.`,
        })
      } else {
        setSentIds((prev) => new Set(prev).add(target))
        setFeedback({ tone: 'ok', text: 'Melding verstuurd.' })
      }
    } catch (e) {
      setFeedback({ tone: 'error', text: e instanceof Error ? e.message : 'Versturen lukte niet.' })
    } finally {
      setSending(null)
    }
  }

  const busy = sending !== null
  const confirmAll = confirming === 'all'

  return (
    <section
      aria-labelledby="admin-subs-title"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="admin-subs-title" className="font-display text-3xl uppercase leading-none tracking-wide">
          Belletje aan
        </h2>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          {data
            ? `${all.length} ${all.length === 1 ? 'persoon krijgt' : 'mensen krijgen'} een melding als we live gaan.`
            : 'Wie een melding krijgt als we live gaan.'}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="notify-message" className="flex items-baseline justify-between gap-2 text-sm font-semibold">
          <span>
            Berichtje <span className="font-normal text-muted-foreground">(mag leeg)</span>
          </span>
          <span className="text-xs font-normal tabular-nums text-muted-foreground" aria-hidden="true">
            {message.length}/{MESSAGE_MAX}
          </span>
        </label>
        <input
          id="notify-message"
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={MESSAGE_MAX}
          disabled={busy}
          placeholder="Bijv. Vandaag: GTA met jullie challenges"
          autoComplete="off"
          className="min-h-12 rounded-xl border border-border bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
        />
        <button
          type="button"
          onClick={() => send('all')}
          disabled={busy || all.length === 0}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-colors disabled:opacity-50 ${
            confirmAll ? 'bg-destructive text-primary-foreground' : 'bg-primary text-primary-foreground'
          }`}
        >
          {sending === 'all' ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-5" aria-hidden="true" />
          )}
          {sending === 'all'
            ? 'Bezig met versturen...'
            : confirmAll
              ? `Zeker? Stuur naar ${all.length} ${all.length === 1 ? 'persoon' : 'mensen'}`
              : 'Stuur iedereen een melding'}
        </button>
        {confirmAll ? (
          <button
            type="button"
            onClick={() => setConfirming(null)}
            className="min-h-11 rounded-xl text-sm font-semibold text-muted-foreground"
          >
            Annuleren
          </button>
        ) : (
          <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
            {
              'Iedereen krijgt "GertisGaaf is LIVE!" met je berichtje en de links naar YouTube, Twitch en TikTok. Het berichtje gaat ook mee als je één persoon een melding stuurt. Elke sms kost tegoed.'
            }
          </p>
        )}
        <p
          role="status"
          aria-live="polite"
          className={`text-sm ${feedback?.tone === 'error' ? 'text-destructive' : 'text-primary'} ${feedback ? '' : 'sr-only'}`}
        >
          {feedback?.text ?? ''}
        </p>
      </div>

      <div role="tablist" aria-label="Filter op kanaal" className="flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => setFilter(t.id)}
            className={`min-h-11 flex-1 rounded-xl px-3 text-sm font-semibold transition-colors ${
              filter === t.id ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
            }`}
          >
            {t.label} <span className="opacity-70">({t.count})</span>
          </button>
        ))}
      </div>

      {error ? (
        <p className="text-sm text-destructive">Kon de lijst niet laden.</p>
      ) : !data ? (
        <p className="text-sm text-muted-foreground">Laden...</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nog niemand.</p>
      ) : (
        <ul className="flex max-h-96 flex-col divide-y divide-border overflow-y-auto rounded-xl border border-border">
          {shown.map((s) => {
            const isConfirming = confirming === s.id
            const isSending = sending === s.id
            const wasSent = sentIds.has(s.id)
            const contact = formatContact(s)
            return (
              <li key={s.id} className="flex items-center justify-between gap-3 px-3 py-3">
                <div className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-medium">{contact}</span>
                    <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {s.channel === 'sms' ? 'SMS' : 'Mail'}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {s.verified_at ? `Sinds ${dateFormat.format(new Date(s.verified_at))}` : 'Aangemeld'}
                    {s.last_notified_on ? ` · laatste melding ${dateFormat.format(new Date(s.last_notified_on))}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => send(s.id)}
                  disabled={busy}
                  aria-label={isConfirming ? `Bevestig melding naar ${contact}` : `Stuur melding naar ${contact}`}
                  className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
                    isConfirming
                      ? 'bg-destructive text-primary-foreground'
                      : 'border border-border bg-secondary text-foreground'
                  }`}
                >
                  {isSending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : wasSent && !isConfirming ? (
                    <Check className="size-4 text-primary" aria-hidden="true" />
                  ) : (
                    <Send className="size-4" aria-hidden="true" />
                  )}
                  {isConfirming ? 'Zeker?' : wasSent ? 'Verstuurd' : 'Stuur'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
