import { Bell, Check } from 'lucide-react'
import { BELL_REASONS } from '@/lib/bell'
import { NotifyBell } from './notify-bell'

export function BellPromo() {
  return (
    <section
      aria-labelledby="bell-promo-title"
      className="flex flex-col gap-5 rounded-3xl border-2 border-primary bg-card p-5 shadow-[0_0_40px_-12px_var(--primary)]"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Bell className="size-8" aria-hidden />
        </span>
        <h2 id="bell-promo-title" className="text-balance font-display text-4xl uppercase leading-none tracking-wide">
          Melding voor de streams
        </h2>
      </div>
      <p className="text-pretty leading-relaxed text-muted-foreground">
        Zet het belletje aan en krijg een melding zodra we live gaan. Plus extra voordelen.
      </p>
      <ul className="flex flex-col gap-2">
        {BELL_REASONS.map((reason) => (
          <li key={reason} className="flex items-start gap-2 text-pretty leading-relaxed">
            <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
            {reason}
          </li>
        ))}
      </ul>
      <NotifyBell />
      <p className="text-xs text-muted-foreground">Max 1 melding per dag. Afmelden kan altijd via het belletje.</p>
    </section>
  )
}
