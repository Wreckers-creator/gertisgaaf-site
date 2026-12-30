'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Check, X } from 'lucide-react'
import type { AdminChaosItem } from '@/lib/chaos-shared'
import { fetcher, postJson } from './use-community'

type State = { items: AdminChaosItem[] }
type Action = 'approved' | 'rejected' | 'done' | 'skipped'

export function AdminChaos() {
  const { data, mutate } = useSWR<State>('/api/admin/chaos', fetcher, { refreshInterval: 4000, refreshWhenHidden: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const items = data?.items ?? []
  const pending = items.filter((i) => i.status === 'pending')
  const approved = items.filter((i) => i.status === 'approved')
  async function act(body: { action: Action; id: number } | { action: 'clear' }) {
    setBusy(true); setError(null)
    try { await mutate(await postJson('/api/admin/chaos', body), { revalidate: false }) } catch (e) { setError(e instanceof Error ? e.message : 'Mislukt') } finally { setBusy(false) }
  }
  function row(item: AdminChaosItem) {
    const isPending = item.status === 'pending'
    return (
      <li key={item.id} className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-pretty font-bold leading-snug">🎮 {item.label}</p>
          <p className="text-sm text-primary">{item.name} · in-game challenge · {isPending ? 'wacht op goedkeuring' : 'goedgekeurd'}</p>
        </div>
        <button type="button" disabled={busy} onClick={() => act({ action: isPending ? 'approved' : 'done', id: item.id })} aria-label={isPending ? `${item.label} goedkeuren` : `${item.label} gedaan`} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 font-bold text-primary-foreground disabled:opacity-60"><Check className="size-5" aria-hidden />{isPending ? 'Goedkeuren' : 'Gedaan'}</button>
        <button type="button" disabled={busy} onClick={() => act({ action: isPending ? 'rejected' : 'skipped', id: item.id })} aria-label={isPending ? `${item.label} afwijzen` : `${item.label} overslaan`} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg border border-border px-3 font-bold text-muted-foreground disabled:opacity-60"><X className="size-5" aria-hidden />{isPending ? 'Afwijzen' : 'Overslaan'}</button>
      </li>
    )
  }
  return (
    <section aria-labelledby="chaos-admin-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="chaos-admin-title" className="font-display text-3xl uppercase leading-none tracking-wide">Chaos challenges in de game 🎮</h2>
        <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">{items.length} totaal</span>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">Luuk ziet hier alle zelf getypte in-game challenges, zonder limiet op het totaal of aantal mensen. Keur eerst goed; pas daarna zien kijkers de challenge in de wachtrij. Max 2 per stream per persoon.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {data && items.length === 0 && <p className="text-sm text-muted-foreground">Nog geen in-game challenges.</p>}
      {pending.length > 0 && (<><h3 className="font-bold">Te keuren door Luuk ({pending.length})</h3><ul className="flex flex-col gap-2">{pending.map(row)}</ul></>)}
      {approved.length > 0 && (<><h3 className="font-bold">Goedgekeurd, in de wachtrij ({approved.length})</h3><ul className="flex flex-col gap-2">{approved.map(row)}</ul></>)}
      {items.length > 1 && <button type="button" disabled={busy} onClick={() => act({ action: 'clear' })} className="min-h-11 self-start text-sm font-bold text-muted-foreground hover:text-destructive disabled:opacity-60">Alles leegmaken</button>}
    </section>
  )
}
