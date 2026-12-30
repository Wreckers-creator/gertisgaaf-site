'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, Send, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { postJson } from './use-community'

const KINDS = [
  { value: 'challenge', label: 'Challenge', hint: 'Komt op de bingokaart' },
  { value: 'opdracht', label: 'Bingo-opdracht', hint: 'Moeten we doen bij BINGO' },
] as const

const EXAMPLES = {
  challenge: 'bv. Minecraft: overleef een nacht zonder blokken',
  opdracht: 'bv. 10 minuten spelen met omgedraaide besturing',
}

export function SubmitForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [kind, setKind] = useState<'challenge' | 'opdracht'>('challenge')
  const [text, setText] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const saved = localStorage.getItem('gg_name')
    if (saved && nameRef.current && !nameRef.current.value) nameRef.current.value = saved
  }, [])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const name = String(form.get('name') ?? '')
    setStatus('sending')
    setError(null)
    try {
      await postJson('/api/community/submit', { name, text, kind, website: String(form.get('website') ?? '') })
      localStorage.setItem('gg_name', name)
      setText('')
      setStatus('sent')
      onSubmitted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Er ging iets mis')
      setStatus('idle')
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">Wat stuur je in?</legend>
        <div className="grid grid-cols-2 gap-2">
          {KINDS.map((k) => (
            <label
              key={k.value}
              className={cn(
                'flex min-h-14 cursor-pointer flex-col justify-center rounded-lg border-2 px-3 py-2 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                kind === k.value ? 'border-primary bg-primary/15' : 'border-border bg-background',
              )}
            >
              <input
                type="radio"
                name="kind"
                value={k.value}
                checked={kind === k.value}
                onChange={() => setKind(k.value)}
                className="sr-only"
              />
              <span className="text-sm font-bold">{k.label}</span>
              <span className="text-xs text-muted-foreground">{k.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="cm-name" className="text-sm font-bold">
          Je naam in de chat
        </label>
        <Input
          id="cm-name"
          name="name"
          required
          minLength={2}
          maxLength={30}
          autoComplete="nickname"
          ref={nameRef}
          placeholder="bv. TommyVercetti_NL"
          aria-describedby="cm-name-note"
          className="h-12 text-base"
        />
        <p id="cm-name-note" className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          Alleen deze naam of tag is zichtbaar voor anderen. Verder ziet niemand iets van je.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor="cm-text" className="text-sm font-bold">
            {kind === 'challenge' ? 'Je challenge' : 'Je bingo-opdracht'}
          </label>
          <span className={cn('text-xs', text.length > 110 ? 'text-destructive' : 'text-muted-foreground')}>
            {text.length}/120
          </span>
        </div>
        <Textarea
          id="cm-text"
          required
          minLength={6}
          maxLength={120}
          rows={3}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (status === 'sent') setStatus('idle')
          }}
          placeholder={EXAMPLES[kind]}
          className="text-base"
        />
      </div>

      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-foreground">
          {error}
        </p>
      )}
      {status === 'sent' && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-teal/40 bg-teal/10 px-3 py-2 text-sm font-semibold">
          <Check className="size-4 text-teal" aria-hidden />
          Ingestuurd! Alleen wij zien je idee. Kiezen we hem, dan zie je hem live terug.
        </p>
      )}

      <Button type="submit" disabled={status === 'sending'} className="h-12 text-base font-bold">
        {status === 'sending' ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
        {status === 'sending' ? 'Versturen...' : 'Stuur in'}
      </Button>
    </form>
  )
}
