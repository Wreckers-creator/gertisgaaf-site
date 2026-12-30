'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GAMES, type GameId } from '@/lib/games'
import { fetcher, postJson } from './use-community'

type AdminScores = { total: number; scores: { id: number; name: string; score: number; game: GameId; createdAt: string }[] }

export function AdminGame() {
  const { data, error, mutate } = useSWR<AdminScores>('/api/admin/game', fetcher, { refreshInterval: 15_000 })
  const [confirm, setConfirm] = useState<number | 'reset' | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function run(body: { action: 'delete'; id: number } | { action: 'reset' }) {
    setBusy(true)
    setMessage('')
    try {
      await postJson('/api/admin/game', body)
      setConfirm(null)
      await mutate()
      setMessage(body.action === 'reset' ? 'Ranglijst is leeggemaakt.' : 'Score verwijderd.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Er ging iets mis.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="admin-game-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="admin-game-title" className="font-display text-3xl uppercase leading-none tracking-wide">
          Minigame
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {data ? `${data.total} ${data.total === 1 ? 'score' : 'scores'} opgeslagen. Haal rare namen weg of begin opnieuw.` : 'Scores van de minigames.'}
        </p>
      </div>

      {error ? (
        <p className="text-sm text-destructive">Laden mislukt. Ververs de pagina.</p>
      ) : !data ? (
        <p className="text-sm text-muted-foreground">Laden...</p>
      ) : data.scores.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nog niemand heeft gespeeld.</p>
      ) : (
        <ol className="flex max-h-96 flex-col divide-y divide-border overflow-y-auto rounded-xl border border-border">
          {data.scores.map((s, i) => (
            <li key={s.id} className="flex min-h-14 items-center gap-3 px-3">
              <span className="w-6 font-display text-xl tabular-nums text-muted-foreground">{i + 1}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-bold">{s.name}</span>
                <span className="text-xs text-muted-foreground">{GAMES[s.game]?.label ?? s.game}</span>
              </span>
              <span className="font-display text-xl tabular-nums text-primary">{s.score}</span>
              <Button
                type="button"
                size="sm"
                variant={confirm === s.id ? 'destructive' : 'outline'}
                disabled={busy}
                onClick={() => (confirm === s.id ? run({ action: 'delete', id: s.id }) : setConfirm(s.id))}
                aria-label={confirm === s.id ? `Zeker weten? Verwijder score van ${s.name}` : `Verwijder score van ${s.name}`}
                className="min-h-11 min-w-11 gap-1"
              >
                <Trash2 className="size-4" aria-hidden />
                {confirm === s.id && 'Zeker?'}
              </Button>
            </li>
          ))}
        </ol>
      )}

      {data && data.total > 0 && (
        <Button
          type="button"
          variant={confirm === 'reset' ? 'destructive' : 'outline'}
          disabled={busy}
          onClick={() => (confirm === 'reset' ? run({ action: 'reset' }) : setConfirm('reset'))}
          className="min-h-12 text-base"
        >
          {confirm === 'reset' ? 'Zeker? Alles wordt gewist' : 'Ranglijst leegmaken'}
        </Button>
      )}

      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </section>
  )
}
