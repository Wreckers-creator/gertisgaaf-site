'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, Hand, Layers, Play, Scissors } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { BellGate, FreePlaysLeft, GameError, GameOver, type HowToStep, HowTo, useGameRun } from './game-shared'

const STACK_STEPS: HowToStep[] = [
  { Icon: ArrowLeftRight, text: 'Een blok schuift heen en weer boven je toren.' },
  { Icon: Hand, text: <><strong>Tik ergens op het veld</strong> om het blok te laten vallen.</> },
  { Icon: Scissors, text: 'Wat uitsteekt valt eraf. Je blok wordt dus smaller.' },
  { Icon: Layers, text: 'Precies erop? Dan blijft hij heel. Mis je helemaal, dan is het klaar.' },
]

const LAYER_PX = 28
const VISIBLE_LAYERS = 9
const START_WIDTH = 60
const PERFECT_MARGIN = 2
const BASE_SPEED = 45
const SPEED_STEP = 2.5
const MAX_SPEED = 120

type Phase = 'idle' | 'loading' | 'playing' | 'over'
type Block = { left: number; width: number; perfect?: boolean }
type Mover = { left: number; width: number; dir: 1 | -1 }
type Falling = { id: number; left: number; width: number; bottom: number; side: 1 | -1 | 0 }

const DROP_COOLDOWN_MS = 300
const BLOCK_COLORS = ['var(--primary)', 'var(--teal)', 'var(--accent)', 'var(--online)']

const speedFor = (layers: number) => Math.min(MAX_SPEED, BASE_SPEED + layers * SPEED_STEP)
const offsetFor = (layers: number) => Math.max(0, layers - VISIBLE_LAYERS + 1)

