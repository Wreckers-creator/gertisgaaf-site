import 'server-only'
import { sql } from './db'
import type { LiveEntry, LiveStatus, ManualPlatform, Platform } from './live-shared'

export * from './live-shared'

const TWITCH_LOGIN = 'gertisgaaftv'
const YOUTUBE_HANDLE = 'gertisgaaf'
const YOUTUBE_CHANNEL_ID = 'UCvn6x3eB0HGqjV5ZLtra2XQ'
const TIKTOK_HANDLE = 'gertisgaaf'
const INSTAGRAM_HANDLE = 'gertisgaaf.yt'

export const LIVE_URLS: Record<Platform, string> = {
  twitch: `https://www.twitch.tv/${TWITCH_LOGIN}`,
  youtube: `https://www.youtube.com/@${YOUTUBE_HANDLE}/live`,
  tiktok: `https://www.tiktok.com/@${TIKTOK_HANDLE}/live`,
  instagram: `https://www.instagram.com/${INSTAGRAM_HANDLE}`,
}

const CACHE_MS = 10_000
const REQUEST_TIMEOUT_MS = 5_000
// A forgotten manual "live" switch turns itself off so the site never shows a stale LIVE badge.
const MANUAL_MAX_HOURS = 12
const TWITCH_PUBLIC_CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko'

type AutoResult = { live: boolean; title: string | null; viewers: number | null }

// A failed check may only reuse a very recent result; after that we show offline instead of a stale LIVE.
const LAST_KNOWN_MAX_MS = 60_000
const lastKnown: Partial<Record<Platform, { result: AutoResult; at: number }>> = {}
let cache: { value: LiveStatus; at: number } | null = null
let inflight: Promise<LiveStatus> | null = null

