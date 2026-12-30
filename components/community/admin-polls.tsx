'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Lock, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import type { Poll } from '@/lib/polls'
import { PollResults } from './poll-card'
import { fetcher, postJson } from './use-community'

const MAX_OPTIONS = 6

export function AdminPolls() {
  const { data, mutate } = useSWR<{ polls: Poll[] }>('/api/admin/polls', fetcher, {
    refreshInterval: 1000,
    dedupingInterval: 500,
    refreshWhenHidden: false,
  })
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const polls = data?.polls ?? []
  const open = polls.find((p) => p.status === 'open')
  const history = polls.filter((p) => p !== open)

  async function act(body: object) {
    setBusy(true)
    setError(null)
    try {
      await mutate(await postJson('/api/admin/polls', body), { revalidate: false })
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Mislukt')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const ok = await act({ action: 'create', question, options: options.map((o) => o.trim()).filter(Boolean) })
    if (ok) {
      setQuestion('')
      setOptions(['', ''])
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="poll-live" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 id="poll-live" className="font-display text-3xl uppercase leading-none tracking-wide">
          Live poll
        </h2>
        {open ? (
          <>
            <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-widest">
              <span className="flex items-center gap-2 text-teal">
                <span aria-hidden className="rec-dot size-2 rounded-full bg-destructive" />
                Kijkers stemmen nu
              </span>
              <span className="tabular-nums text-muted-foreground">{open.total} stemmen</span>
            </div>
            <p className="text-balance text-xl font-bold leading-snug">{open.question}</p>
            <PollResults poll={open} />
            <button
              type="button"
              disabled={busy}
              onClick={() => act({ action: 'close', id: open.id })}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-accent font-bold text-accent disabled:opacity-60"
            >
              <Lock className="size-4" aria-hidden />
              Sluit poll en toon uitslag
            </button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Geen poll open. Maak er hieronder een, kijkers zien hem meteen.</p>
        )}
      </section>

      <form onSubmit={create} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 className="font-display text-3xl uppercase leading-none tracking-wide">Nieuwe poll</h2>
        <div className="flex flex-col gap-2">
          <label htmlFor="poll-question" className="text-sm font-bold">
            Vraag
          </label>
          <input
            id="poll-question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={140}
            required
            placeholder="bv. Welke game spelen we morgen?"
            className="min-h-12 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-primary"
          />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-bold">Opties</legend>
          {options.map((value, i) => (
            <div key={i} className="flex gap-2">
              <input
                aria-label={`Optie ${i + 1}`}
                value={value}
                maxLength={60}
                required={i < 2}
                onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
                placeholder={['bv. GTA 6', 'bv. Minecraft', 'bv. Fortnite', 'bv. Just Chatting'][i] ?? `Optie ${i + 1}`}
                className="min-h-12 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-primary"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  aria-label={`Verwijder optie ${i + 1}`}
                  onClick={() => setOptions(options.filter((_, j) => j !== i))}
                  className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive"
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
          ))}
          {options.length < MAX_OPTIONS && (
            <button
              type="button"
              onClick={() => setOptions([...options, ''])}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-dashed border-border text-sm font-bold text-muted-foreground hover:text-foreground"
            >
              <Plus className="size-4" aria-hidden />
              Optie toevoegen
            </button>
          )}
        </fieldset>
        {open && <p className="text-xs text-muted-foreground">Deze vervangt de huidige live poll; die wordt dan gesloten.</p>}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="cta-glow flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
        >
          Zet poll live
        </button>
      </form>

      {history.length > 0 && (
        <section aria-labelledby="poll-history" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <h2 id="poll-history" className="font-display text-3xl uppercase leading-none tracking-wide">
            Eerdere polls
          </h2>
          <ul className="flex flex-col gap-4">
            {history.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-pretty font-bold leading-snug">{p.question}</p>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{p.total} stemmen</span>
                </div>
                <PollResults poll={p} />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => act({ action: 'reopen', id: p.id })}
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-sm font-bold disabled:opacity-60"
                  >
                    <RotateCcw className="size-4" aria-hidden />
                    Heropen
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Verwijder poll: ${p.question}`}
                    onClick={() => confirm('Poll en alle stemmen verwijderen?') && act({ action: 'delete', id: p.id })}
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
