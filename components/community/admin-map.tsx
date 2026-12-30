'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import useSWR from 'swr'
import { Trash2 } from 'lucide-react'
import { CATEGORY_INFO, MAP_GROUPS, type MapLocation } from '@/lib/map-shared'
import { cn } from '@/lib/utils'
import { TONE_CLASS } from './map-explorer'

const GtaMap = dynamic(() => import('./gta-map').then((m) => m.GtaMap), {
  ssr: false,
  loading: () => <div className="gta-map size-full animate-pulse" />,
})

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export function AdminMap() {
  const { data, mutate } = useSWR<MapLocation[]>('/api/community/map', fetcher)
  const locations = Array.isArray(data) ? data : []
  const [pending, setPending] = useState<{ lat: number; lng: number } | null>(null)
  const [category, setCategory] = useState(MAP_GROUPS[0].categories[0].id)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function send(body: object) {
    setBusy(true)
    setError('')
    const res = await fetch('/api/admin/map', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json().catch(() => null)
    setBusy(false)
    if (!res.ok) {
      setError(json?.error ?? 'Er ging iets mis')
      return false
    }
    await mutate(json, { revalidate: false })
    return true
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!pending) return setError('Tik eerst op de kaart')
    if (await send({ action: 'add', category, title, description, ...pending })) {
      setTitle('')
      setDescription('')
      setPending(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="isolate h-80 overflow-hidden rounded-2xl border border-border lg:h-[28rem]">
        <GtaMap locations={locations} onMapClick={setPending} pending={pending} />
      </div>

      <form onSubmit={save} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          {pending ? 'Plek gekozen. Vul de gegevens in.' : 'Tik op de kaart om een plek te kiezen.'}
        </p>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Soort
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-11 rounded-xl border border-border bg-background px-3 text-base font-normal"
          >
            {MAP_GROUPS.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {g.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Naam
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
            required
            className="h-11 rounded-xl border border-border bg-background px-3 text-base font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Wat is hier?
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={280}
            rows={3}
            className="rounded-xl border border-border bg-background px-3 py-2 text-base font-normal"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50"
        >
          Plek toevoegen
        </button>
      </form>

      <section aria-labelledby="map-list-title" className="flex flex-col gap-2">
        <h2 id="map-list-title" className="font-display text-2xl uppercase tracking-wide">
          Alle plekken ({locations.length})
        </h2>
        <ul className="flex flex-col gap-2">
          {locations.map((loc) => {
            const info = CATEGORY_INFO[loc.category]
            return (
              <li key={loc.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                {info && (
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', TONE_CLASS[info.tone])}>
                    <info.icon className="size-4" aria-hidden />
                  </span>
                )}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{loc.title}</span>
                  <span className="text-xs text-muted-foreground">{info?.label}</span>
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => confirm(`${loc.title} verwijderen?`) && send({ action: 'delete', id: loc.id })}
                  className="flex size-11 items-center justify-center rounded-xl text-muted-foreground hover:text-destructive"
                  aria-label={`${loc.title} verwijderen`}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
