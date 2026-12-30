'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Check, Clock, Gamepad2, Zap } from 'lucide-react'
import { CHAOS_CHALLENGE_MAX, CHAOS_MAX_PER_STREAM, CHAOS_NAME_MAX, type ChaosState } from '@/lib/chaos-shared'
import { fetcher, postJson } from './use-community'

export function ChaosButton() {
  const { data, mutate } = useSWR<ChaosState>('/api/community/chaos', fetcher, { refreshInterval: 10000, refreshWhenHidden: false })
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(0)
  if (!data?.live) return null
  return (
    <section aria-labelledby="chaos-title" className="flex flex-col gap-4 rounded-2xl border border-primary bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Zap className="size-6" aria-hidden /></span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="chaos-title" className="font-display text-2xl uppercase leading-none tracking-wide">Stuur een in-game challenge! 🎮</h2>
          <p className="text-pretty text-sm leading-snug text-muted-foreground">Stuur een challenge die wij op stream moeten uitvoeren! Alleen in de game, geen echte opdrachten. Luuk keurt elke challenge eerst goed. Max {CHAOS_MAX_PER_STREAM} per stream per persoon; er is geen limiet op het totaal of het aantal mensen.</p>
        </div>
      </div>
      {data.queue.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-bold">Goedgekeurde in-game challenges ({data.queue.length})</p>
          <ul aria-label="Wachtrij" className="flex flex-col gap-1.5">
            {data.queue.map((item) => (
              <li key={item.id} className="flex items-center gap-2 text-sm">
                {item.status === 'done' ? <Check className="size-4 shrink-0 text-teal" aria-label="Gedaan" /> : <Clock className="size-4 shrink-0 text-muted-foreground" aria-label="In de rij" />}
                <span className={item.status === 'done' ? 'text-muted-foreground line-through' : ''}>🎮 {item.label}{item.name ? ` — ${item.name}` : ''}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {sent > 0 && !open ? (
        <div className="flex flex-col gap-2">
          <p role="status" className="rounded-xl bg-background p-3 text-sm leading-relaxed text-teal">Verstuurd! Luuk keurt je in-game challenge eerst goed. Je hebt er deze stream {sent} van max {CHAOS_MAX_PER_STREAM} gestuurd.</p>
          {sent < CHAOS_MAX_PER_STREAM && <button type="button" onClick={() => setOpen(true)} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground"><Gamepad2 className="size-5" aria-hidden /> Nog een in-game challenge typen</button>}
        </div>
      ) : open ? (
        <ChaosForm onSent={(queue) => { setSent((n) => n + 1); setOpen(false); mutate({ live: true, queue }, { revalidate: false }) }} />
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground"><Gamepad2 className="size-5" aria-hidden /> Stuur nu jouw in-game challenge!</button>
      )}
    </section>
  )
}

function ChaosForm({ onSent }: { onSent: (queue: ChaosState['queue']) => void }) {
  const [challenge, setChallenge] = useState('')
  const [name, setName] = useState('')
  const [website, setWebsite] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (challenge.trim().length < 3) return setError('Typ een in-game challenge')
    setBusy(true); setError(null)
    try {
      const res = (await postJson('/api/community/chaos', { challenge, name, website })) as { queue: ChaosState['queue'] }
      onSent(res.queue)
    } catch (err) { setError(err instanceof Error ? err.message : 'Versturen mislukt') } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-bold">Jouw in-game challenge 🎮
        <textarea value={challenge} onChange={(e) => setChallenge(e.target.value)} required minLength={3} maxLength={CHAOS_CHALLENGE_MAX} rows={3} placeholder="Bijv. Rij in de game 2 minuten alleen achteruit" className="min-h-12 rounded-xl bg-background p-3 font-normal" />
        <span className="text-xs font-normal text-muted-foreground">Alleen een challenge in de game. {challenge.length}/{CHAOS_CHALLENGE_MAX} tekens. Max {CHAOS_MAX_PER_STREAM} per stream per persoon.</span>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">Je naam
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={CHAOS_NAME_MAX} autoComplete="nickname" className="min-h-12 rounded-xl bg-background p-3 font-normal" />
      </label>
      <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={busy} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60">{busy ? 'Versturen…' : 'Stuur in-game challenge naar Luuk'}</button>
    </form>
  )
}
