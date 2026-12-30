import type { LiveStatus, Platform } from './live-shared'

export type StoredNextStream = {
  at: string
  title?: string | null
  lastLiveAt?: string
  livePlatforms?: Platform[]
}

// Going live a bit early still counts as this stream.
export const LIVE_COUNTS_FROM_MS = 30 * 60 * 1000
// Twitch/YouTube can drop for a moment; only treat it as ended after being offline this long.
export const ENDED_AFTER_OFFLINE_MS = 3 * 60 * 1000
export const LAST_LIVE_WRITE_EVERY_MS = 60 * 1000
// Never seen live (cancelled, or the live check was down the whole time).
export const NEVER_LIVE_VISIBLE_MS = 5 * 60 * 60 * 1000
// If the platform check keeps failing after a stream, stop waiting for a confirmed "offline".
export const UNCONFIRMED_MAX_MS = 6 * 60 * 60 * 1000

export type NextStreamDecision = { visible: boolean; markLive: Platform[] | null }

/** Visible until the stream has ended: seen live, then confirmed offline for a few minutes. */
export function decideNextStream(
  next: StoredNextStream,
  now: number,
  status: LiveStatus | null,
): NextStreamDecision {
  const at = Date.parse(next.at)
  if (!Number.isFinite(at)) return { visible: false, markLive: null }
  if (now < at - LIVE_COUNTS_FROM_MS) return { visible: true, markLive: null }

  const lastLive = next.lastLiveAt ? Date.parse(next.lastLiveAt) : NaN
  const seenLive = Number.isFinite(lastLive)

  if (status?.anyLive) {
    const live = status.platforms.filter((p) => p.live).map((p) => p.platform)
    const due = !seenLive || now - lastLive > LAST_LIVE_WRITE_EVERY_MS
    return { visible: true, markLive: due ? live : null }
  }

  if (!seenLive) return { visible: now < at + NEVER_LIVE_VISIBLE_MS, markLive: null }

  // A failed check is not proof that the stream ended.
  const watched = next.livePlatforms?.length ? next.livePlatforms : null
  const unconfirmed =
    !status ||
    status.platforms.some((p) => p.checkFailed && (!watched || watched.includes(p.platform)))
  if (unconfirmed) return { visible: now - lastLive < UNCONFIRMED_MAX_MS, markLive: null }

  return { visible: now - lastLive < ENDED_AFTER_OFFLINE_MS, markLive: null }
}
