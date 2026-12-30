import { ArrowRight, Award, KeyRound, ListChecks, RotateCcw, Sparkles, Target, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LOCATIONS, type LocationDef, RARITY, formatMoney, formatTime, locationById } from '@/lib/heist/data'
import type { RunSummary } from '@/lib/heist/progress'
import { cn } from '@/lib/utils'

function Row({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn('text-sm font-bold tabular-nums', tone === 'good' && 'text-online', tone === 'bad' && 'text-destructive')}>{value}</dd>
    </div>
  )
}

function List({ icon: Icon, title, items }: { icon: typeof Award; title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-secondary p-3">
      <p className="flex items-center gap-2 text-sm font-bold">
        <Icon className="size-4 text-gold" aria-hidden />
        {title}
      </p>
      <ul className="flex flex-col gap-1">
        {items.map((t) => (
          <li key={t} className="text-pretty text-sm leading-relaxed text-muted-foreground">
            {t}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function HeistResults({
  summary,
  next,
  onNext,
  onAgain,
  onMenu,
}: {
  summary: RunSummary
  next: LocationDef | null
  onNext: (l: LocationDef) => void
  onAgain: () => void
  onMenu: () => void
}) {
  const s = summary.stats
  const showNext = next !== null && s.escaped && !summary.aborted
  const loc = locationById(s.locationId)
  const isLast = LOCATIONS[LOCATIONS.length - 1].id === loc.id
  const rare = s.found.filter((i) => i.rarity !== 'common')
  const rareNames = rare.map((i) => `${RARITY[i.rarity].label}: ${loc.items[i.rarity]}${i.jackpot ? ' (jackpot)' : ''}`)
  const title = summary.aborted ? 'Zonder buit' : s.escaped ? 'Ontsnapt!' : 'Gepakt!'
  const text = summary.aborted ? 'Je reed weg met een lege tas. Dit telt niet mee voor je reeks of records.' : s.escaped ? `${loc.name} is gelukt.` : s.reason

  return (
    <section aria-labelledby="heist-result-title" className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <div
          className={cn(
            'flex size-20 shrink-0 items-center justify-center rounded-2xl border-2 font-display text-4xl',
            summary.aborted
              ? 'border-border bg-secondary text-muted-foreground'
              : s.escaped
                ? 'border-gold bg-gold/15 text-gold'
                : 'border-destructive bg-destructive/15 text-destructive',
          )}
          aria-label={summary.rank ? `Rang ${summary.rank}` : 'Geen rang'}
        >
          {summary.rank ?? '-'}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id="heist-result-title" className="font-display text-3xl uppercase leading-none">
            {title}
          </h3>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{text}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-secondary p-3">
          <p className="font-display text-2xl leading-none text-gold">{summary.score.toLocaleString('nl-NL')}</p>
          <p className="pt-1 text-xs text-muted-foreground">Score</p>
        </div>
        <div className="rounded-2xl bg-secondary p-3">
          <p className="font-display text-2xl leading-none text-primary">+{summary.xp}</p>
          <p className="pt-1 text-xs text-muted-foreground">XP</p>
        </div>
        <div className="rounded-2xl bg-secondary p-3">
          <p className="font-display text-2xl leading-none text-online">+{summary.coins}</p>
          <p className="pt-1 text-xs text-muted-foreground">Munten</p>
        </div>
      </div>

      {summary.levelAfter > summary.levelBefore && (
        <p className="rounded-2xl bg-primary px-4 py-3 text-center font-bold text-primary-foreground">Level omhoog! Je bent nu level {summary.levelAfter}.</p>
      )}

      <dl className="flex flex-col divide-y divide-border rounded-2xl border border-border px-4">
        <Row label="Verzamelde buit" value={formatMoney(s.collected)} />
        <Row label="Veiliggesteld" value={formatMoney(s.secured)} tone="good" />
        <Row label="Doel" value={`${formatMoney(loc.goal)}${s.escaped && s.secured >= loc.goal ? ' gehaald' : ''}`} tone={s.escaped && s.secured >= loc.goal ? 'good' : undefined} />
        <Row label="Verloren" value={formatMoney(s.collected - s.secured)} tone={s.collected - s.secured > 0 ? 'bad' : undefined} />
        <Row label="Kombo" value={`${s.maxCombo} (x${s.comboMult.toFixed(1)})`} />
        <Row label="Hebzucht" value={`${Math.round(s.maxGreed * 100)}%`} />
        <Row label="Beveiliging" value={`Niveau ${s.security} van 5`} />
        <Row label="Kluizen gekraakt" value={String(s.vaults)} />
        <Row label="Speeltijd" value={formatTime(s.time)} />
        {s.escaped && !summary.aborted && <Row label="Op rij ontsnapt" value={String(summary.streak)} />}
      </dl>

      <List icon={Sparkles} title="Zeldzame vondsten" items={rareNames} />
      <List icon={KeyRound} title="Beloningen" items={summary.rewards} />
      <List icon={Trophy} title="Nieuwe records" items={summary.records} />
      <List icon={ListChecks} title="Opdrachten gehaald" items={summary.missions} />
      <List icon={Target} title="Uitdagingen gehaald" items={summary.challenges} />
      <List icon={Award} title="Nieuwe prestaties" items={summary.achievements} />
      <List icon={Sparkles} title="Nieuw in je verzamelboek" items={summary.newItems} />
      {summary.streakBonus && <p className="rounded-2xl bg-gold/15 px-4 py-3 text-center text-sm font-bold text-gold">{summary.streakBonus}</p>}

      <div className="flex flex-col gap-2">
        {!showNext && !summary.aborted && !isLast && (
          <p className="text-pretty text-center text-sm leading-relaxed text-muted-foreground">
            Ontsnap met minstens {formatMoney(loc.goal)} om het volgende level vrij te spelen.
          </p>
        )}
        {showNext && (
          <Button type="button" onClick={() => onNext(next)} className="min-h-14 gap-2 rounded-full text-base font-bold">
            Volgende level: {next.name}
            <ArrowRight className="size-5" aria-hidden />
          </Button>
        )}
        <Button type="button" variant={showNext ? 'outline' : 'default'} onClick={onAgain} className={cn('min-h-12 gap-2 rounded-full text-base', !showNext && 'font-bold')}>
          <RotateCcw className="size-4" aria-hidden />
          Nog een keer
        </Button>
        <Button type="button" variant="outline" onClick={onMenu} className="min-h-12 rounded-full">
          Naar het menu
        </Button>
      </div>
    </section>
  )
}
