'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Lock, Trophy } from 'lucide-react'
import type { CommunityState } from '@/lib/community'
import { cn } from '@/lib/utils'
import { BingoBoard } from './bingo-board'
import { PollCard } from './poll-card'
import { SubmitForm } from './submit-form'
import { useCommunity } from './use-community'

export function Panel({
  id,
  title,
  intro,
  hideTitle,
  children,
  className,
}: {
  id: string
  title: string
  intro?: string
  hideTitle?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn('flex flex-col gap-5', className)}>
      <div className={cn('flex flex-col gap-1', hideTitle && 'sr-only')}>
        <h2 id={`${id}-title`} className="font-display text-3xl uppercase leading-none tracking-wide">
          {title}
        </h2>
        {intro && <p className="text-pretty leading-relaxed text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </section>
  )
}

function EmptyState({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border px-4 py-8 text-center">
      <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{text}</p>
      <Link
        href={href}
        className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 font-bold text-primary-foreground active:scale-[0.98]"
      >
        {cta}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  )
}

const BINGO_STEPS = [
  'Jullie sturen challenges in. Wij kiezen de beste voor de kaart.',
  'Tijdens de stream vinken we live de vakken af die we halen.',
  'Rij vol? BINGO! Dan onthullen we een extra opdracht die we moeten doen.',
]

