'use client'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { createElement, useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CATEGORY_INFO, MAP_SIZE, type MapLocation } from '@/lib/map-shared'

const iconCache = new Map<string, string>()

function iconSvg(category: string) {
  const cached = iconCache.get(category)
  if (cached) return cached
  const Icon = CATEGORY_INFO[category]?.icon
  const svg = Icon ? renderToStaticMarkup(createElement(Icon, { size: 16, strokeWidth: 2.25, 'aria-hidden': true })) : ''
  iconCache.set(category, svg)
  return svg
}

function pinIcon(loc: MapLocation, found: boolean, selected: boolean) {
  const tone = CATEGORY_INFO[loc.category]?.tone ?? 'primary'
  return L.divIcon({
    className: '',
    html: `<span class="map-pin" data-tone="${tone}" data-found="${found}" data-selected="${selected}">${iconSvg(loc.category)}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })
}

const pendingIcon = L.divIcon({
  className: '',
  html: '<span class="map-pin map-pin-pending"></span>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
})

export function GtaMap({
  locations,
  found,
  selectedId,
  onSelect,
  onMapClick,
  pending,
  focus,
}: {
  locations: MapLocation[]
  found?: Set<number>
  selectedId?: number | null
  onSelect?: (id: number | null) => void
  onMapClick?: (pos: { lat: number; lng: number }) => void
  pending?: { lat: number; lng: number } | null
  focus?: { key: number; points: { lat: number; lng: number }[] } | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const pendingRef = useRef<L.Marker | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const handlers = useRef({ onSelect, onMapClick })
  handlers.current = { onSelect, onMapClick }

  useEffect(() => {
    if (!containerRef.current) return
    const bounds: L.LatLngBoundsExpression = [
      [0, 0],
      [MAP_SIZE, MAP_SIZE],
    ]
    const map = L.map(containerRef.current, {
      crs: L.CRS.Simple,
      minZoom: -2,
      maxZoom: 3,
      zoomSnap: 0.25,
      attributionControl: false,
      zoomControl: false,
      maxBounds: [
        [-256, -256],
        [MAP_SIZE + 256, MAP_SIZE + 256],
      ],
    })
    const overlay = L.imageOverlay('/images/kaart/leonida.webp', bounds).addTo(map)
    overlay.once('load', () => setStatus('ready'))
    overlay.once('error', () => setStatus('error'))
    L.control.zoom({ position: 'topright', zoomInTitle: 'Inzoomen', zoomOutTitle: 'Uitzoomen' }).addTo(map)
    const size = map.getSize()
    const portrait = size.y > size.x
    map.setView([MAP_SIZE / 2, MAP_SIZE / 2], map.getBoundsZoom(bounds, false), { animate: false })
    map.on('click', (e: L.LeafletMouseEvent) => {
      handlers.current.onSelect?.(null)
      const lat = Math.round(e.latlng.lat)
      const lng = Math.round(e.latlng.lng)
      if (lat >= 0 && lat <= MAP_SIZE && lng >= 0 && lng <= MAP_SIZE) handlers.current.onMapClick?.({ lat, lng })
    })
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(containerRef.current)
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
    for (const loc of locations) {
      const marker = L.marker([loc.lat, loc.lng], {
        icon: pinIcon(loc, found?.has(loc.id) ?? false, loc.id === selectedId),
        title: loc.title,
        keyboard: true,
        riseOnHover: true,
        zIndexOffset: loc.id === selectedId ? 1000 : 0,
      })
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e)
        handlers.current.onSelect?.(loc.id)
      })
      marker.addTo(layer)
    }
  }, [locations, found, selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !focus || focus.points.length === 0) return
    if (focus.points.length === 1) {
      const p = focus.points[0]
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 0.5), { duration: 0.6 })
    } else {
      map.flyToBounds(
        L.latLngBounds(focus.points.map((p) => [p.lat, p.lng] as L.LatLngTuple)),
        { padding: [56, 56], maxZoom: 0.5, duration: 0.6 },
      )
    }
  }, [focus])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    pendingRef.current?.remove()
    pendingRef.current = pending ? L.marker([pending.lat, pending.lng], { icon: pendingIcon, interactive: false }).addTo(map) : null
  }, [pending])

  return (
    <div className="relative size-full">
      <div ref={containerRef} className="gta-map size-full" role="application" aria-label="Kaart van Leonida" />
      {status !== 'ready' && (
        <div
          className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center bg-background/70"
          role="status"
        >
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
