'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import { Check, Eye, EyeOff, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react'
import { CATEGORY_INFO, MAP_GROUPS, type MapLocation, type MapTone } from '@/lib/map-shared'
import { cn } from '@/lib/utils'

const GtaMap = dynamic(() => import('./gta-map').then((m) => m.GtaMap), {
  ssr: false,
  loading: () => <div className="gta-map size-full animate-pulse" />,
})

const FOUND_KEY = 'gg-kaart-gevonden'
const fetcher = (url: string) => fetch(url).then((r) => r.json())

export const TONE_CLASS: Record<MapTone, string> = {
  primary: 'bg-primary text-primary-foreground',
  accent: 'bg-accent text-accent-foreground',
  gold: 'bg-gold text-background',
  teal: 'bg-teal text-background',
  online: 'bg-online text-background',
}

type Focus = { key: number; points: { lat: number; lng: number }[] }

function useFound() {
  const [found, setFound] = useState<Set<number>>(() => new Set())
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FOUND_KEY)
      if (raw) setFound(new Set(JSON.parse(raw) as number[]))
    } catch {}
  }, [])
  const toggle = useCallback((id: number) => {
    setFound((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        localStorage.setItem(FOUND_KEY, JSON.stringify([...next]))
      } catch {}
      return next
    })
  }, [])
  return { found, toggle }
}

function useFillHeight() {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const top = el.getBoundingClientRect().top + window.scrollY
      setHeight(Math.max(320, window.innerHeight - top))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])
  return { ref, height }
}