function BingoSteps() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <h3 className="font-display text-xl uppercase leading-none tracking-wide">Zo werkt het</h3>
      <ol className="flex flex-col gap-3">
        {BINGO_STEPS.map((step, i) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
              {i + 1}
            </span>
            <span className="text-pretty text-sm leading-relaxed">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function RewardBanner({ card }: { card: NonNullable<CommunityState['card']> }) {
  if (card.bingoAt && card.rewardText) {
    return (
      <div role="status" className="bingo-win flex flex-col gap-1 rounded-xl border-2 border-accent bg-accent/15 p-4 text-center">
        <p className="font-display text-4xl uppercase text-accent">Bingo!</p>
        <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">De bingo-opdracht</p>
        <p className="text-balance text-lg font-bold leading-snug">{card.rewardText}</p>
        {card.rewardBy && <p className="text-sm text-muted-foreground">Bedacht door {card.rewardBy}</p>}
      </div>
    )
  }
  if (card.bingoAt) {
    return (
      <p role="status" className="bingo-win rounded-xl border-2 border-accent bg-accent/15 p-4 text-center font-display text-4xl uppercase text-accent">
        Bingo!
      </p>
    )
  }
  return (
    <div className="flex items-center gap-3 rounded-xl border border-dashed border-accent/60 bg-background p-3">
      <Lock className="size-5 shrink-0 text-accent" aria-hidden />
      <p className="text-sm leading-snug">
        {card.rewardText ? (
          <>
            <span className="font-bold">De bingo-opdracht ligt klaar.</span> Hij wordt onthuld zodra we een rij vol hebben.
          </>
        ) : (
          <>
            <span className="font-bold">Nog geen bingo-opdracht.</span> Stuur er een in, de beste doen we bij BINGO.
          </>
        )}
      </p>
    </div>
  )
}

export function BingoPanel({ initial }: { initial?: CommunityState }) {
  const { data, error } = useCommunity(initial)
  const [selected, setSelected] = useState<number | null>(null)
  const card = data?.card ?? null
  const filled = card ? card.cells.filter((c) => c?.done).length : 0
  const selectedCell = card && selected !== null ? card.cells[selected] : null

  return (
    <Panel id="bingo" title={card?.title ?? 'Bingokaart'} hideTitle={!card}>
      {error && !data && <p role="alert" className="text-sm text-destructive">Kon de bingokaart niet laden. Probeer het zo opnieuw.</p>}
      {card ? (
        <>
          <div className="flex items-center justify-between gap-2 text-sm">
            <p className="flex items-center gap-2 font-bold">
              <span aria-hidden className="rec-dot size-2 rounded-full bg-destructive" />
              Live bijgewerkt
            </p>
            <p className="text-muted-foreground">
              <span className="font-bold text-foreground tabular-nums">{filled}</span>/25 gehaald
            </p>
          </div>
          <BingoBoard cells={card.cells} lines={card.lines} selected={selected} onSelect={(p) => setSelected(p === selected ? null : p)} />
          <div aria-live="polite" className="min-h-12">
            {selectedCell ? (
              <div className="rounded-lg border border-teal/40 bg-background p-3">
                <p className="text-pretty font-semibold leading-snug">{selectedCell.text}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {selectedCell.byName ? `Bedacht door ${selectedCell.byName} · ` : ''}
                  {selectedCell.done ? 'Gehaald' : 'Nog te doen'}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Tik op een vak om de hele challenge te lezen.</p>
            )}
          </div>
          <RewardBanner card={card} />
        </>
      ) : (
        <EmptyState
          text="Er is nog geen bingokaart. De volgende maken we van jullie beste ideeën."
          href="/meedoen"
          cta="Stuur een challenge in"
        />
      )}
      <BingoSteps />
    </Panel>
  )
}

export function PollPanel() {
  return (
    <Panel id="poll" title="Live poll" hideTitle>
      <PollCard />
    </Panel>
  )
}

export function SubmitPanel({ initial }: { initial?: CommunityState }) {
  const { mutate } = useCommunity(initial)
  return (
    <Panel
      id="insturen"
      title="Stuur je idee in"
      intro="Een challenge voor de bingokaart, of een opdracht die we moeten doen bij BINGO. Alleen wij zien wat je instuurt."
    >
      <SubmitForm onSubmitted={() => mutate()} />
    </Panel>
  )
}

export function TopPanel({ initial }: { initial?: CommunityState }) {
  const { data } = useCommunity(initial)
  const scores = new Map<string, number>()
  for (const c of data?.done ?? []) {
    scores.set(c.viewerName, (scores.get(c.viewerName) ?? 0) + 5)
  }
  const top = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)

  return (
    <Panel id="top" title="Top bedenkers" intro="5 punten voor elke challenge van jou die we live halen.">
      {top.length ? (
        <ol className="flex flex-col gap-2">
          {top.map(([name, score], i) => (
            <li
              key={name}
              className={cn('flex min-h-12 items-center gap-3 rounded-lg border bg-background px-3', i === 0 ? 'border-accent' : 'border-border')}
            >
              <span className={cn('w-6 font-display text-2xl tabular-nums', i === 0 ? 'text-accent' : 'text-muted-foreground')}>{i + 1}</span>
              {i === 0 && <Trophy className="size-4 text-accent" aria-label="Nummer 1" />}
              <span className="min-w-0 flex-1 truncate font-bold">{name}</span>
              <span className="font-display text-xl tabular-nums text-primary">
                {score}
                <span className="sr-only"> punten</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState text="Nog niemand op het bord. Jij kan de eerste zijn." href="/meedoen" cta="Stuur een challenge in" />
      )}
    </Panel>
  )
}

export function HallPanel({ initial }: { initial?: CommunityState }) {
  const { data } = useCommunity(initial)
  return (
    <Panel id="eregalerij" title="Eregalerij" hideTitle>
      {data?.done.length ? (
        <ul className="flex flex-col gap-2">
          {data.done.map((c) => (
            <li key={c.id} className="flex items-start gap-3 rounded-lg border border-border bg-background p-3">
              <Trophy className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
              <div className="min-w-0">
                <p className="text-pretty text-sm font-semibold leading-snug">{c.text}</p>
                <p className="text-xs text-muted-foreground">Bedacht door {c.viewerName}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState text="Nog niks gehaald. Elke challenge die we live halen komt hier te staan." href="/volgen" cta="Kijk live mee" />
      )}
    </Panel>
  )
}
