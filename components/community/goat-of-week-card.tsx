'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { HandHeart, Heart } from 'lucide-react'
import type { GoatOfWeek } from '@/lib/goat-of-week'

const fetcher = async (url: string): Promise<GoatOfWeek | null> => {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error('Geitje ophalen mislukt')
  return res.json()
}

export function GoatOfWeekCard({ initial }: { initial: GoatOfWeek | null }) {
  const { data: goat } = useSWR('/api/community/goat-of-week', fetcher, {
    fallbackData: initial,
    refreshInterval: 10_000,
    revalidateOnFocus: true,
    keepPreviousData: true,
  })

  if (!goat) return null

  return (
    <section
      aria-labelledby="goat-of-week-title"
      className="flex flex-col gap-4 rounded-2xl border border-accent/50 bg-card p-4"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <Heart className="size-6" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <h2 id="goat-of-week-title" className="text-xs font-bold uppercase tracking-widest text-accent">
              Geitje van de week
            </h2>
            {goat.amount ? (
              <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold tabular-nums text-accent">
                {goat.amount}
              </span>
            ) : null}
          </div>
          <p aria-live="polite" className="truncate font-display text-3xl uppercase leading-none tracking-wide">
            {goat.name}
          </p>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            {goat.fromLastWeek
              ? 'Hoogste donatie op stream van vorige week.'
              : 'Hoogste donatie op stream van deze week.'}
          </p>
        </div>
      </div>
      <p className="text-pretty text-base font-semibold leading-relaxed">
        {goat.name} is nu het geitje van de week! Thanks voor de support <span aria-hidden="true">❤️</span>
      </p>
      <Link
        href="/volgen/doneren"
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-accent/50 px-4 font-bold text-foreground transition-colors hover:border-accent"
      >
        <HandHeart className="size-5 text-accent" aria-hidden />
        Steun de stream ook
      </Link>
    </section>
  )
}
