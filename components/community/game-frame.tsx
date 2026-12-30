'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PREF_KEY = 'gg-games-fullscreen'

type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}

function nativeFullscreenElement() {
  const doc = document as FullscreenDocument
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}

function readPref() {
  try {
    return localStorage.getItem(PREF_KEY) !== '0'
  } catch {
    return true
  }
}

function savePref(on: boolean) {
  try {
    localStorage.setItem(PREF_KEY, on ? '1' : '0')
  } catch {}
}

type GameFullscreen = {
  fullscreen: boolean
  setFullscreen: (on: boolean) => void
  /** Call from the tap that starts a game: opens fullscreen unless the player turned it off before. */
  enterForPlay: () => void
}

const GameFullscreenContext = createContext<GameFullscreen | null>(null)

/** Lets a game show its own fullscreen toggle, e.g. inside a pause menu that covers the frame. */
export function useGameFullscreen() {
  return useContext(GameFullscreenContext)
}

export function GameFrame({ children }: { children: React.ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const nativeTried = useRef(false)
  const [open, setOpen] = useState(false)

  const requestNative = useCallback(async () => {
    const el = frameRef.current as FullscreenElement | null
    if (!el || nativeFullscreenElement()) return
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' })
      else await el.webkitRequestFullscreen?.()
    } catch {
      // Blocked (e.g. iPhone Safari): the fixed overlay still fills the screen.
    }
  }, [])

  const setFullscreen = useCallback(
    async (on: boolean) => {
      savePref(on)
      setOpen(on)
      if (on) {
        nativeTried.current = true
        await requestNative()
        return
      }
      nativeTried.current = false
      if (!nativeFullscreenElement()) return
      const doc = document as FullscreenDocument
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen()
        else await doc.webkitExitFullscreen?.()
      } catch {}
    },
    [requestNative],
  )

  const enterForPlay = useCallback(() => {
    if (!open && readPref()) setFullscreen(true)
  }, [open, setFullscreen])

  useEffect(() => {
    if (!open) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    let wasNative = !!nativeFullscreenElement()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) setFullscreen(false)
    }
    const onChange = () => {
      const isNative = !!nativeFullscreenElement()
      // Leaving browser fullscreen (ESC or the system gesture) means the player turned it off.
      if (wasNative && !isNative) setFullscreen(false)
      wasNative = isNative
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onChange)
    document.addEventListener('webkitfullscreenchange', onChange)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onChange)
      document.removeEventListener('webkitfullscreenchange', onChange)
    }
  }, [open, setFullscreen])

  // Browsers only allow real fullscreen after a user action, so the first tap inside the game asks for it.
  function onFirstPointer() {
    if (!open || nativeTried.current) return
    nativeTried.current = true
    requestNative()
  }

  return (
    <GameFullscreenContext.Provider value={{ fullscreen: open, setFullscreen, enterForPlay }}>
      <div className="flex flex-col gap-2">
        {!open && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setFullscreen(true)}
            className="min-h-11 self-end gap-2 rounded-full"
          >
            <Maximize2 className="size-4" aria-hidden />
            Volledig scherm
          </Button>
        )}
        <div
          ref={frameRef}
          onPointerDownCapture={onFirstPointer}
          role={open ? 'dialog' : undefined}
          aria-modal={open || undefined}
          aria-label={open ? 'Spel op volledig scherm' : undefined}
          className={cn(
            open &&
              'fixed inset-0 z-[100] flex flex-col overflow-y-auto overscroll-contain bg-background px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]',
          )}
        >
          {open && (
            <div className="mx-auto flex w-full max-w-lg justify-end pb-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setFullscreen(false)}
                className="min-h-11 gap-2 rounded-full"
              >
                <Minimize2 className="size-4" aria-hidden />
                Klein scherm
              </Button>
            </div>
          )}
          <div className={cn(open && 'mx-auto my-auto w-full max-w-lg')}>{children}</div>
        </div>
      </div>
    </GameFullscreenContext.Provider>
  )
}
