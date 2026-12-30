export const LIVE_PLATFORMS = ['twitch', 'youtube', 'tiktok', 'instagram'] as const
export type Platform = (typeof LIVE_PLATFORMS)[number]
export const MANUAL_PLATFORMS = ['tiktok', 'instagram'] as const
export type ManualPlatform = (typeof MANUAL_PLATFORMS)[number]

export type LiveEntry = {
  platform: Platform
  live: boolean
  source: 'auto' | 'manual'
  title: string | null
  viewers: number | null
  url: string
  manualOn?: boolean
  checkFailed?: boolean
}

export type LiveStatus = { platforms: LiveEntry[]; anyLive: boolean; checkedAt: string }
