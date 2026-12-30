'use client'

import './kaart.css'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Maximize2, SearchX } from 'lucide-react'
import { CATEGORIE, CATEGORIEEN, LOCATIE_BY_SLUG, LOCATIES, type CategorieId, type Locatie } from '@/lib/kaart/locaties'
import { cn } from '@/lib/utils'
import { FilterBalk, type Tellingen } from './filter-balk'
import { Voortgang } from './kaart-ui'
import { LocatieDetail } from './locatie-detail'
import { LocatieLijst } from './locatie-lijst'
import type { KaartFocus, KaartMarker } from './leonida-kaart'
import { STANDAARD_FILTERS, useFilters, useGevonden } from './use-kaart-opslag'

const LeonidaKaart = dynamic(() => import('./leonida-kaart').then((m) => m.LeonidaKaart), {
  ssr: false,
  loading: () => <div className="kaart-map size-full animate-pulse" />,
})

const TOTAAL = LOCATIES.length
const opNaam = (a: Locatie, b: Locatie) => a.naam.localeCompare(b.naam, 'nl')

function zoek(q: string) {
  return LOCATIES.filter(
    (l) =>
      l.naam.toLowerCase().includes(q) ||
      l.beschrijving.toLowerCase().includes(q) ||
      l.regio.toLowerCase().includes(q) ||
      l.categorieen.some((c) => CATEGORIE[c].label.toLowerCase().includes(q)),
  )
}

function isDesktop() {
  return window.matchMedia('(min-width: 1024px)').matches
}