export function MapExplorer() {
  const fill = useFillHeight()
  const { data, error } = useSWR<MapLocation[]>('/api/community/map', fetcher)
  const locations = useMemo(() => (Array.isArray(data) ? data : []), [data])
  const { found, toggle } = useFound()
  const [shown, setShown] = useState<Set<string>>(() => new Set())
  const [hideFound, setHideFound] = useState(false)
  const [query, setQuery] = useState('')
  const [panelOpen, setPanelOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [focus, setFocus] = useState<Focus | null>(null)

  const counts = useMemo(() => {
    const c: Record<string, { total: number; found: number }> = {}
    for (const loc of locations) {
      c[loc.category] ??= { total: 0, found: 0 }
      c[loc.category].total++
      if (found.has(loc.id)) c[loc.category].found++
    }
    return c
  }, [locations, found])

  const q = query.trim().toLowerCase()
  const matches = useMemo(
    () =>
      q
        ? locations.filter(
            (l) =>
              l.title.toLowerCase().includes(q) ||
              l.description.toLowerCase().includes(q) ||
              (CATEGORY_INFO[l.category]?.label.toLowerCase().includes(q) ?? false),
          )
        : [],
    [locations, q],
  )

  const visible = useMemo(
    () =>
      locations.filter(
        (l) =>
          (shown.has(l.category) || l.id === selectedId) &&
          !(hideFound && found.has(l.id) && l.id !== selectedId),
      ),
    [locations, shown, hideFound, found, selectedId],
  )

  const selected = locations.find((l) => l.id === selectedId) ?? null
  const filledIds = MAP_GROUPS.flatMap((g) => g.categories.map((c) => c.id)).filter(
    (id) => (counts[id]?.total ?? 0) > 0,
  )
  const allHidden = shown.size === 0

  const focusOn = (cats: Set<string>) => {
    const points = locations.filter((l) => cats.has(l.category))
    if (points.length) setFocus({ key: Date.now(), points })
  }

  const toggleCategory = (id: string) =>
    setShown((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleGroup = (ids: string[]) =>
    setShown((prev) => {
      const next = new Set(prev)
      const allOn = ids.every((id) => next.has(id))
      for (const id of ids) {
        if (allOn) next.delete(id)
        else next.add(id)
      }
      return next
    })

  const only = (id: string) => {
    const next = new Set([id])
    setShown(next)
    setSelectedId(null)
    setPanelOpen(false)
    focusOn(next)
  }

  const openLocation = (loc: MapLocation) => {
    setSelectedId(loc.id)
    setPanelOpen(false)
    setFocus({ key: Date.now(), points: [loc] })
  }

  const showOnMap = () => {
    setPanelOpen(false)
    focusOn(shown)
  }

  const shownCount = visible.filter((l) => shown.has(l.category)).length

  const panel = (
    <div className="flex h-full flex-col">
      <div className="flex flex-col gap-3 border-b border-border p-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-3xl uppercase leading-none tracking-wide">GTA 6 kaart</h1>
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            className="flex size-11 items-center justify-center rounded-xl bg-secondary lg:hidden"
            aria-label="Filters sluiten"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <label className="relative flex items-center">
          <span className="sr-only">Zoek een plek</span>
          <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Zoek een plek"
            enterKeyHint="search"
            className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-10 text-base outline-none focus-visible:border-primary [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-0 flex size-11 items-center justify-center text-muted-foreground"
              aria-label="Zoekveld leegmaken"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>
        {!q && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={hideFound}
              onClick={() => setHideFound((v) => !v)}
              className={cn(
                'flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition-colors',
                hideFound ? 'border-primary bg-primary/15 text-primary' : 'border-border',
              )}
            >
              <Check className="size-4" aria-hidden />
              Verberg gevonden
            </button>
            <button
              type="button"
              onClick={() => setShown(allHidden ? new Set(filledIds) : new Set())}
              disabled={allHidden && filledIds.length === 0}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border text-sm font-bold disabled:opacity-40"
            >
              {allHidden ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
              {allHidden ? 'Alles tonen' : 'Alles verbergen'}
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
        {!data && !error && <p className="pt-5 text-muted-foreground">Plekken laden…</p>}
        {error && <p className="pt-5 text-muted-foreground">Plekken laden lukt niet. Ververs de pagina.</p>}

        {q ? (
          <section aria-label="Zoekresultaten" className="flex flex-col pt-3">
            {matches.length === 0 ? (
              <p className="pt-2 text-muted-foreground">Niets gevonden voor &ldquo;{query.trim()}&rdquo;.</p>
            ) : (
              <ul className="flex flex-col">
                {matches.map((loc) => {
                  const info = CATEGORY_INFO[loc.category]
                  return (
                    <li key={loc.id} className="border-b border-border/60 last:border-b-0">
                      <button
                        type="button"
                        onClick={() => openLocation(loc)}
                        className="flex min-h-14 w-full items-center gap-3 text-left"
                      >
                        {info && (
                          <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', TONE_CLASS[info.tone])}>
                            <info.icon className="size-4" aria-hidden />
                          </span>
                        )}
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate font-semibold">{loc.title}</span>
                          <span className="text-sm text-muted-foreground">{info?.label}</span>
                        </span>
                        {found.has(loc.id) && <Check className="size-4 text-online" aria-label="Gevonden" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        ) : (
          <>
            {data && allHidden && (
              <p className="pt-5 text-pretty text-muted-foreground">Tik op wat je wilt zien. De kaart begint leeg.</p>
            )}
            {MAP_GROUPS.map((group) => {
              const ids = group.categories.map((c) => c.id).filter((id) => (counts[id]?.total ?? 0) > 0)
              const groupOff = ids.every((id) => !shown.has(id))
              return (
                <section key={group.id} aria-labelledby={`grp-${group.id}`} className="flex flex-col pt-5">
                  <div className="flex items-center justify-between gap-2 pb-1">
                    <h2 id={`grp-${group.id}`} className="font-display text-xl uppercase leading-none tracking-wide">
                      {group.label}
                    </h2>
                    {ids.length > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleGroup(ids)}
                        aria-label={groupOff ? `${group.label} tonen` : `${group.label} verbergen`}
                        className="flex size-11 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
                      >
                        {groupOff ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                      </button>
                    )}
                  </div>
                  <ul className="flex flex-col">
                    {group.categories.map((cat) => {
                      const on = shown.has(cat.id)
                      const c = counts[cat.id] ?? { total: 0, found: 0 }
                      const empty = c.total === 0
                      return (
                        <li key={cat.id} className="flex items-center gap-2 border-b border-border/60 last:border-b-0">
                          <button
                            type="button"
                            aria-pressed={on}
                            disabled={empty}
                            onClick={() => toggleCategory(cat.id)}
                            className={cn(
                              'flex min-h-12 flex-1 items-center gap-3 text-left transition-opacity disabled:cursor-not-allowed',
                              !on && 'opacity-50',
                              empty && 'opacity-30',
                            )}
                          >
                            <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', TONE_CLASS[group.tone])}>
                              <cat.icon className="size-4" aria-hidden />
                            </span>
                            <span className="flex-1 font-semibold">{cat.label}</span>
                            <span className="text-sm tabular-nums text-muted-foreground">
                              {empty ? 'Nog leeg' : `${c.found}/${c.total}`}
                            </span>
                            {!empty && (
                              <span
                                className={cn(
                                  'flex size-6 shrink-0 items-center justify-center rounded-md border',
                                  on ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                                )}
                                aria-hidden
                              >
                                {on && <Check className="size-4" />}
                              </span>
                            )}
                          </button>
                          {!empty && (
                            <button
                              type="button"
                              onClick={() => only(cat.id)}
                              className="flex min-h-11 items-center rounded-lg border border-border px-2.5 text-xs font-bold uppercase tracking-wide hover:border-primary hover:text-primary"
                              aria-label={`Alleen ${cat.label} tonen`}
                            >
                              Alleen
                            </button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </>
        )}
      </div>

      {!q && (
        <div className="border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:hidden">
          <button
            type="button"
            onClick={showOnMap}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground"
          >
            <MapIcon className="size-5" aria-hidden />
            {shownCount === 0 ? 'Naar de kaart' : `Toon ${shownCount} ${shownCount === 1 ? 'plek' : 'plekken'}`}
          </button>
        </div>
      )}
    </div>
  )

  const info = selected ? CATEGORY_INFO[selected.category] : null

  return (
    <div
      ref={fill.ref}
      className="relative flex h-[calc(100dvh-4rem)] overflow-hidden"
      style={fill.height ? { height: fill.height } : undefined}
    >
      <aside
        className={cn(
          'absolute inset-0 z-[1000] bg-card pb-16 transition-transform duration-300 lg:static lg:z-auto lg:w-96 lg:shrink-0 lg:translate-x-0 lg:border-r lg:border-border lg:pb-0',
          panelOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Filters"
        inert={!panelOpen ? true : undefined}
      >
        {panel}
      </aside>

      <div className="relative isolate flex-1">
        <GtaMap
          locations={visible}
          found={found}
          selectedId={selectedId}
          onSelect={setSelectedId}
          focus={focus}
        />

        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="absolute left-3 top-3 z-[500] flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 font-bold shadow-lg lg:hidden"
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters
          {shown.size > 0 && (
            <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{shown.size}</span>
          )}
        </button>

        {data && allHidden && !selected && (
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="absolute inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[500] mx-auto flex min-h-12 max-w-md items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 font-semibold shadow-2xl lg:hidden"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Kies wat je op de kaart wilt zien
          </button>
        )}

        {selected && info && (
          <div className="absolute inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[500] mx-auto flex max-w-md flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xl lg:bottom-3">
            <div className="flex items-start gap-3">
              <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', TONE_CLASS[info.tone])}>
                <info.icon className="size-5" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{info.label}</span>
                <h2 className="font-display text-2xl uppercase leading-none tracking-wide">{selected.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="-mr-1 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
                aria-label="Sluiten"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {selected.description && <p className="text-pretty leading-relaxed">{selected.description}</p>}
            <button
              type="button"
              aria-pressed={found.has(selected.id)}
              onClick={() => toggle(selected.id)}
              className={cn(
                'flex min-h-11 items-center justify-center gap-2 rounded-xl font-bold transition-colors',
                found.has(selected.id) ? 'bg-online text-background' : 'border border-border',
              )}
            >
              <Check className="size-4" aria-hidden />
              {found.has(selected.id) ? 'Gevonden' : 'Markeer als gevonden'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
