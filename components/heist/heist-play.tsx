'use client'

import { useEffect, useRef, useState } from 'react'
import { Cloud, Hand, Maximize2, Minimize2, Pause, Play, Radio, Volume2, VolumeX, X, Zap, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useGameFullscreen } from '@/components/community/game-frame'
import { GADGETS, type HeistEventId, type LocationDef, type Outfit } from '@/lib/heist/data'
import { HeistEngine } from '@/lib/heist/engine'
import type { RunStats } from '@/lib/heist/progress'
import { setMuted, unlockAudio } from '@/lib/heist/sfx'
import { cn } from '@/lib/utils'

const GADGET_ICONS: LucideIcon[] = [Cloud, Radio, Zap, Volume2]

import type { RunMods } from '@/lib/heist/meta'

type Props = {
  loc: LocationDef
  outfit: Outfit
  eventId: HeistEventId
  jackpot: boolean
  /** Must be a stable object for the whole run; a new object restarts the engine. */
  mods?: RunMods
  muted: boolean
  onToggleMute: () => void
  onEnd: (stats: RunStats) => void
  onQuit: () => void
}

export function HeistPlay({ loc, outfit, eventId, jackpot, mods, muted, onToggleMute, onEnd, onQuit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<HeistEngine | null>(null)
  const cdRefs = useRef<(HTMLSpanElement | null)[]>([])
  const actRef = useRef<HTMLButtonElement>(null)
  const actLabelRef = useRef<HTMLSpanElement>(null)
  const knobRef = useRef<HTMLDivElement>(null)
  const stickRef = useRef<{ id: number; cx: number; cy: number } | null>(null)
  const onEndRef = useRef(onEnd)
  const [paused, setPaused] = useState(false)
  const frame = useGameFullscreen()
  const [touch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)

  onEndRef.current = onEnd

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    unlockAudio()
    const engine = new HeistEngine({
      canvas,
      loc,
      outfit,
      eventId,
      jackpot,
      mods,
      touch,
      onEnd: (s) => onEndRef.current(s),
      onFrame: (e) => {
        for (let i = 0; i < 4; i++) {
          const el = cdRefs.current[i]
          if (!el) continue
          const f = e.cooldownFrac(i)
          el.style.transform = `scaleY(${f})`
          el.parentElement?.toggleAttribute('data-cooling', f > 0)
        }
        const act = actRef.current
        if (act) {
          act.toggleAttribute('data-ready', e.hasTarget)
          if (actLabelRef.current) actLabelRef.current.textContent = e.cracking ? 'Kraak' : 'Actie'
        }
      },
    })
    engineRef.current = engine
    engine.run()

    const ro = new ResizeObserver(() => engine.resize())
    ro.observe(canvas)

    // Physical key codes so WASD also works on AZERTY keyboards (ZQSD positions).
    const keys = new Set<string>()
    const sync = () => {
      const i = engine.input
      i.x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
      i.y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)
      i.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')
    }
    const down = (e: KeyboardEvent) => {
      const c = e.code
      if (c === 'Escape' || e.key === 'Escape') {
        e.preventDefault()
        const next = !engine.paused
        engine.setPaused(next)
        setPaused(next)
        return
      }
      if (c.startsWith('Arrow') || c === 'Space') e.preventDefault()
      if (e.repeat) return
      const digit = /^(?:Digit|Numpad)([1-4])$/.exec(c)
      if (c === 'KeyE' || c === 'Space' || c === 'Enter' || c === 'NumpadEnter') engine.input.act = true
      else if (digit) engine.pressGadget(Number(digit[1]) - 1)
      else {
        keys.add(c)
        sync()
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.delete(e.code)
      sync()
    }
    const blur = () => {
      keys.clear()
      sync()
    }
    const vis = () => {
      if (document.hidden && !engine.paused) {
        engine.setPaused(true)
        setPaused(true)
      }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', vis)

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    return () => {
      engine.destroy()
      ro.disconnect()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', vis)
      document.body.style.overflow = overflow
      engineRef.current = null
    }
  }, [loc, outfit, eventId, jackpot, mods, touch])

  useEffect(() => {
    setMuted(muted)
  }, [muted])

  function setPause(p: boolean) {
    engineRef.current?.setPaused(p)
    setPaused(p)
  }

  function stickMove(e: React.PointerEvent) {
    const s = stickRef.current
    const engine = engineRef.current
    if (!s || s.id !== e.pointerId || !engine) return
    const max = 52
    let dx = e.clientX - s.cx
    let dy = e.clientY - s.cy
    const d = Math.hypot(dx, dy)
    if (d > max) {
      dx = (dx / d) * max
      dy = (dy / d) * max
    }
    engine.input.x = dx / max
    engine.input.y = dy / max
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`
  }

  function stickEnd(e: React.PointerEvent) {
    if (stickRef.current?.id !== e.pointerId) return
    stickRef.current = null
    const engine = engineRef.current
    if (engine) {
      engine.input.x = 0
      engine.input.y = 0
    }
    if (knobRef.current) knobRef.current.style.transform = ''
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Overval: ${loc.name}`}
      className="fixed inset-0 z-[100] touch-none select-none overscroll-none bg-background"
    >
      <canvas ref={canvasRef} className="block size-full" aria-label="Speelveld" />

      <button
        type="button"
        onClick={() => setPause(true)}
        aria-label="Pauze"
        className="absolute right-[10px] top-[10px] flex size-11 items-center justify-center rounded-xl border border-border bg-card/90 text-foreground"
      >
        <Pause className="size-5" aria-hidden />
      </button>

      {touch && (
        <div
          className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-4 flex size-36 items-center justify-center rounded-full border-2 border-foreground/15 bg-card/40"
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              // Pointer may already be gone (e.g. touch cancelled by the OS); the stick still works without capture.
            }
            stickRef.current = { id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }
            stickMove(e)
          }}
          onPointerMove={stickMove}
          onPointerUp={stickEnd}
          onPointerCancel={stickEnd}
          aria-hidden
        >
          <div ref={knobRef} className="size-16 rounded-full border-2 border-primary bg-primary/40" />
        </div>
      )}

      <div
        className={cn(
          'absolute right-4 flex gap-3',
          touch ? 'bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex-col items-center' : 'bottom-4 items-end',
        )}
      >
        <div className={cn('grid gap-2', touch ? 'grid-cols-2' : 'grid-cols-4')}>
          {GADGETS.map((g, i) => {
            const Icon = GADGET_ICONS[i]
            return (
              <button
                key={g.id}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault()
                  engineRef.current?.pressGadget(i)
                }}
                aria-label={`${g.name}: ${g.text}`}
                className="group relative flex size-14 flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-card/90 text-foreground data-[cooling]:text-muted-foreground"
              >
                <span
                  ref={(el) => {
                    cdRefs.current[i] = el
                  }}
                  className="absolute inset-0 origin-bottom bg-background/70"
                  style={{ transform: 'scaleY(0)' }}
                  aria-hidden
                />
                <Icon className="relative size-5" aria-hidden />
                <span className="relative text-[10px] font-bold uppercase leading-tight">{touch ? g.name : `${g.key} ${g.name}`}</span>
              </button>
            )
          })}
        </div>
        {touch && (
          <button
            ref={actRef}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault()
              if (engineRef.current) engineRef.current.input.act = true
            }}
            aria-label="Actie: pakken, kraken of ontsnappen"
            className="flex size-20 flex-col items-center justify-center rounded-full border-4 border-primary/40 bg-card/90 text-primary transition-colors data-[ready]:border-primary data-[ready]:bg-primary data-[ready]:text-primary-foreground"
          >
            <Hand className="size-7" aria-hidden />
            <span ref={actLabelRef} className="text-xs font-bold uppercase">
              Actie
            </span>
          </button>
        )}
      </div>

      {paused && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="flex w-full max-w-xs flex-col gap-3 rounded-3xl border border-border bg-card p-6 text-center">
            <p className="font-display text-4xl uppercase leading-none">Pauze</p>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              {touch ? 'Links lopen, rechts pakken en gadgets.' : 'WASD lopen, Shift rennen, E pakken, 1-4 gadgets.'}
            </p>
            <Button type="button" onClick={() => setPause(false)} className="min-h-12 gap-2 rounded-full text-base font-bold">
              <Play className="size-4" aria-hidden />
              Doorgaan
            </Button>
            <Button type="button" variant="outline" onClick={onToggleMute} className="min-h-12 gap-2 rounded-full">
              {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
              {muted ? 'Geluid aan' : 'Geluid uit'}
            </Button>
            {frame && (
              <Button
                type="button"
                variant="outline"
                onClick={() => frame.setFullscreen(!frame.fullscreen)}
                className="min-h-12 gap-2 rounded-full"
              >
                {frame.fullscreen ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
                {frame.fullscreen ? 'Klein scherm' : 'Volledig scherm'}
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={onQuit} className="min-h-12 gap-2 rounded-full text-muted-foreground">
              <X className="size-4" aria-hidden />
              Stoppen (buit kwijt)
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
