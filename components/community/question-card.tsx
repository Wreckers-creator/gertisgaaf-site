'use client'

import { useState } from 'react'
import { Check, MessageCircleQuestion, Star } from 'lucide-react'
import { postJson } from './use-community'
import { usePush } from './use-push'

export function QuestionCard() {
  const { data, mutate } = usePush()
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const q = data?.question
  if (!q) return null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await mutate(await postJson('/api/community/push', { questionId: q!.id, name, text, website: '' }), {
        revalidate: false,
      })
      setText('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mislukt')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="community-question" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal">
        <MessageCircleQuestion className="size-4" aria-hidden />
        Vraag aan jullie
      </div>
      <h2 id="community-question" className="text-balance text-xl font-bold leading-snug">
        {q.question}
      </h2>

      {q.featured && (
        <figure className="flex flex-col gap-1 rounded-xl bg-muted p-3">
          <figcaption className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-accent">
            <Star className="size-3.5" aria-hidden />
            Uitgelicht antwoord
          </figcaption>
          <blockquote className="text-pretty leading-relaxed">{q.featured.text}</blockquote>
          <p className="text-sm text-muted-foreground">{q.featured.name}</p>
        </figure>
      )}

      {q.answered ? (
        <p className="flex items-center gap-2 rounded-xl border border-teal/40 p-3 text-sm font-bold text-teal">
          <Check className="size-4 shrink-0" aria-hidden />
          Bedankt! We lezen je antwoord live.
        </p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="q-answer" className="text-sm font-bold">
              Jouw antwoord
            </label>
            <textarea
              id="q-answer"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={200}
              required
              rows={3}
              className="rounded-lg border border-input bg-background p-3 text-base leading-relaxed outline-none focus-visible:border-primary"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="q-name" className="text-sm font-bold">
              Je naam
            </label>
            <input
              id="q-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={30}
              required
              autoComplete="nickname"
              className="min-h-12 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-primary"
            />
          </div>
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
            Stuur antwoord
          </button>
          <p className="text-xs text-muted-foreground">Alleen wij zien je antwoord. Misschien lichten we het uit.</p>
        </form>
      )}
    </section>
  )
}
