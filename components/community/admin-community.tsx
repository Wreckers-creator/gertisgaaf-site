'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Check, CheckCheck, CircleCheck, Copy, LayoutGrid, Loader2, Pencil, Plus, Sparkles, Trash2, Trophy, Undo2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Card, Challenge } from '@/lib/community'
import { cn } from '@/lib/utils'
import { BingoBoard } from './bingo-board'
import { fetcher, postJson } from './use-community'

type AdminState = { card: Card | null; challenges: Challenge[] }

const selectClass =
  'h-12 w-full rounded-lg border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl uppercase leading-none tracking-wide">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

const actionClass =
  'flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-bold disabled:opacity-50'

function ChallengeRow({
  c,
  busy,
  hasCard,
  onAction,
}: {
  c: Challenge
  busy: boolean
  hasCard: boolean
  onAction: (body: Record<string, unknown>) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(c.text)

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3">
      {editing ? (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            await onAction({ action: 'edit', id: c.id, text })
            setEditing(false)
          }}
        >
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} className="h-11 text-base" aria-label="Tekst aanpassen" />
          <Button type="submit" size="icon-lg" className="size-11" aria-label="Opslaan">
            <Check aria-hidden />
          </Button>
        </form>
      ) : (
        <p className="text-pretty text-sm font-semibold leading-snug">{c.text}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto basis-full text-xs text-muted-foreground sm:basis-auto">
          {c.viewerName} · {c.kind === 'challenge' ? 'challenge' : 'bingo-opdracht'}
          {c.status !== 'pending' && ` · ${c.votes} stemmen`}
          {c.onCard && ' · op kaart'}
          {c.status === 'done' && ' · gehaald'}
        </span>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label="Tekst aanpassen"
            className="grid size-11 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-4" aria-hidden />
          </button>
        )}
        {c.kind === 'challenge' && hasCard && !c.onCard && (c.status === 'pending' || c.status === 'approved') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction({ action: 'approvePlace', id: c.id })}
            className={cn(actionClass, 'bg-primary text-primary-foreground')}
          >
            <LayoutGrid className="size-4" aria-hidden />
            Op kaart
          </button>
        )}
        {c.kind === 'opdracht' && hasCard && (c.status === 'pending' || c.status === 'approved') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction({ action: 'approveReward', id: c.id })}
            className={cn(actionClass, 'bg-accent text-accent-foreground')}
          >
            <Trophy className="size-4" aria-hidden />
            Bingo-opdracht
          </button>
        )}
        {c.status === 'pending' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction({ action: 'moderate', id: c.id, status: 'approved' })}
            className={cn(actionClass, 'border border-primary/60 text-primary')}
          >
            <Check className="size-4" aria-hidden />
            Goedkeuren
          </button>
        )}
        {c.status === 'approved' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction({ action: 'markDone', id: c.id, done: true })}
            className={cn(actionClass, 'border border-border text-foreground')}
          >
            <CircleCheck className="size-4" aria-hidden />
            Gehaald
          </button>
        )}
        {(c.status === 'done' || c.status === 'rejected') && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onAction(
                c.status === 'done'
                  ? { action: 'markDone', id: c.id, done: false }
                  : { action: 'moderate', id: c.id, status: 'approved' },
              )
            }
            className={cn(actionClass, 'border border-border text-foreground')}
          >
            <Undo2 className="size-4" aria-hidden />
            Terugzetten
          </button>
        )}
        {(c.status === 'pending' || c.status === 'approved') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction({ action: 'moderate', id: c.id, status: 'rejected' })}
            aria-label={c.status === 'pending' ? 'Afwijzen' : 'Verwijderen'}
            className="grid size-11 place-items-center rounded-lg border border-destructive/50 text-destructive disabled:opacity-50"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </li>
  )
}

