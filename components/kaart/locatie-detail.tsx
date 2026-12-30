'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Link2, MapPin, X } from 'lucide-react'
import { CATEGORIE, STATUS_LABEL, herkomstLabel, type Locatie, type StatusId } from '@/lib/kaart/locaties'
import { cn } from '@/lib/utils'
import { CategorieIcoon, Voortgang } from './kaart-ui'

const STATUS_STYLE: Record<StatusId, string> = {
  bevestigd: 'border-online/50 bg-online/15 text-online',
  beeld: 'border-primary/50 bg-primary/15 text-primary',
  positie: 'border-gold/50 bg-gold/15 text-gold',
  functie: 'border-border bg-secondary text-muted-foreground', gerucht: 'border-red-500/50 bg-red-500/15 text-red-700',
}

export function LocatieDetail({
  locatie,
  gevonden,
  aantalGevonden,
  totaal,
  onToggleGevonden,
  onClose,
  onVorige,
  onVolgende,
  positie,
  className,
}: {
  locatie: Locatie
  gevonden: boolean
  aantalGevonden: number
  totaal: number
  onToggleGevonden: () => void
  onClose: () => void
  onVorige: () => void
  onVolgende: () => void
  positie: string
  className?: string
}) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [gedeeld, setGedeeld] = useState<'idle' | 'ok' | 'fout'>('idle')
  const hoofd = locatie.categorieen[0]

  useEffect(() => {
    setGedeeld('idle')
    titleRef.current?.focus({ preventScroll: true })
  }, [locatie.slug])

  const deel = async () => {
    const url = `${window.location.origin}/kaart?locatie=${locatie.slug}`
    try {
      await navigator.clipboard.writeText(url)
      setGedeeld('ok')
    } catch {
      setGedeeld('fout')
    }
    setTimeout(() => setGedeeld('idle'), 2500)
  }

  return (
    <article aria-labelledby="kaart-detail-titel" className={cn('flex flex-col gap-5', className)}>
      <div className="flex items-start gap-3">
        <CategorieIcoon id={hoofd} className="size-12 rounded-xl [&_svg]:size-6" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{locatie.regio}</span>
          </p>
          <h2
            id="kaart-detail-titel"
            ref={titleRef}
            tabIndex={-1}
            className="text-balance font-display text-3xl uppercase leading-none tracking-wide outline-none"
          >
            {locatie.naam}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label="Sluiten"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <ul className="flex flex-wrap gap-2" aria-label="Categorieën">
        {locatie.categorieen.map((id) => (
          <li
            key={id}
            className={cn('kaart-swatch flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold', `kaart-kleur-${id}`)}
          >
            {CATEGORIE[id].label}
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-1.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Wat is hier?</h3>
        <p className="text-pretty text-base leading-relaxed">{locatie.beschrijving}</p>
      </section>

      <section className="flex flex-col gap-1.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Wat kun je hier doen?</h3>
        <p className={cn('text-pretty leading-relaxed', !locatie.doen && 'text-muted-foreground')}>
          {locatie.doen ?? 'Nog niet bekend. Rockstar heeft dit nog niet laten zien.'}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Hoe zeker is dit?</h3>
        <ul className="flex flex-wrap gap-2">
          {locatie.status.map((s) => (
            <li key={s} className={cn('rounded-md border px-2 py-1 text-xs font-bold', STATUS_STYLE[s])}>
              {STATUS_LABEL[s]}
            </li>
          ))}
        </ul>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Herkomst: {herkomstLabel(locatie)} · Bron: {locatie.bron}
          {!locatie.categorieen.includes('gebieden') && (
            <>
              <br />
              {locatie.zekerheid === 'C' ? 'Gebiedsmarker: ongeveer dit gebied.' : 'Positie: ongeveer (schatting).'}
            </>
          )}
        </p>
      </section>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          aria-pressed={gevonden}
          onClick={onToggleGevonden}
          className={cn(
            'flex min-h-12 items-center justify-center gap-2 rounded-xl font-bold transition-colors',
            gevonden ? 'bg-online text-online-foreground' : 'bg-primary text-primary-foreground hover:opacity-90',
          )}
        >
          <Check className="size-5" aria-hidden />
          {gevonden ? 'Gevonden' : 'Markeer als gevonden'}
        </button>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Voortgang waarde={aantalGevonden} totaal={totaal} />
          <span className="shrink-0 tabular-nums">
            {aantalGevonden}/{totaal} gevonden
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onVorige}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border hover:border-primary"
          aria-label="Vorige locatie"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <span className="flex-1 text-center text-sm tabular-nums text-muted-foreground">{positie}</span>
        <button
          type="button"
          onClick={onVolgende}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border hover:border-primary"
          aria-label="Volgende locatie"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={deel}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-bold hover:border-primary"
        >
          {gedeeld === 'ok' ? <Check className="size-4 text-online" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
          {gedeeld === 'ok' ? 'Gekopieerd' : gedeeld === 'fout' ? 'Lukt niet' : 'Deel'}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {gedeeld === 'ok' ? 'Link gekopieerd' : ''}
      </span>
    </article>
  )
}