async function checkTwitch(): Promise<AutoResult> {
  const res = await fetch('https://gql.twitch.tv/gql', {
    method: 'POST',
    headers: { 'Client-Id': TWITCH_PUBLIC_CLIENT_ID, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: 'query($login:String!){user(login:$login){stream{type title viewersCount}}}',
      variables: { login: TWITCH_LOGIN },
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`twitch ${res.status}`)
  const json = (await res.json()) as {
    data?: { user: { stream: { type: string; title: string | null; viewersCount: number } | null } | null }
  }
  if (!json.data) throw new Error('twitch: geen data')
  const stream = json.data.user?.stream
  if (!stream || stream.type !== 'live') return { live: false, title: null, viewers: null }
  return { live: true, title: stream.title, viewers: stream.viewersCount }
}

async function checkYoutube(): Promise<AutoResult> {
  const res = await fetch(LIVE_URLS.youtube, {
    headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'nl-NL,nl;q=0.9' },
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`youtube ${res.status}`)
  const html = await res.text()
  const offline = { live: false, title: null, viewers: null }
  const data = youtubeInitialData(html)
  if (!data) throw new Error('youtube: geen paginadata')
  // Offline, /live renders the channel page (no watch results). Recommended videos there can contain
  // "isLive":true, so only the main video of a watch page from our own channel counts.
  // The player response is not used: YouTube often answers server requests with LOGIN_REQUIRED and empty player data.
  const contents = data.contents?.twoColumnWatchNextResults?.results?.results?.contents
  if (!contents) return offline
  const primary = contents.find((c) => c.videoPrimaryInfoRenderer)?.videoPrimaryInfoRenderer
  const ownerId = contents.find((c) => c.videoSecondaryInfoRenderer)?.videoSecondaryInfoRenderer?.owner?.videoOwnerRenderer
    ?.navigationEndpoint?.browseEndpoint?.browseId
  const view = primary?.viewCount?.videoViewCountRenderer
  if (ownerId !== YOUTUBE_CHANNEL_ID || view?.isLive !== true) return offline
  const title = primary?.title?.runs?.map((r) => r.text ?? '').join('').trim() || null
  const viewers = Number(view.originalViewCount)
  return { live: true, title, viewers: Number.isFinite(viewers) && view.originalViewCount ? viewers : null }
}

type YoutubeInitialData = {
  contents?: {
    twoColumnWatchNextResults?: {
      results?: {
        results?: {
          contents?: {
            videoPrimaryInfoRenderer?: {
              title?: { runs?: { text?: string }[] }
              viewCount?: { videoViewCountRenderer?: { isLive?: boolean; originalViewCount?: string } }
            }
            videoSecondaryInfoRenderer?: {
              owner?: { videoOwnerRenderer?: { navigationEndpoint?: { browseEndpoint?: { browseId?: string } } } }
            }
          }[]
        }
      }
    }
  }
}

// YouTube ships the page data either in a JSON script element or (older layout) as an inline variable.
function youtubeInitialData(html: string): YoutubeInitialData | null {
  const raw =
    html.match(/<script[^>]*id="yt-initial-data"[^>]*>([\s\S]*?)<\/script>/)?.[1] ??
    html.match(/ytInitialData\s*=\s*(\{[\s\S]+?\});\s*<\/script>/)?.[1]
  if (!raw) return null
  try {
    return JSON.parse(raw) as YoutubeInitialData
  } catch {
    return null
  }
}

async function checkTiktok(): Promise<AutoResult> {
  const res = await fetch(LIVE_URLS.tiktok, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept-Language': 'nl-NL,nl;q=0.9',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`tiktok ${res.status}`)
  const html = await res.text()
  const raw =
    html.match(/<script id="SIGI_STATE"[^>]*>([\s\S]*?)<\/script>/)?.[1] ??
    html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1]
  if (!raw) throw new Error('tiktok: geen paginadata')
  const state = JSON.parse(raw) as {
    LiveRoom?: {
      liveRoomUserInfo?: {
        user?: { uniqueId?: string; status?: number }
        liveRoom?: { status?: number; title?: string; liveRoomStats?: { userCount?: number } }
      }
    }
  }
  const info = state.LiveRoom?.liveRoomUserInfo
  const offline = { live: false, title: null, viewers: null }
  // TikTok room status 2 = broadcasting; other values mean offline or ended.
  if (info?.user?.uniqueId?.toLowerCase() !== TIKTOK_HANDLE || info.user.status !== 2) return offline
  if (info.liveRoom && info.liveRoom.status !== 2) return offline
  const viewers = info.liveRoom?.liveRoomStats?.userCount
  return { live: true, title: info.liveRoom?.title?.trim() || null, viewers: typeof viewers === 'number' ? viewers : null }
}

function decodeHtml(s: string) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

async function safeAuto(
  platform: Platform,
  check: () => Promise<AutoResult>,
): Promise<AutoResult & { checkFailed: boolean }> {
  try {
    const result = await check()
    lastKnown[platform] = { result, at: Date.now() }
    return { ...result, checkFailed: false }
  } catch (e) {
    console.error(`[live] ${platform} check mislukt:`, e instanceof Error ? e.message : e)
    const known = lastKnown[platform]
    if (known && Date.now() - known.at < LAST_KNOWN_MAX_MS) return { ...known.result, checkFailed: true }
    return { live: false, title: null, viewers: null, checkFailed: true }
  }
}

async function getManualLive(): Promise<Set<ManualPlatform>> {
  try {
    const rows = (await sql`
      SELECT platform FROM gg_live_manual
      WHERE live AND updated_at > now() - make_interval(hours => ${MANUAL_MAX_HOURS})
    `) as { platform: ManualPlatform }[]
    return new Set(rows.map((r) => r.platform))
  } catch (e) {
    console.error('[live] handmatige status laden mislukt:', e instanceof Error ? e.message : e)
    return new Set()
  }
}

async function computeStatus(): Promise<LiveStatus> {
  const [twitch, youtube, tiktok, manual] = await Promise.all([
    safeAuto('twitch', checkTwitch),
    safeAuto('youtube', checkYoutube),
    safeAuto('tiktok', checkTiktok),
    getManualLive(),
  ])
  // TikTok is detected automatically; the manual switch stays as a backup if TikTok blocks the check.
  const platforms: LiveEntry[] = [
    { platform: 'twitch', source: 'auto', url: LIVE_URLS.twitch, ...twitch },
    { platform: 'youtube', source: 'auto', url: LIVE_URLS.youtube, ...youtube },
    {
      platform: 'tiktok',
      source: 'auto',
      url: LIVE_URLS.tiktok,
      ...tiktok,
      live: tiktok.live || manual.has('tiktok'),
      manualOn: manual.has('tiktok'),
    },
    {
      platform: 'instagram',
      source: 'manual',
      url: LIVE_URLS.instagram,
      live: manual.has('instagram'),
      title: null,
      viewers: null,
      manualOn: manual.has('instagram'),
    },
  ]
  return { platforms, anyLive: platforms.some((p) => p.live), checkedAt: new Date().toISOString() }
}

export async function getLiveStatus(): Promise<LiveStatus> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value
  inflight ??= computeStatus()
    .then((value) => {
      cache = { value, at: Date.now() }
      return value
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

export async function setManualLive(platform: ManualPlatform, live: boolean) {
  await sql`
    INSERT INTO gg_live_manual (platform, live, updated_at) VALUES (${platform}, ${live}, now())
    ON CONFLICT (platform) DO UPDATE SET live = EXCLUDED.live, updated_at = now()
  `
  cache = null
  return getLiveStatus()
}
