'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { Gamepad2, Infinity as InfinityIcon, RotateCcw, Trophy } from 'lucide-react'
import type { GameScore } from '@/lib/game'
import { GAMES, isWeeklyGame, type GameId } from '@/lib/games'
import { cn } from '@/lib/utils'
import { fetcher } from './use-community'

function resetLabel() {
  const day = new Date().getDay()
  const daysLeft = day === 0 ? 1 : 8 - day
  return daysLeft === 1 ? 'Morgen reset: iedereen op 0' : `Reset over ${daysLeft} dagen (maandag)`
}

export function GameTop({ game = 'bobcat', showPlayLink = false }: { game?: GameId; showPlayLink?: boolean }) {
  const { data, error, isLoading } = useSWR<{ top: GameScore[] }>(`/api/game?game=${game}`, fetcher, { refreshInterval: 10_000 })
  const unit = GAMES[game].unit[1]
  const weekly = isWeeklyGame(game)
  const top = data?.top ?? []

  return (
    <section aria-labelledby="game-top-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-col gap-2">
        <h2 id="game-top-title" className="font-display text-3xl uppercase leading-none tracking-wide">
          {weekly ? `Top 10 van deze week` : `Top 10 ${GAMES[game].label}`}
        </h2>
        <p
          className={cn(
            'flex min-h-9 w-fit items-center gap-2 rounded-full px-3 text-sm font-bold',
            weekly ? 'bg-primary/15 text-primary' : 'bg-accent/15 text-accent',
          )}
        >
          {weekly ? <RotateCcw className="size-4" aria-hidden /> : <InfinityIcon className="size-4" aria-hidden />}
          <span suppressHydrationWarning>{weekly ? resetLabel() : 'Reset nooit'}</span>
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {weekly
            ? 'Alleen scores van deze week tellen. Elke maandag begint iedereen weer op 0.'
            : 'Je beste score blijft altijd staan. Speel door wanneer je wilt.'}
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laden...</p>
      ) : error ? (
        <p className="text-sm text-muted-foreground">De ranglijst laadt even niet. Probeer het zo opnieuw.</p>
      ) : top.length ? (
        <ol className="flex flex-col gap-2">
          {top.map((s, i) => (
            <li
              key={s.name.toLowerCase()}
              className={cn('flex min-h-12 items-center gap-3 rounded-lg border bg-background px-3', i === 0 ? 'border-accent' : 'border-border')}
            >
              <span className={cn('w-6 font-display text-2xl tabular-nums', i === 0 ? 'text-accent' : 'text-muted-foreground')}>{i + 1}</span>
              {i === 0 && <Trophy className="size-4 text-accent" aria-label="Nummer 1" />}
              <span className="min-w-0 flex-1 truncate font-bold">{s.name}</span>
              <span className="font-display text-xl tabular-nums text-primary">
                {s.score}
                <span className="sr-only">{` ${unit}`}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">Nog geen scores. Jij kan de eerste zijn.</p>
      )}

      {showPlayLink && (
        <Link
          href={GAMES[game].href}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Gamepad2 className="size-5" aria-hidden />
          Speel mee
        </Link>
      )}
    </section>
  )
}
