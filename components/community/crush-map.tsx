'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { Castle, Check, Crown, Flame, Lock, Skull, Trophy } from 'lucide-react'
import { LEVEL_COUNT, tierOf } from '@/lib/crush'
import { WORLDS, isWorldEnd, worldOf } from '@/lib/crush-worlds'
import { cn } from '@/lib/utils'

const VISIBLE = 5
const LANES = [22, 50, 78, 50, 22]
const HOP_DELAY = 350
const HOP_MS = 750
const DOTS = [0.25, 0.5, 0.75]

export const isMilestone = (n: number) => n % 10 === 0

function nodePos(slot: number) {
  return { x: LANES[slot % LANES.length], y: 86 - slot * (52 / (VISIBLE - 1)) }
}

export function CrushMap({
  chosen,
  unlocked,
  hopFrom,
  onPick,
  onHopDone,
}: {
  chosen: number
  unlocked: number
  hopFrom: number | null
  onPick: (n: number) => void
  onHopDone: () => void
}) {
  const first = Math.max(1, Math.min(chosen - 2, LEVEL_COUNT - VISIBLE + 1))
  const levels = Array.from({ length: VISIBLE }, (_, i) => first + i)
  const [at, setAt] = useState(hopFrom ?? chosen)
  const [landed, setLanded] = useState<number | null>(null)
  const [newWorld, setNewWorld] = useState<number | null>(null)
  const doneRef = useRef(onHopDone)
  doneRef.current = onHopDone

  useEffect(() => {
    if (hopFrom === null) {
      setAt(chosen)
      return
    }
    setAt(hopFrom)
    const jump = setTimeout(() => setAt(hopFrom + 1), HOP_DELAY)
    const land = setTimeout(() => {
      setLanded(hopFrom + 1)
      if (isWorldEnd(hopFrom)) setNewWorld(worldOf(hopFrom + 1).index)
      doneRef.current()
    }, HOP_DELAY + HOP_MS)
    return () => {
      clearTimeout(jump)
      clearTimeout(land)
    }
  }, [chosen, hopFrom])

  useEffect(() => {
    if (landed === null) return
    const t = setTimeout(() => setLanded(null), 1100)
    return () => clearTimeout(t)
  }, [landed])

  useEffect(() => {
    if (newWorld === null) return
    const t = setTimeout(() => setNewWorld(null), 2200)
    return () => clearTimeout(t)
  }, [newWorld])

  const world = worldOf(at)
  const next = WORLDS[world.index]
  const doneInWorld = Math.max(0, Math.min(world.last, unlocked - 1) - world.first + 1)
  const toNext = world.last - Math.max(world.first, unlocked) + 1
  const marker = nodePos(Math.min(VISIBLE - 1, Math.max(0, at - first)))

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div
        className="relative h-80 w-full overflow-hidden rounded-2xl border-2"
        style={{ borderColor: world.color } as CSSProperties}
        role="group"
        aria-label={`Levelkaart, wereld ${world.index}: ${world.name}`}
      >
        <Image
          key={world.index}
          src={world.image}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, 384px"
          className="crush-world-in object-cover"
          priority={world.index === 1}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/10 to-background/60" />

        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <p className="flex flex-col leading-tight">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Wereld {world.index} van {WORLDS.length}
            </span>
            <span className="font-display text-2xl uppercase" style={{ color: world.color }}>
              {world.name}
            </span>
          </p>
          <span className="rounded-full bg-background/80 px-3 py-1 text-sm font-semibold tabular-nums text-foreground">
            {doneInWorld}/{world.last - world.first + 1}
          </span>
        </div>

        {levels.slice(0, -1).map((n, slot) => {
          const a = nodePos(slot)
          const b = nodePos(slot + 1)
          return DOTS.map((t) => (
            <span
              key={`${n}-${t}`}
              aria-hidden
              className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/40"
              style={{
                left: `${a.x + (b.x - a.x) * t}%`,
                top: `${a.y + (b.y - a.y) * t}%`,
                backgroundColor: n < unlocked ? worldOf(n).color : undefined,
              }}
            />
          ))
        })}

        {levels.map((n, slot) => {
          const { x, y } = nodePos(slot)
          const done = n < unlocked
          const open = n === unlocked
          const locked = n > unlocked
          const gate = isWorldEnd(n)
          const milestone = isMilestone(n) && !gate
          const tier = tierOf(n)
          const color = worldOf(n).color
          return (
            <button
              key={n}
              type="button"
              disabled={locked}
              onClick={() => onPick(n)}
              aria-label={`Level ${n}${tier === 'super' ? ', superpittig' : tier === 'hard' ? ', pittig' : ''}${done ? ', gehaald' : locked ? ', op slot' : ''}${gate ? ', eind van de wereld' : milestone ? ', mijlpaal' : ''}`}
              aria-current={n === chosen ? 'step' : undefined}
              className={cn(
                'absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 font-display text-lg tabular-nums transition-transform active:scale-90',
                gate ? 'size-14' : 'size-12',
                (done || open) && 'text-background',
                open && 'crush-node-open border-foreground',
                done && 'border-background/40',
                locked && 'border-border bg-card/90 text-muted-foreground',
                n === chosen && 'scale-110',
                landed === n && 'crush-land',
              )}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                backgroundColor: locked ? undefined : color,
                '--node-glow': color,
              } as CSSProperties}
            >
              {locked ? <Lock className="size-4" aria-hidden /> : n}
              {(tier === 'hard' || tier === 'super') && (
                <span
                  className={cn(
                    'absolute -left-1 -top-1 flex items-center justify-center rounded-full border-2 border-background bg-destructive text-foreground',
                    tier === 'super' ? 'size-6' : 'size-5',
                  )}
                  aria-hidden
                >
                  {tier === 'super' ? <Skull className="size-3.5" /> : <Flame className="size-3" />}
                </span>
              )}
              {gate && (
                <span className="absolute -right-1 -top-2 flex size-6 items-center justify-center rounded-full bg-foreground text-background" aria-hidden>
                  <Castle className="size-3.5" />
                </span>
              )}
              {milestone && (
                <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-accent text-accent-foreground" aria-hidden>
                  <Trophy className="size-3" />
                </span>
              )}
              {done && !milestone && !gate && (
                <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-online text-background" aria-hidden>
                  <Check className="size-3" strokeWidth={3} />
                </span>
              )}
            </button>
          )
        })}

        <span
          aria-hidden
          className="crush-marker pointer-events-none absolute"
          style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
        >
          <span
            key={at}
            className="crush-hop -mt-14 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border-2 bg-background"
            style={{ borderColor: world.color, color: world.color }}
          >
            <Crown className="size-4" strokeWidth={2.6} />
          </span>
        </span>

        {newWorld !== null && (
          <div className="crush-world-banner absolute inset-0 flex flex-col items-center justify-center gap-1 bg-background/70 text-center" role="status">
            <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Nieuwe wereld</span>
            <span className="font-display text-4xl uppercase" style={{ color: WORLDS[newWorld - 1].color }}>
              {WORLDS[newWorld - 1].name}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full transition-[width] duration-700"
            style={{ width: `${(doneInWorld / (world.last - world.first + 1)) * 100}%`, backgroundColor: world.color }}
          />
        </div>
        <p className="text-center text-sm text-muted-foreground">
          {next && toNext > 0
            ? `Nog ${toNext} levels tot ${next.name}`
            : next
              ? `${next.name} is open`
              : 'De laatste wereld'}
        </p>
      </div>
    </div>
  )
}
