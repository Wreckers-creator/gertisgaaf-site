import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

export function HeistPromo() {
  return (
    <Link
      href="/spelen/heist"
      className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-card p-2 pr-4 transition-colors hover:border-gold"
    >
      <span className="relative size-16 shrink-0 overflow-hidden rounded-xl">
        <Image src="/images/heist/cover.webp" alt="" fill sizes="64px" className="object-cover" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-background">Nieuw</span>
          <span className="truncate font-display text-lg uppercase leading-none">Gaafstad: The Heist</span>
        </span>
        <span className="text-pretty text-xs leading-relaxed text-muted-foreground">Overval, kraak kluizen en ontsnap op tijd.</span>
      </span>
      <span className="sr-only">Speel nu</span>
      <ChevronRight className="size-5 shrink-0 text-gold" aria-hidden />
    </Link>
  )
}
