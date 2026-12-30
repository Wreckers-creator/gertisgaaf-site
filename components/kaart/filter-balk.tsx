'use client'

import { Check, ChevronDown, Eye, MapPin, Search, SlidersHorizontal, X } from 'lucide-react'
import { CATEGORIEEN, type CategorieId } from '@/lib/kaart/locaties'
import { cn } from '@/lib/utils'
import { CategorieIcoon, Voortgang } from './kaart-ui'

export type Tellingen = Record<CategorieId, { totaal: number; gevonden: number }>

export function FilterBalk({
  actief,
  tellingen,
  query,
  onQuery,
  open,
  onOpen,
  onToggle,
  onAllesTonen,
  onAlleenGebieden,
  zichtbaar,
  totaal,
  resultaten,
}: {
  actief: Set<CategorieId>
  tellingen: Tellingen
  query: string
  onQuery: (q: string) => void
  open: boolean
  onOpen: (open: boolean) => void
  onToggle: (id: CategorieId) => void
  onAllesTonen: () => void
  onAlleenGebieden: () => void
  zichtbaar: number
  totaal: number
  resultaten: number | null
}) {
  const allesAan = actief.size === CATEGORIEEN.length
  const alleenGebieden = actief.size === 1 && actief.has('gebieden')

  return (
    <section aria-label="Filters" className="flex flex-col gap-3"><p className="text-xs text-muted-foreground">Sommige plekken tellen in meerdere categorieën mee; de categorietotalen tellen daarom op tot meer dan het aantal locaties.</p>
      <div className="flex gap-2">
        <label className="relative flex min-w-0 flex-1 items-center">
          <span className="sr-only">Zoek op naam, categorie of beschrijving</span>
          <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Zoek een plek"
            enterKeyHint="search"
            className="h-12 w-full rounded-xl border border-border bg-card pl-9 pr-11 text-base outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery('')}
              className="absolute right-0 flex size-12 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label="Zoekveld leegmaken"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={() => onOpen(!open)}
          aria-expanded={open}
          aria-controls="kaart-filterpaneel"
          className={cn(
            'flex min-h-12 shrink-0 items-center gap-2 rounded-xl border px-3 font-bold transition-colors sm:px-4',
            open ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary',
          )}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          <span className="hidden min-[400px]:inline">{open?'Sluiten':'Filters'}</span>
          <span className="min-[400px]:hidden">{open?'Sluiten':'Filter'}</span>
          <span
            className={cn(
              'rounded-full px-2 text-xs tabular-nums',
              open ? 'bg-primary-foreground text-primary' : 'bg-primary text-primary-foreground',
            )}
          >
            {actief.size}
            <span className="sr-only"> actief</span>
          </span>
        </button>
      </div>

      <div className="-mx-3 lg:mx-0">
        <ul className="kaart-chips flex gap-2 overflow-x-auto px-3 lg:flex-wrap lg:px-0" aria-label="Categorieën">
          {CATEGORIEEN.map((cat) => {
            const aan = actief.has(cat.id)
            return (
              <li key={cat.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={aan}
                  onClick={() => onToggle(cat.id)}
                  className={cn(
                    'flex min-h-11 items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-sm font-semibold transition-colors',
                    aan ? 'border-foreground/70 bg-secondary text-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground',
                  )}
                >
                  <CategorieIcoon id={cat.id} className={cn('size-8 rounded-full', !aan && 'opacity-45')} />
                  <span className="whitespace-nowrap">{cat.kort}</span>
                  <span className="tabular-nums text-muted-foreground">{tellingen[cat.id].totaal}</span>
                  {aan && <Check className="size-4 text-foreground" aria-hidden />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground" aria-live="polite">
        {resultaten === null ? (
          <>
            <span className="font-semibold text-foreground">
              {zichtbaar} van {totaal} locaties zichtbaar
            </span>
            <span aria-hidden>·</span>
            <span>Kies wat je op de kaart wilt zien</span>
          </>
        ) : (
          <span className="font-semibold text-foreground">
            {resultaten} {resultaten === 1 ? 'resultaat' : 'resultaten'} voor &ldquo;{query.trim()}&rdquo;
          </span>
        )}
      </p>

      {open && (
        <div id="kaart-filterpaneel" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onAllesTonen}
              disabled={allesAan}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-2 text-sm font-bold hover:border-primary disabled:opacity-40"
            >
              <Eye className="size-4" aria-hidden />
              Alles tonen
            </button>
            <button
              type="button"
              onClick={onAlleenGebieden}
              disabled={alleenGebieden}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-2 text-sm font-bold hover:border-primary disabled:opacity-40"
            >
              <MapPin className="size-4" aria-hidden />
              Alleen gebieden
            </button>
          </div>
          <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIEEN.map((cat) => {
              const aan = actief.has(cat.id)
              const t = tellingen[cat.id]
              return (
                <li key={cat.id} className="border-b border-border/60 py-1">
                  <button
                    type="button"
                    aria-pressed={aan}
                    onClick={() => onToggle(cat.id)}
                    className="flex min-h-14 w-full items-center gap-3 text-left"
                  >
                    <CategorieIcoon id={cat.id} className={cn(!aan && 'opacity-45')} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn('truncate font-semibold', !aan && 'text-muted-foreground')}>{cat.label}</span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {t.gevonden}/{t.totaal} gevonden
                        </span>
                      </span>
                      <Voortgang waarde={t.gevonden} totaal={t.totaal} kleur={cat.id} />
                    </span>
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-md border',
                        aan ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                      )}
                      aria-hidden
                    >
                      {aan && <Check className="size-4" />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            onClick={() => onOpen(false)}
            className="flex min-h-11 items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className="size-4 rotate-180" aria-hidden />
            Paneel inklappen
          </button>
        </div>
      )}
    </section>
  )
}
