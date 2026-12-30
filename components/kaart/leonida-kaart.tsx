'use client'

import'./kaart-fix.css'
import'leaflet/dist/leaflet.css'
import  L  from'leaflet';import { createElement, useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CATEGORIE, KAART_SIZE, LOCATIES, type CategorieId, type Locatie } from '@/lib/kaart/locaties'; import { voegTilesToe } from './kaart-tiles'

export type KaartMarker = { locatie: Locatie; categorie: CategorieId }
export type KaartFocus =
  | { key: number; type: 'alles' }
  | { key: number; type: 'punten'; punten: Locatie[] }
  | { key: number; type: 'locatie'; locatie: Locatie; offsetY: number }

const LABEL_ZOOM = 0.25
const iconCache = new Map<CategorieId, string>()

function iconSvg(cat: CategorieId) {
  let svg = iconCache.get(cat)
  if (!svg) {
    svg = renderToStaticMarkup(createElement(CATEGORIE[cat].icon, { size: 18, strokeWidth: 2.25, 'aria-hidden': true }))
    iconCache.set(cat, svg)
  }
  return svg
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

function markerIcon(m: KaartMarker, found: boolean, selected: boolean) {
  const gebied = m.locatie.categorieen.includes('gebieden')
  return L.divIcon({
    className: '',
    html: `<div class="kaart-marker kaart-kleur-${m.categorie}" data-gebied="${gebied}" data-zekerheid="${m.locatie.zekerheid ?? 'B'}" data-found="${found}" data-selected="${selected}"><span class="kaart-pin">${iconSvg(m.categorie)}</span><span class="kaart-label">${escapeHtml(m.locatie.naam)}</span></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

type Rect = { l: number; r: number; t: number; b: number }
const overlaps = (a: Rect, b: Rect) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t

export function LeonidaKaart({
  markers,
  found,
  selectedSlug,
  onSelect,
  focus,
}: {
  markers: KaartMarker[]
  found: Set<string>
  selectedSlug: string | null
  onSelect: (slug: string | null) => void
  focus: KaartFocus | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const markerRefs = useRef<{ marker: L.Marker; m: KaartMarker }[]>([])
  const layoutRef = useRef<() => void>(() => {})
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const selectedRef = useRef(selectedSlug)
  selectedRef.current = selectedSlug

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const bounds = L.latLngBounds([0, 0], [KAART_SIZE, KAART_SIZE])
    const map = L.map(el, {
      crs: L.CRS.Simple,
      minZoom: -2.5,
      maxZoom:6,
zoomSnap:0,
      zoomDelta: 0.5,
      attributionControl: false,
      zoomControl: false,
      maxBounds: bounds.pad(1),
      maxBoundsViscosity: 0.8,
    })
    voegTilesToe(L, map)
    setStatus('ready')
    L.control.zoom({ position: 'topright', zoomInTitle: 'Inzoomen', zoomOutTitle: 'Uitzoomen' }).addTo(map)
    map.fitBounds(bounds.pad(0.02), { animate: false })
    map.on('click', () => onSelectRef.current(null))
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    layoutRef.current = () => {
      const showSmall = map.getZoom() >= LABEL_ZOOM
      const size = map.getSize()
      const pins: Rect[] = markerRefs.current.map(({ marker }) => {
        const p = map.latLngToContainerPoint(marker.getLatLng())
        return { l: p.x - 18, r: p.x + 18, t: p.y - 18, b: p.y + 18 }
      })
      const placed: Rect[] = [
        { l: 0, r: 152, t: 0, b: 64 },
        { l: size.x - 56, r: size.x, t: 0, b: 104 },
      ]
      const ordered = [...markerRefs.current].sort((a, b) => rank(a.m) - rank(b.m) || a.m.locatie.lng - b.m.locatie.lng)
      for (const { marker, m } of ordered) {
        const node = marker.getElement()?.querySelector<HTMLElement>('.kaart-marker')
        if (!node) continue
        const gebied = m.locatie.categorieen.includes('gebieden')
        const selected = m.locatie.slug === selectedRef.current
        let pos: string | null = null
        let dx = 0
        if (gebied || selected || showSmall) {
          const p = map.latLngToContainerPoint(marker.getLatLng())
          const raw = m.locatie.naam.length * (gebied ? 8.6 : 7.2) + 18
          const w = Math.min(132, raw)
          const h = Math.ceil(raw / 132) * 17 + 4
          const overLeft = 4 - (p.x - w / 2)
          const overRight = p.x + w / 2 - (size.x - 4)
          const sx = overLeft > 0 ? overLeft : overRight > 0 ? -overRight : 0
          const candidates: [string, Rect, number][] = [
            ['onder', { l: p.x - w / 2 + sx, r: p.x + w / 2 + sx, t: p.y + 21, b: p.y + 21 + h }, sx],
            ['boven', { l: p.x - w / 2 + sx, r: p.x + w / 2 + sx, t: p.y - 21 - h, b: p.y - 21 }, sx],
            ['rechts', { l: p.x + 22, r: p.x + 22 + w, t: p.y - h / 2, b: p.y + h / 2 }, 0],
            ['links', { l: p.x - 22 - w, r: p.x - 22, t: p.y - h / 2, b: p.y + h / 2 }, 0],
          ]
          const isOwn = (o: Rect) => Math.abs(o.l - (p.x - 18)) < 0.5 && Math.abs(o.t - (p.y - 18)) < 0.5
          const score = (r: Rect) =>
            placed.filter((o) => overlaps(o, r)).length * 10 +
            pins.filter((o) => !isOwn(o) && overlaps(o, r)).length * 6 +
            (r.l < 0 || r.r > size.x || r.t < 0 || r.b > size.y ?50 : 0)
          const scored = candidates.map((c) => ({ c, s: score(c[1]) })).sort((a, b) => a.s - b.s)
          const best = scored[0]
          if (best.s === 0 || gebied || selected) {
            pos = best.c[0]
            dx = best.c[2]
            placed.push(best.c[1])
          }
        }
        node.dataset.label = String(pos !== null)
        node.dataset.pos = pos ?? 'onder'
        node.style.setProperty('--kaart-dx', `${dx}px`)
      }
    }
    const rank = (m: KaartMarker) =>
      m.locatie.slug === selectedRef.current ? 0 : m.locatie.categorieen.includes('gebieden') ? 1 : 2
    map.on('zoomend moveend', () => layoutRef.current())

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(el)
    return () => {
      observer.disconnect()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    layer.clearLayers()
    markerRefs.current = markers.map((m) => {
      const selected = m.locatie.slug === selectedSlug
      const marker = L.marker([m.locatie.lat, m.locatie.lng], {
        icon: markerIcon(m, found.has(m.locatie.slug), selected),
        title: m.locatie.naam,
        alt: m.locatie.naam,
        keyboard: true,
        zIndexOffset: selected ? 1500 : m.locatie.categorieen.includes('gebieden') ? 500 : 0,
      })
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e)
        onSelectRef.current(m.locatie.slug)
      })
      marker.addTo(layer)
      const el = marker.getElement()
      if (el) {
        el.setAttribute('role', 'button')
        el.setAttribute('aria-label', `${m.locatie.naam}, ${CATEGORIE[m.categorie].label}`)
        el.removeAttribute('title')
      }
      return { marker, m }
    })
    layoutRef.current()
  }, [markers, found, selectedSlug])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !focus) return
    if (focus.type === 'alles') {
      map.flyToBounds(L.latLngBounds([0, 0], [KAART_SIZE, KAART_SIZE]), { padding: [48, 48], duration: 0.5 })
    } else if (focus.type === 'punten') {
      if (focus.punten.length === 0) return
      if (focus.punten.length === 1) {
        const p = focus.punten[0]
        map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 0.5), { duration: 0.5 })
      } else {
        map.flyToBounds(L.latLngBounds(focus.punten.map((p) => [p.lat, p.lng] as L.LatLngTuple)), {
          padding: [48, 48],
          maxZoom: 0.75,
          duration: 0.5,
        })
      }
    } else {
      const zoom = Math.max(map.getZoom(), 0.5)
      const point = map.project([focus.locatie.lat, focus.locatie.lng], zoom).add([0, focus.offsetY])
      map.flyTo(map.unproject(point, zoom), zoom, { duration: 0.5 })
    }
  }, [focus])

  return (
    <div className="relative size-full">
      <div ref={containerRef} className="kaart-map size-full" role="region" aria-label="Interactieve kaart van Leonida" />
      {status !== 'ready' && (
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center bg-background/70" role="status">
          <span className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 font-semibold">
            {status === 'loading' && (
              <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden />
            )}
            {status === 'loading' ? 'Kaart laden…' : 'De kaart laadt niet. Ververs de pagina.'}
          </span>
        </div>
      )}
    </div>
  )
}
