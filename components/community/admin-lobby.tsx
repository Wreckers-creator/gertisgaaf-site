'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Shuffle, Trash2 } from 'lucide-react'
import { fetcher, postJson } from './use-community'

type State = { open: boolean; waiting: number; current: { id: number; name: string } | null; done: string[] }

export function AdminLobby() {
  const { data, mutate } = useSWR<State>('/api/admin/lobby', fetcher, {
    refreshInterval: 4000,
    refreshWhenHidden: false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function act(body: object) {
    setBusy(true)
    setError(null)
    try {
      await mutate(await postJson('/api/admin/lobby', body), { revalidate: false })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Mislukt')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="lobby-admin-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="lobby-admin-title" className="font-display text-3xl uppercase leading-none tracking-wide">
          Doe mee in een potje
        </h2>
        <button
          type="button"
          role="switch"
          aria-checked={data?.open ?? false}
          aria-label="Aanmelden open"
          disabled={busy || !data}
          onClick={() => act({ action: 'open', open: !data?.open })}
          className={`min-h-11 rounded-full px-4 text-sm font-bold disabled:opacity-60 ${
            data?.open ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground'
          }`}
        >
          {data?.open ? 'Open' : 'Dicht'}
        </button>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Zet open, dan kunnen kijkers zich op de homepage aanmelden. Tik op Volgende en de site kiest willekeurig
        iemand.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div aria-live="polite" className="flex flex-col gap-1 rounded-xl border border-border bg-background p-4">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Aan de beurt</p>
        <p className="font-display text-4xl uppercase leading-none tracking-wide text-primary">
          {data?.current?.name ?? 'Nog niemand'}
        </p>
        <p className="text-sm text-muted-foreground">{data ? `${data.waiting} wachtend` : '…'}</p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy || !data || data.waiting === 0}
          onClick={() => act({ action: 'next' })}
          className="cta-glow flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
        >
          <Shuffle className="size-5" aria-hidden />
          Volgende
        </button>
        <button
          type="button"
          disabled={busy || !data}
          onClick={() => {
            if (confirm('Hele lijst leegmaken?')) act({ action: 'clear' })
          }}
          aria-label="Lijst leegmaken"
          className="flex size-12 items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-destructive disabled:opacity-60"
        >
          <Trash2 className="size-5" aria-hidden />
        </button>
      </div>

      {data && data.done.length > 0 && (
        <p className="text-sm leading-relaxed text-muted-foreground">Al geweest: {data.done.join(', ')}</p>
      )}
    </section>
  )
}
