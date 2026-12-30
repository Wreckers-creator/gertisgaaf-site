import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { ChevronRight, HandHeart, Sparkles } from 'lucide-react'
import { BellPromo } from '@/components/community/bell-promo'; import { DiscordSection } from '@/components/community/socials'; import { SpotifyBlock } from '@/components/community/spotify-block'
import { ChaosButton } from '@/components/community/chaos-button'
import { Hero } from '@/components/community/hero'
import { GoatOfWeek } from '@/components/community/goat-of-week'
import { KaartPromo } from '@/components/community/kaart-promo'
import { LobbyCard } from '@/components/community/lobby-card'
import { NextStreamCard } from '@/components/community/next-stream-card'
import { PlayerOfWeek } from '@/components/community/player-of-week'
import { ShoutoutWall } from '@/components/community/shoutout-wall'
import { NAV_ITEMS } from '@/lib/nav'
import { SAME_AS, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'

const HOME_TITLE = 'GertisGaaf – Officiële site van de stream-community'

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  alternates: { canonical: '/' },
  openGraph: { title: HOME_TITLE, url: '/' },
  twitter: { title: HOME_TITLE },
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'GertisGaaf',
      alternateName: [SITE_NAME, 'Gert is Gaaf', 'GertisGaafTV'],
      description: SITE_DESCRIPTION,
      inLanguage: 'nl-NL',
      publisher: { '@id': `${SITE_URL}/#creator` },
    },
    {
      '@type': 'Person',
      '@id': `${SITE_URL}/#creator`,
      name: 'GertisGaaf',
      alternateName: 'GertisGaafTV',
      url: SITE_URL,
      image: `${SITE_URL}/images/gert-avatar.jpg`,
      jobTitle: 'Streamer',
      sameAs: SAME_AS,
    },
    {
      '@type': 'ItemList',
      '@id': `${SITE_URL}/#sections`,
      name: 'Wat kun je hier doen?',
      itemListElement: NAV_ITEMS.filter((i) => i.href !== '/').map((item, index) => ({
        '@type': 'SiteNavigationElement',
        position: index + 1,
        name: item.label,
        description: item.description,
        url: `${SITE_URL}${item.href}`,
      })),
    },
  ],
}

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
      />
      <Hero />
      <div className="home-grid mx-auto flex max-w-2xl flex-col gap-4 px-5 pt-8 lg:grid lg:max-w-6xl lg:grid-flow-row-dense lg:grid-cols-12 lg:items-start lg:gap-x-8 lg:gap-y-6 lg:px-8 lg:pt-12">
        <LobbyCard />
        <ChaosButton />
        <NextStreamCard />
        <PlayerOfWeek />
        <Suspense fallback={null}>
          <GoatOfWeek />
        </Suspense>
        <KaartPromo />
        <BellPromo /> <div className="lg:col-span-12"><DiscordSection compact /></div>
      <nav aria-labelledby="overview-title" className="flex flex-col gap-4 pb-8 pt-6 lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:pb-16 lg:pt-6">
        <div className="flex flex-col gap-1">
          <h2 id="overview-title" className="font-display text-4xl uppercase leading-none tracking-wide">
            Wat kun je hier doen?
          </h2>
          <p className="text-pretty leading-relaxed text-muted-foreground">Kies waar je zin in hebt.</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
          {NAV_ITEMS.filter((i) => i.href !== '/').map(({ href, label, icon: Icon, description }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex h-full min-h-32 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary active:scale-[0.98]"
              >
                <span className="flex items-center justify-between">
                  <Icon className="size-6 text-primary" aria-hidden />
                  <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-display text-2xl uppercase leading-none tracking-wide">{label}</span>
                  <span className="text-pretty text-sm leading-snug text-muted-foreground">{description}</span>
                </span>
              </Link>
            </li>
          ))}
          <li className="col-span-2 lg:col-span-3">
            <Link
              href="/volgen/doneren"
              className="flex items-center gap-4 rounded-2xl border border-accent/50 bg-card p-4 transition-colors hover:border-accent active:scale-[0.98]"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <HandHeart className="size-6" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-display text-2xl uppercase leading-none tracking-wide">Doneren</span>
                <span className="flex items-start gap-1.5 text-pretty text-sm leading-snug text-muted-foreground">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  Kom live in beeld met een vette animatie.
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        </ul>
      </nav>
      <ShoutoutWall /> <SpotifyBlock />
      </div>
    </>
  )
}
