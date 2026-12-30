'use client'

import { useEffect, useId, useRef, useState } from 'react'
import useSWR from 'swr'
import { ArrowUpRight, ChevronDown, Heart } from 'lucide-react'
import type { LiveEntry, LiveStatus, Platform } from '@/lib/live-shared'
import { BrandIcon, DONATE_URL, SOCIALS } from './socials'
import { fetcher } from './use-community'

const PLATFORM_LABEL: Record<Platform, string> = {
  twitch: 'Twitch',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
}

export function useLive() {
  const swr = useSWR<LiveStatus>('/api/community/live', fetcher, {
    refreshInterval: 10_000,
    revalidateOnFocus: true,
    keepPreviousData: true,
  })
  // If the latest refresh failed, the previous answer may be outdated, so never keep showing LIVE on it.
  if (swr.error && swr.data) {
    const offline: LiveStatus = {
      ...swr.data,
      anyLive: false,
      platforms: swr.data.platforms.map((p) => ({ ...p, live: false, title: null, viewers: null })),
    }
    return { ...swr, data: offline }
  }
  return swr
}

function useLiveMap() {
  const { data } = useLive()
  const map = new Map<Platform, LiveEntry>()
  data?.platforms.forEach((p) => map.set(p.platform, p))
  return { map, data }
}

function formatViewers(n: number) {
  const count = new Intl.NumberFormat('nl-NL', { notation: n >= 10_000 ? 'compact' : 'standard' }).format(n)
  return `${count} ${n === 1 ? 'kijker' : 'kijkers'}`
}

export function LivePill() {
  const { data } = useLive()
  const live = data?.platforms.filter((p) => p.live) ?? []

  if (live.length === 0) {
    return (
      <p
        className={`flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1.5 text-xs font-bold uppercase tracking-widest backdrop-blur ${
          data ? 'border-destructive/60 text-destructive' : 'border-border/80 text-muted-foreground'
        }`}
      >
        <span aria-hidden className={`size-2 rounded-full ${data ? 'bg-destructive' : 'bg-muted-foreground/60'}`} />
        {data ? 'Nu offline' : 'Stream community'}
      </p>
    )
  }

  return <LiveMenu live={live} />
}

function LiveMenu({ live }: { live: LiveEntry[] }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const label = live.length === 1 ? `Live op ${PLATFORM_LABEL[live[0].platform]}` : `Live op ${live.length}`

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="live-pulse flex min-h-11 items-center gap-2 rounded-full bg-online px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-online-foreground"
      >
        <span aria-hidden className="rec-dot size-2 rounded-full bg-online-foreground" />
        {label}
        <ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-online/60 bg-card p-3 text-card-foreground shadow-[0_20px_60px_-20px_var(--online)]"
        >
          <p className="px-1 text-sm font-bold">Waar wil je kijken?</p>
          <ul className="flex flex-col gap-2">
            {live.map((p) => (
              <li key={p.platform}>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-background/60 px-3 py-2 transition-colors hover:border-online"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <BrandIcon id={p.platform} className="size-5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold">{PLATFORM_LABEL[p.platform]}</span>
                    <span className="truncate text-sm text-muted-foreground">
                      {p.viewers != null ? formatViewers(p.viewers) : 'Nu live'}
                    </span>
                  </span>
                  <ArrowUpRight className="size-5 shrink-0 text-online" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function SocialIconRow() {
  const { map } = useLiveMap()
  return (
    <nav aria-label="Volg GertisGaaf" className="flex items-center gap-2">
      {SOCIALS.map((s) => {
        const live = map.get(s.id)?.live
        return (
          <a
            key={s.id}
            href={live ? map.get(s.id)!.url : s.href}
            target="_blank"
            rel="noreferrer"
            aria-label={`GertisGaaf op ${s.label}${live ? ' (nu live)' : ''}`}
            className={`relative flex size-12 items-center justify-center rounded-full border bg-background/70 backdrop-blur transition-colors hover:border-primary hover:text-primary ${
              live ? 'border-online text-foreground' : 'border-border/80 text-foreground'
            }`}
          >
            <BrandIcon id={s.id} className="size-5" />
            {live && (
              <span
                aria-hidden
                className="absolute -right-1 -top-1 rounded-full bg-online px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none text-online-foreground"
              >
                Live
              </span>
            )}
          </a>
        )
      })}
      <a
        href={DONATE_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Doneer aan GertisGaaf"
        className="flex size-12 items-center justify-center rounded-full border border-accent/60 bg-background/70 text-accent backdrop-blur transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <Heart className="size-5" aria-hidden />
      </a>
    </nav>
  )
}

export function SocialCards() {
  const { map, data } = useLiveMap()
  return (
    <ul className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2" aria-live="polite">
      {SOCIALS.map((s) => {
        const entry = map.get(s.id)
        const live = entry?.live ?? false
        return (
          <li key={s.id}>
            <a
              href={live ? entry!.url : s.href}
              target="_blank"
              rel="noreferrer"
              className={`group flex h-full items-center gap-4 rounded-2xl border bg-card/80 p-4 text-left backdrop-blur transition-colors hover:border-primary ${
                live ? 'border-online shadow-[0_0_40px_-16px_var(--online)]' : 'border-border'
              }`}
            >
              <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <BrandIcon id={s.id} className="size-7" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-display text-2xl uppercase leading-none tracking-wide">{s.label}</span>
                  {live ? (
                    <span className="flex items-center gap-1.5 rounded-full bg-online px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-online-foreground">
                      <span aria-hidden className="rec-dot size-1.5 rounded-full bg-online-foreground" />
                      Live
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">{s.handle}</span>
                  )}
                </span>
                <span className="text-pretty text-sm leading-relaxed text-muted-foreground">
                  {live
                    ? entry!.title
                      ? entry!.title
                      : 'We zijn nu live. Kom snel kijken!'
                    : s.blurb}
                  {live && entry!.viewers != null && (
                    <span className="font-bold text-foreground">{` · ${formatViewers(entry!.viewers)}`}</span>
                  )}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary">
                <span>{live ? 'Kijk nu' : s.cta}</span>
                <ArrowUpRight
                  className="size-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
