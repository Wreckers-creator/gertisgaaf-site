'use client'

import { useEffect, useRef, useState } from 'react'
import useSWR, { mutate } from 'swr'
import { BellRing, CircleHelp, type LucideIcon, RotateCcw, Send, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { type GameId, scoreLabel } from '@/lib/games'
import { useGameFullscreen } from './game-frame'
import { NotifyBell } from './notify-bell'
import { fetcher, postJson } from './use-community'

export const gameKey = (game: GameId) => `/api/game?game=${game}`
export const refreshGames = () => mutate((key) => typeof key === 'string' && key.startsWith('/api/game'))

const isComposing = (e: React.KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

export function BellGate({ purpose = 'game' }: { purpose?: 'game' | 'lobby' }) {
  const isGame = purpose === 'game'
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary">
        <BellRing className="size-6" aria-hidden />
      </span>
      <p className="text-pretty font-bold leading-relaxed">
        {isGame ? 'Zet eenmalig het belletje aan om te spelen.' : 'Zet het belletje aan om mee te doen.'}
      </p>
      {isGame && (
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Spelen kan altijd, ook als we niet live zijn.
        </p>
      )}
      <NotifyBell label="Zet het belletje aan" />
      <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
        Je {isGame ? 'speelt' : 'doet mee'} met één vaste naam. Op een iPhone zet je de site eerst op je beginscherm.
      </p>
    </div>
  )
}

export type HowToStep = { Icon: LucideIcon; text: React.ReactNode }

function StepList({ steps }: { steps: HowToStep[] }) {
  return (
    <ol className="flex w-full flex-col gap-2 text-left">
      {steps.map(({ Icon, text }, i) => (
        <li key={i} className="flex items-center gap-3 rounded-xl bg-card p-2 pr-3">
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Icon className="size-5" aria-hidden />
            <span
              aria-hidden
              className="absolute -left-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
            >
              {i + 1}
            </span>
          </span>
          <span className="text-pretty text-sm leading-snug">{text}</span>
        </li>
      ))}
    </ol>
  )
}

export function HowTo({ steps, open }: { steps: HowToStep[]; open: boolean }) {
  if (open) {
    return (
      <div className="flex w-full flex-col gap-2">
        <p className="font-display text-xl uppercase leading-none text-primary">Zo speel je</p>
        <StepList steps={steps} />
      </div>
    )
  }
  return (
    <details className="group w-full">
      <summary className="mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-full border border-border px-4 text-sm font-bold [&::-webkit-details-marker]:hidden">
        <CircleHelp className="size-4 text-primary" aria-hidden />
        Hoe speel je?
      </summary>
      <div className="pt-2">
        <StepList steps={steps} />
      </div>
    </details>
  )
}

export const FREE_PLAYS = 5

export function FreePlaysLeft({ left }: { left: number }) {
  return (
    <p className="rounded-full bg-primary/15 px-3 py-1 text-sm font-bold text-primary">
      {left === 1 ? 'Nog 1 keer spelen zonder belletje' : `Nog ${left} keer spelen zonder belletje`}
    </p>
  )
}

export function useGameRun(game: GameId) {
  const { data, isLoading } = useSWR<{ bell?: boolean; name?: string | null; best?: number }>(gameKey(game), fetcher)
  const tokenRef = useRef<string | null>(null)
  const [submitState, setSubmitState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [rank, setRank] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [freeUsed, setFreeUsed] = useState<number | null>(null)
  const frame = useGameFullscreen()
  const hasBell = data?.bell === true
  const freeKey = `gg-free-plays-${game}`

  useEffect(() => {
    const stored = Number(localStorage.getItem(freeKey))
    setFreeUsed(Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0)
  }, [freeKey])

  const freeLeft = freeUsed === null ? 0 : Math.max(0, FREE_PLAYS - freeUsed)

  async function begin() {
    frame?.enterForPlay()
    setError('')
    setRank(null)
    setSubmitState('idle')
    tokenRef.current = null
    if (!hasBell) {
      if (freeLeft <= 0) return false
      const used = (freeUsed ?? 0) + 1
      localStorage.setItem(freeKey, String(used))
      setFreeUsed(used)
      return true
    }
    try {
      const res = (await postJson('/api/game', { action: 'start', game })) as { token: string }
      tokenRef.current = res.token
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Starten lukte niet. Probeer het nog een keer.')
      refreshGames()
      return false
    }
  }

  async function save(score: number, chosenName?: string) {
    if (!tokenRef.current || submitState !== 'idle') return
    setSubmitState('busy')
    setError('')
    try {
      const res = (await postJson('/api/game', {
        action: 'finish',
        game,
        token: tokenRef.current,
        score,
        ...(chosenName ? { name: chosenName } : {}),
      })) as { rank: number }
      tokenRef.current = null
      setRank(res.rank)
      setSubmitState('done')
      refreshGames()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.')
      setSubmitState('idle')
    }
  }

  return {
    game,
    isLoading: isLoading || freeUsed === null,
    hasBell,
    freeLeft,
    canPlay: hasBell || freeLeft > 0,
    playerName: data?.name ?? null,
    best: data?.best ?? 0,
    hasToken: () => !!tokenRef.current,
    submitState,
    rank,
    error,
    begin,
    save,
  }
}

export type GameRun = ReturnType<typeof useGameRun>

export function GameError({ run }: { run: GameRun }) {
  if (!run.error) return null
  return (
    <p role="alert" className="text-sm text-destructive">
      {run.error}
    </p>
  )
}

export function NameForm({ run, score }: { run: GameRun; score: number }) {
  const [name, setName] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run.save(score, name)
      }}
      className="flex flex-col gap-2"
    >
      <label htmlFor={`game-name-${run.game}`} className="text-sm font-bold">
        Kies je spelersnaam
      </label>
      <div className="flex gap-2">
        <Input
          id={`game-name-${run.game}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && isComposing(e)) e.preventDefault()
          }}
          maxLength={30}
          required
          minLength={2}
          autoComplete="nickname"
          placeholder="bv. TommyVercetti_NL"
          className="min-h-12 flex-1 text-base"
        />
        <Button type="submit" disabled={run.submitState === 'busy' || name.trim().length < 2} className="min-h-12 gap-2 font-bold">
          <Send className="size-4" aria-hidden />
          Opslaan
        </Button>
      </div>
      <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
        Deze naam hoort vanaf nu bij je nummer en blijft vast, ook bij andere games. Alleen je naam en score zijn zichtbaar.
      </p>
    </form>
  )
}

export function GameOver({ run, score, best, onRestart }: { run: GameRun; score: number; best: number; onRestart: () => void }) {
  const autoSaved = useRef(false)
  const { playerName, submitState, rank } = run
  const canSave = score > 0 && run.hasToken() && submitState !== 'done'

  useEffect(() => {
    if (score > 0 && playerName && !autoSaved.current) {
      autoSaved.current = true
      run.save(score)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, playerName])

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4" aria-live="polite">
      <p className="font-display text-4xl uppercase leading-none">{scoreLabel(run.game, score)}</p>
      {best > score && <p className="text-sm text-muted-foreground">{`Je beste deze sessie: ${best}`}</p>}
      {submitState === 'done' ? (
        <p className="flex items-center gap-2 font-bold text-primary">
          <Trophy className="size-5" aria-hidden />
          {rank && rank <= 10 ? `Je staat op plek ${rank} in de top 10!` : `Opgeslagen! Je staat op plek ${rank}.`}
        </p>
      ) : !run.hasBell ? (
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Zet het belletje aan om je score in de top 10 te zetten.
        </p>
      ) : canSave && playerName ? (
        <p className="text-sm text-muted-foreground">{submitState === 'busy' ? 'Score opslaan...' : `Opslaan als ${playerName}`}</p>
      ) : canSave ? (
        <NameForm run={run} score={score} />
      ) : score === 0 ? (
        <p className="text-sm text-muted-foreground">Geen punten deze keer. Nog een poging?</p>
      ) : null}

      {run.canPlay ? (
        <>
          {!run.hasBell && <FreePlaysLeft left={run.freeLeft} />}
          <Button type="button" variant="outline" onClick={onRestart} className="min-h-12 gap-2 text-base">
            <RotateCcw className="size-4" aria-hidden />
            Nog een keer
          </Button>
        </>
      ) : (
        <BellGate />
      )}
    </div>
  )
}
