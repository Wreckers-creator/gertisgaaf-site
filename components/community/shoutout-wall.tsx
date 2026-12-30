'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { MessageSquareHeart } from 'lucide-react'
import { SHOUTOUT_NAME_MAX, SHOUTOUT_TEXT_MAX, type Shoutout } from '@/lib/shoutouts-shared'
import { fetcher, postJson } from './use-community'

const input =
  'min-h-12 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-primary'

export function ShoutoutWall() {
  const { data } = useSWR<{ shoutouts: Shoutout[] }>('/api/community/shoutouts', fetcher, {
    refreshInterval: 15000,
    refreshWhenHidden: false,
  })
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const shoutouts = data?.shoutouts ?? []

  return (
    <section aria-labelledby="shoutouts-title" className="flex flex-col gap-4 pb-16 lg:col-span-5 lg:col-start-8 lg:pt-6">
      <div className="flex flex-col gap-1">
        <h2 id="shoutouts-title" className="font-display text-4xl uppercase leading-none tracking-wide">
          Shoutouts
        </h2>
        <p className="text-pretty leading-relaxed text-muted-foreground">Berichtjes van jullie, voor iedereen.</p>
      </div>

      {data && shoutouts.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          Nog geen shoutouts. Stuur de eerste!
        </p>
      )}

      {shoutouts.length > 0 && (
        <ul className="flex flex-col gap-2">
          {shoutouts.map((s) => (
            <li key={s.id} className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
              <p className="text-pretty leading-relaxed">{s.text}</p>
              <p className="text-sm font-bold text-primary">{s.name}</p>
            </li>
          ))}
        </ul>
      )}

      {sent ? (
        <p role="status" className="rounded-2xl bg-card p-4 text-sm leading-relaxed text-teal">
          Bedankt! We lezen je shoutout eerst even, daarna komt hij hier te staan.
        </p>
      ) : open ? (
        <ShoutoutForm onSent={() => setSent(true)} />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-primary font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <MessageSquareHeart className="size-5" aria-hidden />
          Stuur een shoutout
        </button>
      )}
    </section>
  )
}

function ShoutoutForm({ onSent }: { onSent: () => void }) {
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [website, setWebsite] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await postJson('/api/community/shoutouts', { name, text, website })
      onSent()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Versturen mislukt')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor="so-text" className="text-sm font-bold">
            Jouw bericht
          </label>
          <span className="text-xs text-muted-foreground">
            {text.length}/{SHOUTOUT_TEXT_MAX}
          </span>
        </div>
        <textarea
          id="so-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={SHOUTOUT_TEXT_MAX}
          required
          rows={3}
          placeholder="bv. Groetjes aan de hele chat!"
          className={`${input} resize-none py-3`}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="so-name" className="text-sm font-bold">
          Je naam
        </label>
        <input
          id="so-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={SHOUTOUT_NAME_MAX}
          required
          autoComplete="nickname"
          className={input}
        />
      </div>
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="cta-glow flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
      >
        {busy ? 'Even geduld…' : 'Verstuur'}
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">We lezen alles eerst, daarna komt het online.</p>
    </form>
  )
}
