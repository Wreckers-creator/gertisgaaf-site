'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { Crown, Gamepad2 } from 'lucide-react'
import { GAMES } from '@/lib/games'
import type { PlayerOfWeek as Player } from '@/lib/player-of-week'
import { fetcher } from './use-community'

export function PlayerOfWeek() {
  const { data } = useSWR<{ player: Player | null }>('/api/community/player-of-week', fetcher, {
    refreshInterval: 60000,
    refreshWhenHidden: false,
  })
  const player = data?.player
  if (!player) return null

  const game = GAMES.stack
  const [one, many] = game.unit
  const target = `${player.score} ${player.score === 1 ? one : many}`

  return (
    <section
      aria-labelledby="player-of-week-title"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Crown className="size-6" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id="player-of-week-title" className="text-xs font-bold uppercase tracking-widest text-primary">
            Kijker van de week
          </h2>
          <p className="truncate font-display text-3xl uppercase leading-none tracking-wide">{player.name}</p>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            {player.fromLastWeek ? `#1 in ${game.label} vorige week.` : `Nu #1 in ${game.label}.`}
          </p>
        </div>
      </div>
      <p className="text-pretty text-base font-semibold leading-relaxed">
        Versla {player.name}: haal meer dan {target} in {game.label}!
      </p>
      <Link
        href={game.href}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
      >
        <Gamepad2 className="size-5" aria-hidden />
        Speel {game.label}
      </Link>
    </section>
  )
}
