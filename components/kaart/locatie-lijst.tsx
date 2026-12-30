'use client'

import { Check } from 'lucide-react'
import type { CategorieId, Locatie } from '@/lib/kaart/locaties'
import { cn } from '@/lib/utils'
import { CategorieIcoon } from './kaart-ui'

export function LocatieLijst({
  items,
  kleurVoor,
  gevonden,
  selectedSlug,
  onOpen,
  leeg,
}: {
  items: Locatie[]
  kleurVoor: (loc: Locatie) => CategorieId
  gevonden: Set<string>
  selectedSlug: string | null
  onOpen: (loc: Locatie) => void
  leeg: React.ReactNode
}) {
  if (items.length === 0) return <div className="py-4">{leeg}</div>
  return (
    <ul className="flex flex-col">
      {items.map((loc) => {
        const isGevonden = gevonden.has(loc.slug)
        return (
          <li key={loc.slug} className="border-b border-border/60 last:border-b-0">
            <button
              type="button"
              onClick={() => onOpen(loc)}
              aria-current={loc.slug === selectedSlug ? 'true' : undefined}
              className={cn(
                'flex min-h-14 w-full items-center gap-3 rounded-lg px-2 text-left transition-colors hover:bg-secondary/60',
                loc.slug === selectedSlug && 'bg-secondary',
              )}
            >
              <CategorieIcoon id={kleurVoor(loc)} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{loc.naam}</span>
                <span className="truncate text-sm text-muted-foreground">{loc.regio}</span>
              </span>
              {isGevonden && (
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-online text-online-foreground">
                  <Check className="size-4" aria-hidden />
                  <span className="sr-only">Gevonden</span>
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