export function KaartPagina() {
  const params = useSearchParams()
  const { actief, setActief } = useFilters()
  const { gevonden, toggle } = useGevonden()
  const [query, setQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [lijstOpen, setLijstOpen] = useState(false)
  const [selectedSlug, setSelectedSlug] = useState<string | null>(() => {
    const slug = params.get('locatie')
    return slug && LOCATIE_BY_SLUG.has(slug) ? slug : null
  })
  const [focus, setFocus] = useState<KaartFocus | null>(null)
  const kaartRef = useRef<HTMLDivElement>(null)

  const q = query.trim().toLowerCase()
  const resultaten = useMemo(() => (q ? zoek(q).sort(opNaam) : null), [q])

  const zichtbaar = useMemo(
    () => resultaten ?? LOCATIES.filter((l) => l.categorieen.some((c) => actief.has(c))).sort(opNaam),
    [resultaten, actief],
  )

  const kleurVoor = useCallback(
    (loc: Locatie): CategorieId => loc.categorieen.find((c) => actief.has(c)) ?? loc.categorieen[0],
    [actief],
  )

  const selected = selectedSlug ? (LOCATIE_BY_SLUG.get(selectedSlug) ?? null) : null

  const markers = useMemo<KaartMarker[]>(() => {
    const lijst = zichtbaar.map((locatie) => ({ locatie, categorie: resultaten ? locatie.categorieen[0] : kleurVoor(locatie) }))
    if (selected && !zichtbaar.includes(selected)) lijst.push({ locatie: selected, categorie: kleurVoor(selected) })
    return lijst
  }, [zichtbaar, selected, kleurVoor, resultaten])

  const tellingen = useMemo(() => {
    const t = Object.fromEntries(CATEGORIEEN.map((c) => [c.id, { totaal: 0, gevonden: 0 }])) as Tellingen
    for (const loc of LOCATIES) {
      for (const c of loc.categorieen) {
        t[c].totaal++
        if (gevonden.has(loc.slug)) t[c].gevonden++
      }
    }
    return t
  }, [gevonden])

  const aantalGevonden = useMemo(() => LOCATIES.filter((l) => gevonden.has(l.slug)).length, [gevonden])

  const centreerOp = useCallback((loc: Locatie) => {
    const desktop = isDesktop()
    const h = kaartRef.current?.clientHeight ?? 400
    setFocus({ key: Date.now(), type: 'locatie', locatie: loc, offsetY: desktop ? 0 : Math.round(h * 0.28) })
  }, [])

  const select = useCallback(
    (slug: string | null, opties?: { centreer?: boolean; scroll?: boolean }) => {
      setSelectedSlug(slug)
      window.history.replaceState(window.history.state, '', slug ? `/kaart?locatie=${slug}` : '/kaart')
      const loc = slug ? LOCATIE_BY_SLUG.get(slug) : null
      if (!loc) return
      if (opties?.scroll && !isDesktop()) kaartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      if (opties?.centreer !== false) centreerOp(loc)
    },
    [centreerOp],
  )

  useEffect(() => {
    if (!selected) return
    if (!isDesktop()) kaartRef.current?.scrollIntoView({ block: 'start' })
    centreerOp(selected)
    // Only on first load: centre a location opened via a shared link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!resultaten || resultaten.length === 0) return
    const t = setTimeout(() => setFocus({ key: Date.now(), type: 'punten', punten: resultaten }), 350)
    return () => clearTimeout(t)
  }, [resultaten])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (selectedSlug) select(null)
      else if (filterOpen) setFilterOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedSlug, filterOpen, select])

  const zetFilters = (next: Set<CategorieId>) => {
    setActief(next)
    setQuery('')
  }

  const toggleCategorie = (id: CategorieId) => {
    const next = new Set(actief)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    zetFilters(next)
  }

  const heleKaart = () => setFocus({ key: Date.now(), type: 'alles' })

  const volgorde = selected && zichtbaar.includes(selected) ? zichtbaar : [...LOCATIES].sort(opNaam)
  const index = selected ? volgorde.indexOf(selected) : -1
  const stap = (delta: number) => {
    if (index < 0) return
    const next = volgorde[(index + delta + volgorde.length) % volgorde.length]
    select(next.slug)
  }

  const legeStaat = resultaten ? (
    <div className="flex flex-col items-start gap-3">
      <p className="flex items-center gap-2 text-muted-foreground">
        <SearchX className="size-5" aria-hidden />
        Niets gevonden voor &ldquo;{query.trim()}&rdquo;.
      </p>
      <button
        type="button"
        onClick={() => setQuery('')}
        className="flex min-h-11 items-center rounded-xl border border-border px-4 font-bold hover:border-primary"
      >
        Zoekopdracht wissen
      </button>
    </div>
  ) : (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">Er staat niets aan. Kies een categorie.</p>
      <button
        type="button"
        onClick={() => zetFilters(new Set(['gebieden']))}
        className="flex min-h-11 items-center rounded-xl border border-border px-4 font-bold hover:border-primary"
      >
        Alleen gebieden tonen
      </button>
    </div>
  )

  const detail = selected && (
    <LocatieDetail
      locatie={selected}
      gevonden={gevonden.has(selected.slug)}
      aantalGevonden={aantalGevonden}
      totaal={TOTAAL}
      onToggleGevonden={() => toggle(selected.slug)}
      onClose={() => select(null)}
      onVorige={() => stap(-1)}
      onVolgende={() => stap(1)}
      positie={`${index + 1} van ${volgorde.length}`}
    />
  )

  const lijst = (
    <LocatieLijst
      items={zichtbaar}
      kleurVoor={resultaten ? (l) => l.categorieen[0] : kleurVoor}
      gevonden={gevonden}
      selectedSlug={selectedSlug}
      onOpen={(loc) => select(loc.slug, { scroll: true })}
      leeg={legeStaat}
    />
  )

  return (
    <div className={cn('kaart-root mx-auto flex max-w-7xl flex-col gap-4 px-3 py-4 lg:px-6', selected && 'pb-[60dvh] lg:pb-4')}>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-4xl uppercase leading-none tracking-wide">GTA 6 kaart</h1>
          <p className="text-pretty text-muted-foreground">Tik op een plek en zie meteen wat het is.</p>
        </div>
        <div className="flex w-full items-center gap-3 text-sm sm:w-56">
          <Voortgang waarde={aantalGevonden} totaal={TOTAAL} />
          <span className="shrink-0 tabular-nums text-muted-foreground">
            {aantalGevonden}/{TOTAAL} gevonden
          </span>
        </div>
      </header>

      <FilterBalk
        actief={actief}
        tellingen={tellingen}
        query={query}
        onQuery={setQuery}
        open={filterOpen}
        onOpen={setFilterOpen}
        onToggle={toggleCategorie}
        onAllesTonen={() => zetFilters(new Set(CATEGORIEEN.map((c) => c.id)))}
        onAlleenGebieden={() => {
          zetFilters(new Set(['gebieden']))
          heleKaart()
        }}
        zichtbaar={zichtbaar.length}
        totaal={TOTAAL}
        resultaten={resultaten ? resultaten.length : null}
      />

      <div className="flex flex-col gap-4 lg:flex-row">
        <div
          ref={kaartRef}
className="relative isolate h-[calc(100vw-2rem)] w-full scroll-mt-20 overflow-hidden rounded-2xl border border-border lg:h-[calc(100dvh-15rem)] lg:min-h-[32rem] "

        >
          <LeonidaKaart
            markers={markers}
            found={gevonden}
            selectedSlug={selectedSlug}
            onSelect={(slug) => select(slug)}
            focus={focus}
          />
          <button
            type="button"
            onClick={heleKaart}
            className="absolute left-3 top-3 z-[500] flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-bold shadow-lg hover:border-primary"
          >
            <Maximize2 className="size-4" aria-hidden />
            Hele kaart
          </button>
          {zichtbaar.length === 0 && !selected && (
            <div className="absolute inset-x-3 bottom-3 z-[500] mx-auto max-w-sm rounded-2xl border border-border bg-card p-4 shadow-2xl">
              {legeStaat}
            </div>
          )}
        </div>

        <aside
          className="hidden flex-col overflow-hidden rounded-2xl border border-border bg-card lg:flex lg:h-[calc(100dvh-15rem)] lg:min-h-[32rem] lg:w-96 lg:shrink-0"
          aria-label={selected ? 'Locatiedetails' : 'Locaties'}
        >
          {selected ? (
            <div className="overflow-y-auto overscroll-contain p-5">{detail}</div>
          ) : (
            <>
              <h2 className="border-b border-border px-5 py-4 font-display text-xl uppercase tracking-wide">
                Locaties <span className="text-muted-foreground">({zichtbaar.length})</span>
              </h2>
              <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-2">{lijst}</div>
            </>
          )}
        </aside>
      </div>

      <section className="rounded-2xl border border-border bg-card lg:hidden" aria-labelledby="kaart-lijst-knop">
        <h2>
          <button
            id="kaart-lijst-knop"
            type="button"
            aria-expanded={lijstOpen}
            aria-controls="kaart-lijst"
            onClick={() => setLijstOpen((v) => !v)}
            className="flex min-h-14 w-full items-center justify-between gap-3 px-4 font-display text-xl uppercase tracking-wide"
          >
            <span>
              Locaties <span className="text-muted-foreground">({zichtbaar.length})</span>
            </span>
            <ChevronDown className={cn('size-5 transition-transform', lijstOpen && 'rotate-180')} aria-hidden />
          </button>
        </h2>
        {lijstOpen && (
          <div id="kaart-lijst" className="border-t border-border px-2 py-1">
            {lijst}
          </div>
        )}
      </section>

      {selected && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="kaart-detail-titel"
          className="fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-30 max-h-[58dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-card px-4 pb-5 pt-3 shadow-[0_-12px_32px_rgb(0_0_0/0.45)] lg:hidden"
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border" aria-hidden />
          {detail}
        </div>
      )}
    </div>
  )
}
