'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Gamepad2 } from 'lucide-react'
import { fetcher, postJson } from './use-community'
import { BellGate } from './game-shared'

type Lobby = {
  open: boolean
  waiting: number
  current: string | null
  mine: 'waiting' | 'picked' | null
  bell: boolean
  name: string | null
}

const NAME_MAX = 24

export function LobbyCard() {
  const { data, mutate } = useSWR<Lobby>('/api/community/lobby', fetcher, {
    refreshInterval: 8000,
    refreshWhenHidden: false,
  })
  const [typedName, setName] = useState<string | null>(null)
  const name = typedName ?? data?.name ?? ''
  const [website, setWebsite] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!data?.open) return (<section aria-labelledby="lobby-title" className="flex flex-col gap-4 rounded-2xl border border-primary bg-card p-4"><h2 id="lobby-title" className="font-display text-3xl uppercase leading-none tracking-wide">Doe mee in een potje</h2><p className="leading-relaxed text-muted-foreground">Aanmelden opent zodra we een potje openzetten.</p></section>)

  async function join(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await mutate(await postJson('/api/community/lobby', { name, website }), { revalidate: false })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Aanmelden mislukt')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      aria-labelledby="lobby-title"
      className="flex flex-col gap-4 rounded-2xl border border-primary bg-card p-4"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
          <Gamepad2 className="size-6" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Nu open</p>
          <h2 id="lobby-title" className="font-display text-3xl uppercase leading-none tracking-wide">
            Doe mee in een potje
          </h2>
        </div>
      </div>

      <p className="leading-relaxed text-muted-foreground">
        Geef je op en speel een potje met ons mee. We kiezen willekeurig wie er mag.
      </p>

      <div aria-live="polite" className="flex flex-col gap-1">
        {data.current ? (
          <p className="leading-relaxed">
            Aan de beurt: <span className="font-bold text-primary">{data.current}</span>
          </p>
        ) : (
          <p className="leading-relaxed text-muted-foreground">We kiezen zo iemand, helemaal willekeurig.</p>
        )}
        <p className="text-sm text-muted-foreground">
          {data.waiting === 1 ? '1 kijker wacht' : `${data.waiting} kijkers wachten`}
        </p>
      </div>

      {data.mine === 'picked' ? (
        <p role="status" className="rounded-xl bg-primary p-4 font-bold text-primary-foreground">
          Jij bent gekozen! Kijk in de stream hoe je erbij komt.
        </p>
      ) : data.mine === 'waiting' ? (
        <p role="status" className="rounded-xl bg-secondary p-4 text-sm leading-relaxed">
          Je staat erin. Hou de stream in de gaten, misschien ben jij de volgende!
        </p>
      ) : !data.bell ? (
        <BellGate purpose="lobby" />
      ) : (
        <form onSubmit={join} className="flex flex-col gap-3">
          <label htmlFor="lobby-name" className="text-sm font-bold">
            Je naam in de game
          </label>
          <input
            id="lobby-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX}
            required
            autoComplete="nickname"
            className="min-h-12 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-primary"
          />
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="hidden"
          />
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
            {busy ? 'Even geduld…' : 'Ik wil meedoen'}
          </button>
        </form>
      )}
    </section>
  )
}
