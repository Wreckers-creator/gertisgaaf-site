'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Eye, Hand, Play, Star, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GAME_SECONDS, GOLD_CHANCE } from '@/lib/bell'
import { cn } from '@/lib/utils'
import { BellGate, FreePlaysLeft, GameError, GameOver, HowTo, useGameRun } from './game-shared'

const GAME_MS = GAME_SECONDS * 1000
const CELLS = 9

type Phase = 'idle' | 'loading' | 'playing' | 'over'
type Target = { cell: number; gold: boolean; id: number }

export function BobcatGame() {
  const run = useGameRun('bobcat')
  const [phase, setPhase] = useState<Phase>('idle')
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(GAME_MS)
  const [target, setTarget] = useState<Target | null>(null)
  const [pop, setPop] = useState<{ cell: number; text: string; id: number } | null>(null)
  const [best, setBest] = useState(0)

  const endsAtRef = useRef(0)
  const idRef = useRef(0)

  useEffect(() => {
    if (phase !== 'playing') return
    const tick = setInterval(() => {
      const left = Math.max(0, endsAtRef.current - Date.now())
      setTimeLeft(left)
      if (left === 0) {
        setTarget(null)
        setPhase('over')
      }
    }, 100)
    return () => clearInterval(tick)
  }, [phase])

  useEffect(() => {
    if (phase !== 'playing') return
    let timeout: ReturnType<typeof setTimeout>
    let last = -1
    const spawn = () => {
      const elapsed = GAME_MS - Math.max(0, endsAtRef.current - Date.now())
      const stay = Math.round(1100 - (elapsed / GAME_MS) * 550)
      let cell = Math.floor(Math.random() * CELLS)
      if (cell === last) cell = (cell + 1 + Math.floor(Math.random() * (CELLS - 1))) % CELLS
      last = cell
      setTarget({ cell, gold: Math.random() < GOLD_CHANCE, id: ++idRef.current })
      timeout = setTimeout(spawn, stay)
    }
    spawn()
    return () => clearTimeout(timeout)
  }, [phase])

  useEffect(() => {
    if (phase === 'over') setBest((b) => Math.max(b, score))
  }, [phase, score])

  async function start() {
    setPhase('loading')
    setScore(0)
    if (!(await run.begin())) {
      setPhase('idle')
      return
    }
    setTimeLeft(GAME_MS)
    endsAtRef.current = Date.now() + GAME_MS
    setPhase('playing')
  }

  function hit(cell: number) {
    if (phase !== 'playing' || !target || target.cell !== cell) return
    const points = target.gold ? 3 : 1
    setScore((s) => s + points)
    setPop({ cell, text: `+${points}`, id: target.id })
    setTarget(null)
  }

  const seconds = phase === 'idle' || phase === 'loading' ? GAME_SECONDS : Math.ceil(timeLeft / 1000)

  return (
    <section aria-labelledby="game-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="game-title" className="font-display text-3xl uppercase leading-none tracking-wide">
          Bobcat Jacht
        </h2>
        <div className="flex items-center gap-2" aria-live="off">
          <span className="flex items-center gap-1 rounded-full bg-background px-3 py-1 font-display text-xl tabular-nums">
            <Timer className="size-4 text-muted-foreground" aria-hidden />
            {seconds}
            <span className="sr-only"> seconden over</span>
          </span>
          <span className="rounded-full bg-primary px-3 py-1 font-display text-xl tabular-nums text-primary-foreground">
            {score}
            <span className="sr-only"> punten</span>
          </span>
        </div>
      </div>

      <div className="relative grid touch-manipulation select-none grid-cols-3 gap-2" aria-label="Speelveld" role="group">
        {Array.from({ length: CELLS }, (_, cell) => {
          const active = phase === 'playing' && target?.cell === cell
          return (
            <button
              key={cell}
              type="button"
              disabled={phase !== 'playing'}
              onPointerDown={(e) => {
                if (e.pointerType !== 'mouse') hit(cell)
              }}
              onClick={(e) => {
                if (e.detail === 0 || (e.nativeEvent as PointerEvent).pointerType === 'mouse') hit(cell)
              }}
              aria-label={active ? (target?.gold ? 'Gouden bobcat, 3 punten' : 'Bobcat, tik!') : `Hol ${cell + 1}`}
              className={cn(
                'relative aspect-square overflow-hidden rounded-2xl border bg-background transition-colors disabled:cursor-default',
                active ? (target?.gold ? 'border-accent' : 'border-primary') : 'border-border',
              )}
            >
              {active && (
                <Image
                  key={target?.id}
                  src="/images/bobcat.png"
                  alt=""
                  fill
                  sizes="140px"
                  className={cn('animate-in zoom-in-50 fade-in object-cover duration-150', target?.gold && 'sepia saturate-200 hue-rotate-[-10deg]')}
                />
              )}
              {pop?.cell === cell && (
                <span
                  key={pop.id}
                  className="pointer-events-none absolute inset-0 flex animate-out items-center justify-center font-display text-4xl text-accent fade-out slide-out-to-top-4 fill-mode-forwards duration-700"
                  aria-hidden
                >
                  {pop.text}
                </span>
              )}
            </button>
          )
        })}

        {(phase === 'idle' || phase === 'loading') && (
          <div className="absolute inset-0 flex flex-col overflow-y-auto rounded-2xl bg-background/90 p-3 text-center backdrop-blur-sm">
            <div className="m-auto flex w-full flex-col items-center gap-3">
            {run.isLoading ? null : run.canPlay ? (
              <>
                <Button type="button" onClick={start} disabled={phase === 'loading'} className="min-h-12 gap-2 px-8 text-base font-bold">
                  <Play className="size-5" aria-hidden />
                  {phase === 'loading' ? 'Even laden...' : 'Start'}
                </Button>
                {!run.hasBell && <FreePlaysLeft left={run.freeLeft} />}
                {run.hasBell && run.playerName && <p className="text-sm text-muted-foreground">{`Je speelt als ${run.playerName}`}</p>}
              </>
            ) : (
              <BellGate />
            )}
            <HowTo
              open={best === 0}
              steps={[
                { Icon: Eye, text: 'Een bobcat springt steeds uit een ander hol.' },
                { Icon: Hand, text: <><strong>Tik hem snel aan</strong> voor 1 punt.</> },
                { Icon: Star, text: <>Gouden bobcat? Die is <strong className="text-accent">3 punten</strong>.</> },
                { Icon: Timer, text: `Je hebt ${GAME_SECONDS} seconden. Het gaat steeds sneller.` },
              ]}
            />
            </div>
          </div>
        )}
      </div>

      <GameError run={run} />

      {phase === 'over' && <GameOver run={run} score={score} best={best} onRestart={start} />}
    </section>
  )
}
