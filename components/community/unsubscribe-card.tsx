'use client'

import { useState } from 'react'
import Link from 'next/link'
import { BellOff } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'

export function UnsubscribeCard({ token }: { token: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'missing' | 'error'>('idle')

  async function stop() {
    setState('busy')
    try {
      const res = await fetch('/api/community/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'unsubscribe', token }),
      })
      const json = (await res.json()) as { ok?: boolean }
      setState(!res.ok ? 'error' : json.ok ? 'done' : 'missing')
    } catch {
      setState('error')
    }
  }

  return (
    <section className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-xl bg-secondary text-foreground">
        <BellOff className="size-6" aria-hidden />
      </span>
      <h1 className="font-display text-3xl uppercase text-card-foreground">Meldingen uitzetten</h1>
      <p aria-live="polite" className="text-pretty leading-relaxed text-muted-foreground">
        {state === 'done'
          ? 'Klaar. Je krijgt geen live-meldingen meer.'
          : state === 'missing'
            ? 'Deze melding staat al uit.'
            : state === 'error'
              ? 'Dat lukte niet. Probeer het later nog eens.'
              : 'Wil je geen bericht meer krijgen als GertisGaaf live gaat?'}
      </p>
      {state === 'done' || state === 'missing' ? (
        <Link href="/" className={buttonVariants({ size: 'lg', variant: 'outline', className: 'min-h-12 w-full' })}>
          Terug naar de site
        </Link>
      ) : (
        <Button size="lg" className="min-h-12 w-full" onClick={stop} disabled={state === 'busy'}>
          {state === 'busy' ? 'Bezig...' : 'Ja, zet meldingen uit'}
        </Button>
      )}
    </section>
  )
}
