import { Check, Coins, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LOCATIONS, OUTFITS, RARITY, RARITY_ORDER, collectionId, formatTime } from '@/lib/heist/data'
import { ACHIEVEMENTS, type Profile, challengeById } from '@/lib/heist/progress'
import { cn } from '@/lib/utils'

function Heading({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h3 className="font-display text-xl uppercase leading-none">{children}</h3>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  )
}

export function GoalsPanel({ profile }: { profile: Profile }) {
  const sets = [
    { title: 'Vandaag', sub: 'Nieuwe elke dag', set: profile.daily },
    { title: 'Deze week', sub: 'Nieuwe elke maandag', set: profile.weekly },
  ]
  return (
    <div className="flex flex-col gap-6">
      {sets.map(({ title, sub, set }) => (
        <section key={title} className="flex flex-col gap-3">
          <Heading sub={sub}>{title}</Heading>
          <ul className="flex flex-col gap-2">
            {set.ids.map((id) => {
              const def = challengeById(id)
              if (!def) return null
              const value = Math.min(def.target, set.progress[id] ?? 0)
              const done = !!set.done[id]
              return (
                <li key={id} className="flex flex-col gap-2 rounded-2xl bg-secondary p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className={cn('text-pretty text-sm font-bold leading-snug', done && 'text-online')}>{def.text}</span>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-gold">
                      {done ? <Check className="size-4 text-online" aria-label="Gehaald" /> : <Coins className="size-4" aria-hidden />}
                      {def.reward}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-background" role="progressbar" aria-valuemin={0} aria-valuemax={def.target} aria-valuenow={value} aria-label={def.text}>
                    <div className={cn('h-full rounded-full', done ? 'bg-online' : 'bg-primary')} style={{ width: `${(value / def.target) * 100}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function OutfitPreview({ body, head, accent, className }: { body: string; head: string; accent: string; className?: string }) {
  return (
    <span className={cn('relative flex size-14 items-center justify-center rounded-full', className)} style={{ background: body }} aria-hidden>
      <span className="size-7 rounded-full border-4" style={{ background: head, borderColor: accent }} />
    </span>
  )
}

export function LooksPanel({ profile, onBuy, onWear }: { profile: Profile; onBuy: (id: string) => void; onWear: (id: string) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <Heading sub={`${profile.owned.length} van ${OUTFITS.length}`}>Outfits</Heading>
      <ul className="grid grid-cols-2 gap-2">
        {OUTFITS.map((o) => {
          const owned = profile.owned.includes(o.id)
          const wearing = profile.outfit === o.id
          const canBuy = !o.unlock && profile.coins >= o.cost
          return (
            <li key={o.id} className={cn('flex flex-col items-center gap-2 rounded-2xl border bg-secondary p-3 text-center', wearing ? 'border-primary' : 'border-transparent')}>
              <OutfitPreview body={o.body} head={o.head} accent={o.accent} className={cn(!owned && 'opacity-50')} />
              <span className="text-sm font-bold leading-tight">{o.name}</span>
              {owned ? (
                <Button type="button" size="sm" variant={wearing ? 'default' : 'outline'} onClick={() => onWear(o.id)} disabled={wearing} className="min-h-11 w-full rounded-full">
                  {wearing ? 'Aan' : 'Aantrekken'}
                </Button>
              ) : o.unlock ? (
                <span className="flex min-h-11 items-center gap-1 text-pretty text-xs leading-snug text-muted-foreground">
                  <Lock className="size-3 shrink-0" aria-hidden />
                  {o.unlock.type === 'level' ? `Level ${o.unlock.value}` : `${o.unlock.value} keer op rij ontsnappen`}
                </span>
              ) : (
                <Button type="button" size="sm" variant="outline" onClick={() => onBuy(o.id)} disabled={!canBuy} className="min-h-11 w-full gap-1 rounded-full">
                  <Coins className="size-4 text-gold" aria-hidden />
                  {o.cost}
                </Button>
              )}
            </li>
          )
        })}
      </ul>
      <p className="text-pretty text-center text-xs leading-relaxed text-muted-foreground">Munten verdien je alleen door te spelen. Niets kost echt geld.</p>
    </div>
  )
}

export function BookPanel({ profile }: { profile: Profile }) {
  const collected = Object.values(profile.collection).filter((n) => n > 0).length
  const earned = ACHIEVEMENTS.filter((a) => profile.achievements[a.id]).length
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <Heading sub={`${collected} van ${LOCATIONS.length * 5}`}>Verzamelboek</Heading>
        {LOCATIONS.map((l) => (
          <div key={l.id} className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{l.name}</p>
            <ul className="grid grid-cols-5 gap-1">
              {RARITY_ORDER.map((r) => {
                const n = profile.collection[collectionId(l.id, r)] ?? 0
                return (
                  <li
                    key={r}
                    className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border bg-secondary p-1 text-center"
                    style={{ borderColor: n ? RARITY[r].color : 'transparent' }}
                    title={n ? l.items[r] : RARITY[r].label}
                  >
                    <span className="size-3 rotate-45 rounded-sm" style={{ background: n ? RARITY[r].color : 'var(--muted-foreground)', opacity: n ? 1 : 0.3 }} aria-hidden />
                    <span className="line-clamp-2 text-[10px] font-bold leading-tight">{n ? l.items[r] : '???'}</span>
                    <span className="sr-only">{n ? `${RARITY[r].label}, ${n} keer` : `${RARITY[r].label}, nog niet gevonden`}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <Heading>Records</Heading>
        <dl className="flex flex-col divide-y divide-border rounded-2xl border border-border px-4">
          {LOCATIONS.map((l) => {
            const r = profile.records[l.id]
            return (
              <div key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <dt className="text-muted-foreground">{l.name}</dt>
                <dd className="font-bold tabular-nums">{r.escapes ? `${r.score.toLocaleString('nl-NL')} · ${r.rank} · ${formatTime(r.time)}` : 'Nog niet'}</dd>
              </div>
            )
          })}
          <div className="flex items-center justify-between gap-3 py-2 text-sm">
            <dt className="text-muted-foreground">Langste reeks</dt>
            <dd className="font-bold tabular-nums">{profile.bestStreak} op rij</dd>
          </div>
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <Heading sub={`${earned} van ${ACHIEVEMENTS.length}`}>Prestaties</Heading>
        <ul className="flex flex-col gap-2">
          {ACHIEVEMENTS.map((a) => {
            const done = !!profile.achievements[a.id]
            return (
              <li key={a.id} className={cn('flex items-center gap-3 rounded-2xl bg-secondary p-3', !done && 'opacity-60')}>
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', done ? 'bg-gold text-background' : 'bg-background text-muted-foreground')}>
                  {done ? <Check className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-bold leading-snug">{a.name}</span>
                  <span className="text-pretty text-xs leading-relaxed text-muted-foreground">{a.text}</span>
                </span>
                <span className="sr-only">{done ? 'Behaald' : 'Nog niet behaald'}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
