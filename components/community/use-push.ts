'use client'

import useSWR from 'swr'
import type { PublicQuestion, PublicSettings } from '@/lib/push-shared'
import { fetcher } from './use-community'

export type PushState = { settings: PublicSettings; question: PublicQuestion | null }

export function usePush() {
  return useSWR<PushState>('/api/community/push', fetcher, {
    refreshInterval: 5000,
    refreshWhenHidden: false,
    dedupingInterval: 2000,
  })
}
