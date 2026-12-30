import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight, Map } from 'lucide-react'
import { LOCATIES } from '@/lib/kaart/locaties'
import { CATALOGUS_ITEMS } from '@/components/kaart/catalogus-data'

export function KaartPromo() {
  return (
    <section
      aria-labelledby="kaart-promo-title"
      className="overflow-hidden rounded-3xl border-2 border-primary bg-card shadow-[0_0_40px_-12px_var(--primary)] lg:col-span-7"
    >
      <div className="flex flex-col lg:flex-row">
        <div className="relative h-40 w-full shrink-0 lg:h-auto lg:w-80">
          <Image
            src="/images/kaart/leonida.webp"
            alt=""
            fill
            sizes="(min-width: 1024px) 320px, 100vw"
            className="object-cover object-[50%_45%]"
          />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-white backdrop-blur">
            <Map className="h-3.5 w-3.5" aria-hidden />
            Leonida
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
          <div>
            <h2 id="kaart-promo-title" className="text-xl font-bold">
              Leonida-kaart
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Ontdek alle {LOCATIES.length} locaties in Leonida, plus{' '}
              {CATALOGUS_ITEMS.length} catalogusitems om te doorzoeken!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/kaart"
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-110"
            >
              Bekijk de kaart
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
            <p className="text-xs text-muted-foreground">
              {LOCATIES.length} locaties · {CATALOGUS_ITEMS.length}{' '}
              catalogusitems
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
