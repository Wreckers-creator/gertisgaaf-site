'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Check } from 'lucide-react'
import type { Poll } from '@/lib/polls'
import { cn } from '@/lib/utils'
import { fetcher, postJson } from './use-community'

export function usePoll() {
  return useSWR<{ poll: Poll | null }>('/api/community/poll', fetcher, {
    refreshInterval: 1500,
    dedupingInterval: 1000,
    refreshWhenHidden: false,
    keepPreviousData: true,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    errorRetryInterval: 3000,
  })
}

export function PollResults({ poll, highlight }: { poll: Poll; highlight?: number | null }) {
  const max = Math.max(...poll.options.map((o) => o.votes), 0)
  return (
    <ul className="flex flex-col gap-2">
      {poll.options.map((o) => {
        const pct = poll.total ? Math.round((o.votes / poll.total) * 100) : 0
        const leading = max > 0 && o.votes === max
        return (
          <li key={o.id} className={cn('relative overflow-hidden rounded-lg border bg-background', leading ? 'border-accent' : 'border-border')}>
            <div
              aria-hidden
              className={cn('poll-bar absolute inset-y-0 left-0', leading ? 'bg-accent/25' : 'bg-primary/15')}
              style={{ width: `${pct}%` }}
            />
            <div className="relative flex min-h-12 items-center gap-2 px-3">
              {highlight === o.id && <Check className="size-4 shrink-0 text-teal" aria-label="Jouw stem" />}
              <span className="min-w-0 flex-1 text-pretty font-bold leading-snug">{o.label}</span>
              <span className={cn('font-display text-2xl tabular-nums', leading ? 'text-accent' : 'text-foreground')}>{pct}%</span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function PollCard() {
  const { data, error, mutate } = usePoll()
  const [pending, setPending] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const poll = data?.poll ?? null

  async function vote(optionId: number) {
    setPending(optionId)
    setMessage(null)
    try {
      const res = (await postJson('/api/community/poll', { optionId })) as { poll: Poll }
      await mutate(res, { revalidate: false })
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Stemmen mislukt')
      mutate()
    } finally {
      setPending(null)
    }
  }

  if (error && !data) {
    return (
      <p role="status" className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        Verbinding maken met de poll...
      </p>
    )
  }
  if (!data) return <div aria-hidden className="h-40 animate-pulse rounded-xl bg-background" />
  if (!poll) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        Er staat nu geen poll open. Tijdens de stream gooien we hier vragen neer, dus hou deze pagina open.
      </p>
    )
  }

  const showResults = poll.status === 'closed' || poll.myVote !== null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-widest">
        {poll.status === 'open' ? (
          <span className="flex items-center gap-2 text-teal">
            <span aria-hidden className="rec-dot size-2 rounded-full bg-destructive" />
            Nu live
          </span>
        ) : (
          <span className="text-muted-foreground">Gesloten</span>
        )}
        <span className="tabular-nums text-muted-foreground">
          {poll.total} {poll.total === 1 ? 'stem' : 'stemmen'}
        </span>
      </div>
      <p className="text-balance font-display text-3xl uppercase leading-none tracking-wide">{poll.question}</p>

      <div>
        {showResults ? (
          <PollResults poll={poll} highlight={poll.myVote} />
        ) : (
          <ul className="flex flex-col gap-2">
            {poll.options.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  disabled={pending !== null}
                  onClick={() => vote(o.id)}
                  className="flex min-h-13 w-full items-center gap-3 rounded-lg border-2 border-border bg-background px-4 text-left font-bold transition-colors hover:border-primary active:scale-[0.99] disabled:opacity-60"
                >
                  <span aria-hidden className={cn('size-4 shrink-0 rounded-full border-2', pending === o.id ? 'border-primary bg-primary' : 'border-muted-foreground')} />
                  <span className="text-pretty leading-snug">{o.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      {poll.myVote !== null && poll.status === 'open' && (
        <p role="status" className="text-sm text-muted-foreground">
          Gestemd! De uitslag loopt live mee.
        </p>
      )}
      {error && <p className="text-xs text-muted-foreground">Verbinding hapert even, de stand wordt hersteld...</p>}
    </div>
  )
}
