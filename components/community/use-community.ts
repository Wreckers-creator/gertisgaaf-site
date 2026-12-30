'use client'

import useSWR from 'swr'
import type { CommunityState } from '@/lib/community'

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? 'Laden mislukt')
  return res.json()
}

export function useCommunity(fallbackData?: CommunityState) {
  return useSWR<CommunityState>('/api/community', fetcher, {
    fallbackData,
    refreshInterval: 5000,
    revalidateOnFocus: true,
  })
}

export async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error ?? 'Er ging iets mis')
  return json
}

export { fetcher }
