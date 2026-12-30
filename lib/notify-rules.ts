import type { LiveStatus, Platform } from './live-shared'

/** An automatic detection must still be live this long after it was first seen, so one glitchy check never notifies. */
export const CONFIRM_LIVE_MS = 45_000

export type RecentLive = { platform: Platform; wentLiveAt: number }

/** Only the real site sends automatic messages; previews and local tests never do. */
export function automaticSendingAllowed(env: string | undefined = process.env.VERCEL_ENV) {
  return env === 'production'
}

/** A failed check is unknown, not offline, unless Luuk's manual switch decides it. */
export function trustworthy(entry: LiveStatus['platforms'][number]) {
  return Boolean(entry.manualOn) || !entry.checkFailed
}

/**
 * Platforms that may trigger the "we're live" message right now: live in the current, successful
 * check and either switched on by hand or already seen live long enough ago to rule out a glitch.
 */
export function platformsToNotify(status: LiveStatus, recent: RecentLive[], now: number): Platform[] {
  return recent
    .filter(({ platform, wentLiveAt }) => {
      const entry = status.platforms.find((p) => p.platform === platform)
      if (!entry || !entry.live || !trustworthy(entry)) return false
      return Boolean(entry.manualOn) || now - wentLiveAt >= CONFIRM_LIVE_MS
    })
    .map((r) => r.platform)
}