export function StackGame() {
  const run = useGameRun('stack')
  const [phase, setPhase] = useState<Phase>('idle')
  const [tower, setTower] = useState<Block[]>([{ left: 20, width: START_WIDTH }])
  const [mover, setMover] = useState<Mover>({ left: 0, width: START_WIDTH, dir: 1 })
  const [best, setBest] = useState(0)
  const [flash, setFlash] = useState<{ id: number; text: string } | null>(null)
  const [falling, setFalling] = useState<Falling[]>([])
  const fallId = useRef(0)

  const moverRef = useRef(mover)
  const towerRef = useRef(tower)
  const flashId = useRef(0)
  const lastDrop = useRef(0)
  const score = tower.length - 1

  useEffect(() => {
    if (phase !== 'playing') return
    let frame = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const m = moverRef.current
      const max = 100 - m.width
      let left = m.left + m.dir * speedFor(towerRef.current.length) * dt
      let dir = m.dir
      if (left >= max) {
        left = max
        dir = -1
      } else if (left <= 0) {
        left = 0
        dir = 1
      }
      moverRef.current = { ...m, left, dir }
      setMover(moverRef.current)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  useEffect(() => {
    if (phase === 'over') setBest((b) => Math.max(b, score))
  }, [phase, score])

  async function start() {
    setPhase('loading')
    const base = [{ left: 20, width: START_WIDTH }]
    towerRef.current = base
    moverRef.current = { left: 0, width: START_WIDTH, dir: 1 }
    setTower(base)
    setMover(moverRef.current)
    setFlash(null)
    setFalling([])
    if (!(await run.begin())) {
      setPhase('idle')
      return
    }
    setPhase('playing')
  }

  function drop() {
    if (phase !== 'playing') return
    const now = performance.now()
    if (now - lastDrop.current < DROP_COOLDOWN_MS) return
    lastDrop.current = now
    const m = moverRef.current
    const below = towerRef.current[towerRef.current.length - 1]
    const from = Math.max(m.left, below.left)
    const to = Math.min(m.left + m.width, below.left + below.width)
    const width = to - from
    const layer = towerRef.current.length
    if (width <= 0.5) {
      const bottom = (layer - offsetFor(layer)) * LAYER_PX + 2
      setFalling((f) => [...f, { id: ++fallId.current, left: m.left, width: m.width, bottom, side: 0 }])
      setPhase('over')
      return
    }
    const perfect = Math.abs(m.left - below.left) <= PERFECT_MARGIN
    const placed: Block = perfect ? { left: below.left, width: below.width, perfect: true } : { left: from, width }
    if (!perfect) {
      const bottom = (layer - offsetFor(layer + 1)) * LAYER_PX + 2
      const pieces: Falling[] = []
      if (m.left < from - 0.1) pieces.push({ id: ++fallId.current, left: m.left, width: from - m.left, bottom, side: -1 })
      if (m.left + m.width > to + 0.1)
        pieces.push({ id: ++fallId.current, left: to, width: m.left + m.width - to, bottom, side: 1 })
      if (pieces.length) setFalling((f) => [...f, ...pieces])
    }
    const next = [...towerRef.current, placed]
    towerRef.current = next
    setTower(next)
    if (perfect) setFlash({ id: ++flashId.current, text: 'Perfect!' })
    const fromRight = next.length % 2 === 0
    moverRef.current = { left: fromRight ? 100 - placed.width : 0, width: placed.width, dir: fromRight ? -1 : 1 }
    setMover(moverRef.current)
  }

  const offset = offsetFor(tower.length)

  return (
    <section aria-labelledby="stack-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="stack-title" className="neon font-display text-3xl uppercase leading-none tracking-wide">
          Stack It
        </h2>
        <span className="cta-glow flex items-center gap-1 rounded-full bg-primary px-3 py-1 font-display text-xl tabular-nums text-primary-foreground">
          <Layers className="size-4" aria-hidden />
          {score}
          <span className="sr-only"> lagen</span>
        </span>
      </div>

      <div className="relative">
        <button
          type="button"
          disabled={phase !== 'playing'}
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0) drop()
          }}
          onClick={(e) => {
            if (e.detail === 0) drop()
          }}
          aria-label="Tik om het blok te laten vallen"
          className="stack-stage relative block w-full touch-manipulation select-none overflow-hidden rounded-2xl border-2 border-primary disabled:cursor-default"
          style={{ height: LAYER_PX * (VISIBLE_LAYERS + 1) }}
        >
          {tower.map((b, i) =>
            i < offset - 1 ? null : (
              <span
                key={i}
                aria-hidden
                className={cn('stack-block absolute rounded-md transition-[bottom] duration-200', b.perfect && 'bingo-win')}
                style={
                  {
                    left: `${b.left}%`,
                    width: `${b.width}%`,
                    height: LAYER_PX - 4,
                    bottom: (i - offset) * LAYER_PX + 2,
                    '--c': b.perfect ? 'var(--accent)' : BLOCK_COLORS[i % BLOCK_COLORS.length],
                  } as React.CSSProperties
                }
              />
            ),
          )}
          {phase === 'playing' && (
            <span
              aria-hidden
              className="stack-mover absolute rounded-md"
              style={{ left: `${mover.left}%`, width: `${mover.width}%`, height: LAYER_PX - 4, bottom: (tower.length - offset) * LAYER_PX + 2 }}
            />
          )}
          {falling.map((p) => (
            <span
              key={p.id}
              aria-hidden
              onAnimationEnd={() => setFalling((f) => f.filter((x) => x.id !== p.id))}
              className="stack-fall stack-mover pointer-events-none absolute rounded-md"
              style={
                {
                  left: `${p.left}%`,
                  width: `${p.width}%`,
                  height: LAYER_PX - 4,
                  bottom: p.bottom,
                  transformOrigin: p.side === 1 ? 'left center' : p.side === -1 ? 'right center' : 'center',
                  '--drift': `${p.side * 36}px`,
                  '--spin': `${p.side === 0 ? 12 : p.side * 70}deg`,
                } as React.CSSProperties
              }
            />
          ))}
          {flash && (
            <span
              key={flash.id}
              aria-hidden
              className="neon pointer-events-none absolute inset-x-0 top-6 animate-out text-center font-display text-4xl uppercase text-accent fade-out slide-out-to-top-4 fill-mode-forwards duration-700"
            >
              {flash.text}
            </span>
          )}
        </button>

        {(phase === 'idle' || phase === 'loading') && (
          <div className="absolute inset-0 flex flex-col overflow-y-auto rounded-2xl bg-background/90 p-4 text-center backdrop-blur-sm">
            <div className="m-auto flex w-full flex-col items-center gap-3">
            {run.isLoading ? null : run.canPlay ? (
              <>
                <Button type="button" onClick={start} disabled={phase === 'loading'} className="cta-glow min-h-12 gap-2 px-8 text-base font-bold">
                  <Play className="size-5" aria-hidden />
                  {phase === 'loading' ? 'Even laden...' : 'Start'}
                </Button>
                {!run.hasBell && <FreePlaysLeft left={run.freeLeft} />}
                {run.hasBell && run.playerName && <p className="text-sm text-muted-foreground">{`Je speelt als ${run.playerName}`}</p>}
              </>
            ) : (
              <BellGate />
            )}
            <HowTo steps={STACK_STEPS} open={best === 0} />
            </div>
          </div>
        )}
      </div>

      <GameError run={run} />

      {phase === 'over' && <GameOver run={run} score={score} best={best} onRestart={start} />}
    </section>
  )
}
