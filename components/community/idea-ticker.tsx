'use client'

import type { CommunityState } from '@/lib/community'
import { useCommunity } from './use-community'

const FALLBACK = [
  'GTA 6: ontsnap aan 5 sterren op een fiets',
  'Minecraft: overleef een nacht zonder blokken',
  'Fortnite: win een potje met alleen grijze wapens',
  'Rocket League: scoor alleen achteruit',
  'Elke dood = 10 push-ups',
  'Speel 10 minuten met omgedraaide besturing',
]

export function IdeaTicker({ initial }: { initial?: CommunityState }) {
  const { data } = useCommunity(initial)
  const live = [...(data?.challenges ?? []), ...(data?.opdrachten ?? [])].slice(0, 14).map((c) => `${c.text} · ${c.viewerName}`)
  const items = live.length >= 3 ? live : FALLBACK

  return (
    <section aria-label="Nieuwste ideeën van kijkers" className="overflow-hidden border-b border-border bg-primary text-primary-foreground">
      <div className="ticker flex w-max gap-8 py-3">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 gap-8">
            {items.map((text, i) => (
              <li key={`${copy}-${i}`} className="flex items-center gap-8 whitespace-nowrap font-display text-lg uppercase tracking-wide">
                {text}
                <span aria-hidden className="size-2 rotate-45 bg-primary-foreground" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  )
}
