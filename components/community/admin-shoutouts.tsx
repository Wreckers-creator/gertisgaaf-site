'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Check, Trash2 } from 'lucide-react'
import type { AdminShoutout } from '@/lib/shoutouts-shared'
import { fetcher, postJson } from './use-community'

type State = { shoutouts: AdminShoutout[] }

export function AdminShoutouts() {
  const { data, mutate } = useSWR<State>('/api/admin/shoutouts', fetcher, {
    refreshInterval: 5000,
    refreshWhenHidden: false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = data?.shoutouts.filter((s) => s.status === 'pending') ?? []
  const approved = data?.shoutouts.filter((s) => s.status === 'approved') ?? []

  async function act(action: 'approve' | 'remove', id: number) {
    setBusy(true)
    setError(null)
    try {
      await mutate(await postJson('/api/admin/shoutouts', { action, id }), { revalidate: false })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Mislukt')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="so-admin-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="so-admin-title" className="font-display text-3xl uppercase leading-none tracking-wide">
          Shoutouts
        </h2>
        {pending.length > 0 && (
          <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
            {pending.length} nieuw
          </span>
        )}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Kijkers sturen een berichtje. Alleen wat jij goedkeurt komt op de homepage.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {data && pending.length === 0 && <p className="text-sm text-muted-foreground">Niks nieuws om te keuren.</p>}

      {pending.length > 0 && (
        <ul className="flex flex-col gap-2">
          {pending.map((s) => (
            <li key={s.id} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3">
              <div className="flex flex-col gap-1">
                <p className="text-pretty leading-relaxed">{s.text}</p>
                <p className="text-sm font-bold text-primary">{s.name}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act('approve', s.id)}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60"
                >
                  <Check className="size-4" aria-hidden />
                  Op de muur
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act('remove', s.id)}
                  aria-label={`Shoutout van ${s.name} weggooien`}
                  className="flex size-11 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive disabled:opacity-60"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {approved.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-muted-foreground">
            Op de muur ({approved.length})
          </summary>
          <ul className="flex flex-col gap-2 pt-2">
            {approved.map((s) => (
              <li key={s.id} className="flex items-start gap-3 rounded-xl border border-border p-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-pretty text-sm leading-relaxed">{s.text}</p>
                  <p className="text-xs font-bold text-primary">{s.name}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act('remove', s.id)}
                  aria-label={`Shoutout van ${s.name} van de muur halen`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive disabled:opacity-60"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