export function AdminCommunity() {
  const { data, error, isLoading, mutate } = useSWR<AdminState>('/api/admin/community', fetcher, { refreshInterval: 8000 })
  const [selected, setSelected] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [customText, setCustomText] = useState('')
  const [copied, setCopied] = useState(false)

  async function act(body: Record<string, unknown>) {
    setBusy(true)
    setMessage(null)
    try {
      const next = await postJson('/api/admin/community', body)
      await mutate(next, { revalidate: false })
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Mislukt')
    } finally {
      setBusy(false)
    }
  }

  if (isLoading) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Laden...
      </p>
    )
  }
  if (error || !data) return <p role="alert">Kon de community niet laden.</p>

  const { card, challenges } = data
  const pending = challenges.filter((c) => c.status === 'pending')
  const approvedChallenges = challenges.filter((c) => c.status === 'approved' && c.kind === 'challenge')
  const opdrachten = challenges.filter((c) => c.status === 'approved' && c.kind === 'opdracht')
  const done = challenges.filter((c) => c.status === 'done')
  const rejected = challenges.filter((c) => c.status === 'rejected')
  const available = approvedChallenges.filter((c) => !c.onCard)
  const row = (c: Challenge) => <ChallengeRow key={c.id} c={c} busy={busy} hasCard={Boolean(card)} onAction={act} />
  const cell = card && selected !== null ? card.cells[selected] : null

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
      <div className="flex flex-col gap-6">
        <Section
          title={card?.title ?? 'Bingokaart'}
          aside={busy ? <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Bezig" /> : null}
        >
          {message && (
            <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm">
              {message}
            </p>
          )}
          {card ? (
            <>
              {card.bingoAt && (
                <p role="status" className="bingo-win rounded-lg border-2 border-accent bg-accent/15 p-3 text-center font-display text-3xl uppercase text-accent">
                  Bingo! {card.rewardText ? 'Tijd voor de opdracht' : ''}
                </p>
              )}
              <BingoBoard cells={card.cells} lines={card.lines} selected={selected} onSelect={(p) => setSelected(p === selected ? null : p)} />

              <div aria-live="polite" className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3">
                {selected === null ? (
                  <p className="text-sm text-muted-foreground">Tik op een vak om het af te vinken, te vullen of leeg te maken.</p>
                ) : cell ? (
                  <>
                    <p className="text-pretty font-semibold leading-snug">{cell.text}</p>
                    {cell.byName && <p className="-mt-2 text-xs text-muted-foreground">door {cell.byName}</p>}
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => act({ action: 'toggle', position: selected })}
                        className={cn('h-12 flex-1 text-base font-bold', cell.done && 'bg-secondary text-secondary-foreground')}
                      >
                        <Check aria-hidden />
                        {cell.done ? 'Toch niet gehaald' : 'Gehaald!'}
                      </Button>
                      {selected !== 12 && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => act({ action: 'clearCell', position: selected })}
                          aria-label="Vak leegmaken"
                          className="grid size-12 place-items-center rounded-lg border border-destructive/50 text-destructive"
                        >
                          <Trash2 className="size-5" aria-hidden />
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <label htmlFor="place-challenge" className="text-sm font-bold">
                      Zet een challenge van kijkers op dit vak
                    </label>
                    <select
                      id="place-challenge"
                      className={selectClass}
                      defaultValue=""
                      disabled={busy || !available.length}
                      onChange={(e) => {
                        if (e.target.value) act({ action: 'place', position: selected, challengeId: Number(e.target.value) })
                      }}
                    >
                      <option value="">{available.length ? 'Kies een challenge...' : 'Geen goedgekeurde challenges over'}</option>
                      {available.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.text} ({c.votes})
                        </option>
                      ))}
                    </select>
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault()
                        if (customText.trim().length < 2) return
                        act({ action: 'place', position: selected, text: customText.trim() })
                        setCustomText('')
                      }}
                    >
                      <Input
                        value={customText}
                        onChange={(e) => setCustomText(e.target.value)}
                        maxLength={120}
                        placeholder="Of typ je eigen challenge"
                        aria-label="Eigen challenge"
                        className="h-12 text-base"
                      />
                      <Button type="submit" disabled={busy} className="size-12" aria-label="Plaatsen">
                        <Plus aria-hidden />
                      </Button>
                    </form>
                  </>
                )}
              </div>

              <Button type="button" variant="outline" disabled={busy || !available.length} onClick={() => act({ action: 'autofill' })} className="h-12 text-base">
                <Sparkles aria-hidden />
                Lege vakken vullen met top-challenges
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Er is nog geen bingokaart. Maak er hieronder een.</p>
          )}
        </Section>

        <Section title="Bingo-opdracht">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Dit moet je doen bij BINGO. Kijkers zien hem pas als je een rij vol hebt.
          </p>
          {card?.rewardText && (
            <p className="rounded-lg border border-accent/50 bg-background p-3 text-sm font-semibold">
              Nu: {card.rewardText}
              {card.rewardBy ? ` (door ${card.rewardBy})` : ''}
            </p>
          )}
          <label htmlFor="reward" className="sr-only">
            Kies een bingo-opdracht
          </label>
          <select
            id="reward"
            className={selectClass}
            defaultValue=""
            disabled={busy || !card || !opdrachten.length}
            onChange={(e) => {
              if (e.target.value) act({ action: 'setReward', challengeId: Number(e.target.value) })
              e.target.value = ''
            }}
          >
            <option value="">{opdrachten.length ? 'Kies een opdracht van kijkers...' : 'Nog geen goedgekeurde opdrachten'}</option>
            {opdrachten.map((c) => (
              <option key={c.id} value={c.id}>
                {c.text} ({c.votes})
              </option>
            ))}
          </select>
        </Section>

        <Section title="Nieuwe kaart">
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault()
              const title = String(new FormData(e.currentTarget).get('title') ?? '').trim()
              if (title.length < 2) return
              if (card && !confirm('De huidige kaart wordt gearchiveerd. Doorgaan?')) return
              act({ action: 'newCard', title })
              setSelected(null)
              e.currentTarget.reset()
            }}
          >
            <label htmlFor="card-title" className="sr-only">
              Naam van de kaart
            </label>
            <Input id="card-title" name="title" required maxLength={60} placeholder="bv. Stream-bingo #1" className="h-12 text-base" />
            <Button type="submit" disabled={busy} className="h-12 text-base font-bold">
              <Plus aria-hidden />
              Maak kaart
            </Button>
          </form>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(`${window.location.origin}/overlay`)
              setCopied(true)
              setTimeout(() => setCopied(false), 2000)
            }}
            className="flex min-h-11 items-center gap-2 text-sm font-bold text-teal"
          >
            <Copy className="size-4" aria-hidden />
            {copied ? 'Gekopieerd!' : 'Kopieer OBS-overlay link (browserbron)'}
          </button>
        </Section>
      </div>

      <div className="order-first flex flex-col gap-6 lg:order-none">
        <Section
          title={`Te keuren (${pending.length})`}
          aside={
            pending.length > 1 ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (confirm(`Alle ${pending.length} suggesties goedkeuren?`)) act({ action: 'approveAll' })
                }}
                className={cn(actionClass, 'border border-primary/60 text-primary')}
              >
                <CheckCheck className="size-4" aria-hidden />
                Alles
              </button>
            ) : null
          }
        >
          {message && (
            <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm lg:hidden">
              {message}
            </p>
          )}
          {pending.length ? (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {card
                  ? '"Op kaart" keurt goed en zet hem meteen op het eerste lege vak.'
                  : 'Maak eerst een bingokaart om suggesties direct op de kaart te zetten.'}
              </p>
              <ul className="flex flex-col gap-2">{pending.map(row)}</ul>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Niks te keuren. Deel de community-link in je chat!</p>
          )}
        </Section>

        <Section title="Zelf toevoegen">
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              const fd = new FormData(form)
              const text = String(fd.get('text') ?? '').trim()
              if (text.length < 2) return
              act({ action: 'create', text, kind: fd.get('kind'), approved: true })
              form.reset()
            }}
          >
            <label htmlFor="own-kind" className="sr-only">
              Soort
            </label>
            <select id="own-kind" name="kind" className={selectClass} defaultValue="challenge">
              <option value="challenge">Challenge (voor de kaart)</option>
              <option value="opdracht">Bingo-opdracht</option>
            </select>
            <div className="flex gap-2">
              <label htmlFor="own-text" className="sr-only">
                Tekst
              </label>
              <Input id="own-text" name="text" required minLength={2} maxLength={120} placeholder="bv. Win een race zonder remmen" className="h-12 text-base" />
              <Button type="submit" disabled={busy} className="size-12 shrink-0" aria-label="Toevoegen">
                <Plus aria-hidden />
              </Button>
            </div>
          </form>
        </Section>

        <Section title={`Goedgekeurd (${approvedChallenges.length + opdrachten.length})`}>
          {approvedChallenges.length + opdrachten.length ? (
            <ul className="flex flex-col gap-2">{[...approvedChallenges, ...opdrachten].map(row)}</ul>
          ) : (
            <p className="text-sm text-muted-foreground">Goedgekeurde ideeën verschijnen hier, gesorteerd op stemmen.</p>
          )}
        </Section>

        {done.length > 0 && (
          <Section title={`Gehaald (${done.length})`}>
            <ul className="flex flex-col gap-2">{done.map(row)}</ul>
          </Section>
        )}

        {rejected.length > 0 && (
          <details className="group rounded-2xl border border-border bg-card p-4 sm:p-6">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-display text-2xl uppercase tracking-wide">
              Afgewezen ({rejected.length})
              <span className="font-sans text-sm normal-case text-muted-foreground group-open:hidden">Tonen</span>
            </summary>
            <ul className="mt-4 flex flex-col gap-2">{rejected.map(row)}</ul>
          </details>
        )}
      </div>
    </div>
  )
}
