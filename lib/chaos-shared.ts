export const CHAOS_NAME_MAX = 24
export const CHAOS_CHALLENGE_MAX = 140
export const CHAOS_MAX_PER_STREAM = 2

// Oude vaste opties blijven alleen bestaan om oude inzendingen te kunnen tonen.
// Nieuwe challenges typen bezoekers zelf (alleen in-game challenges).
export const CHAOS_OPTIONS = [
  { id: 'no-minimap', label: '2 minuten zonder minimap' },
  { id: 'reverse', label: '1 minuut alleen achteruit rijden' },
  { id: 'pink-car', label: 'Verder in een roze auto' },
  { id: 'first-person', label: '3 minuten in first person' },
  { id: 'red-lights', label: 'Stoppen voor elk rood licht' },
  { id: 'no-weapons', label: '5 minuten zonder wapens' },
] as const

export type ChaosOptionId = (typeof CHAOS_OPTIONS)[number]['id']
export const CHAOS_OPTION_IDS = CHAOS_OPTIONS.map((o) => o.id) as [ChaosOptionId, ...ChaosOptionId[]]

export function chaosLabel(optionId: string): string {
  return CHAOS_OPTIONS.find((o) => o.id === optionId)?.label ?? optionId
}

export type ChaosStatus = 'pending' | 'approved' | 'rejected' | 'done' | 'skipped'

export interface ChaosItem {
  id: number
  optionId: string
  challenge: string | null
  label: string
  emoji: string
  name: string
  status: ChaosStatus
  createdAt: string
}

export type AdminChaosItem = ChaosItem

export interface ChaosState {
  live: boolean
  queue: ChaosItem[]
}
