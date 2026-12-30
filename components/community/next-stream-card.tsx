'use client'

import { CalendarClock, CalendarPlus } from 'lucide-react'
import type { NextStream } from '@/lib/push-shared'
import { usePush } from './use-push'

const TZ = 'Europe/Amsterdam'
const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ })

export function formatStreamMoment(iso: string, now = new Date()) {
  const at = new Date(iso)
  const time = at.toLocaleTimeString('nl-NL', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  let day: string
  if (dayKey(at) === dayKey(now)) day = 'Vandaag'
  else if (dayKey(at) === dayKey(tomorrow)) day = 'Morgen'
  else {
    day = at.toLocaleDateString('nl-NL', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' })
    day = day.charAt(0).toUpperCase() + day.slice(1)
  }
  return { day, time, started: at.getTime() <= now.getTime() }
}

export function NextStreamCard() {
  const { data } = usePush()
  const next = data?.settings.nextStream
  if (!next) return null
  return <NextStreamView next={next} />
}

function NextStreamView({ next }: { next: NextStream }) {
  const { day, time, started } = formatStreamMoment(next.at)
  return (
    <section
      aria-labelledby="next-stream-title"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <CalendarClock className="size-6" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id="next-stream-title" className="text-xs font-bold uppercase tracking-widest text-primary">
            {started ? 'Stream is begonnen' : 'Volgende stream'}
          </h2>
          <p className="font-display text-3xl uppercase leading-none tracking-wide">
            {started ? `Sinds ${time}` : `${day} · ${time}`}
          </p>
          {next.title && <p className="text-pretty text-sm leading-snug text-muted-foreground">{next.title}</p>}
        </div>
      </div>
      {!started && (
        <a
          href={`/api/community/agenda?at=${encodeURIComponent(next.at)}`}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-4 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CalendarPlus className="size-4" aria-hidden />
          Zet in je agenda
        </a>
      )}
    </section>
  )
}
