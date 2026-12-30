'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { ArrowRight, Megaphone, X } from 'lucide-react'
import { ANNOUNCEMENT_LINKS } from '@/lib/push-shared'
import { usePush } from './use-push'

const STORAGE_KEY = 'gg_announcement_dismissed'
const EVENT = 'gg-announcement-dismissed'

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

function readDismissed() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function AnnouncementBar() {
  const { data } = usePush()
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => null)
  const ann = data?.settings.announcement
  if (!ann || dismissed === ann.updatedAt) return null

  const linkLabel = ANNOUNCEMENT_LINKS.find((l) => l.href === ann.link)?.label

  function dismiss() {
    try {
      localStorage.setItem(STORAGE_KEY, ann!.updatedAt)
    } catch {}
    window.dispatchEvent(new Event(EVENT))
  }

  return (
    <div role="status" className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <Megaphone className="size-5 shrink-0" aria-hidden />
        <p className="min-w-0 flex-1 text-pretty text-sm font-bold leading-snug">{ann.text}</p>
        {ann.link && linkLabel && (
          <Link
            href={ann.link}
            className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-background/15 px-3 text-sm font-bold"
          >
            {linkLabel}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Bericht sluiten"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-background/15"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  )
}
