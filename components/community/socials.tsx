import { ArrowUpRight, Heart, Sparkles } from 'lucide-react'

export const DISCORD_URL = 'https://discord.gg/AFqCrefRhU'; export const DONATE_URL = 'https://www.tipeeestream.com/thegertisgaaf/donation'

export const SOCIALS = [
  {
    id: 'twitch',
    label: 'Twitch',
    handle: '@gertisgaaftv',
    href: 'https://www.twitch.tv/gertisgaaftv',
    tagline: 'Hier gebeurt de chaos',
    description: 'Kijk live mee. Hier gebeurt de chaos en loopt de bingo.',
    accent: '#9146FF',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: '@gertisgaaf',
    href: 'https://www.youtube.com/@gertisgaaf?sub_confirmation=1',
    tagline: 'Video’s & streams',
    description: 'Alle video’s, highlights en Shorts. Zet de bel aan.',
    accent: '#FF0033',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@gertisgaaf.yt',
    href: 'https://www.instagram.com/gertisgaaf.yt',
    tagline: 'Kijkjes achter de schermen',
    description: 'Korte clips, foto’s en updates van de streams.',
    accent: '#E1306C',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    handle: '@gertisgaaf',
    href: 'https://www.tiktok.com/@gertisgaaf',
    tagline: 'Shorts & memes',
    description: 'De beste momenten, kort en scherp.',
    accent: '#25F4EE',
  },
{ id: 'discord', label: 'Discord', handle: 'GertisGaaf Community', href: DISCORD_URL, tagline: 'Customs, giveaways en live-meldingen', description: 'Word lid van de GertisGaaf Community Discord! Speel mee met Fortnite customs via Yunite, krijg een melding als we live gaan, doe mee met giveaways en chat met de community.', accent: '#5865F2' }] as const

export function BrandIcon({ id, className = 'size-6' }: { id: (typeof SOCIALS)[number]['id']; className?: string }) {
  switch (id) { case 'discord': return (<svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.007.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029ZM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"/></svg>)
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-5.143l-3 3v-3H6.857V1.714h13.714Z" />
        </svg>
      )
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      )
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
        </svg>
      )
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
        </svg>
      )
  }
}

export function DiscordSection({ compact = false }: { compact?: boolean }) { return (<section aria-labelledby="discord-title" className="flex flex-col gap-4 rounded-3xl border border-[#5865F2]/50 bg-card p-6 sm:p-8"><h2 id="discord-title" className="flex items-center gap-3 text-2xl font-bold sm:text-3xl"><BrandIcon id="discord" className="size-8 text-[#5865F2]" /> Discord-community</h2><p className="leading-relaxed text-muted-foreground">{compact ? 'Doe mee in onze Discord: customs, giveaways en live-meldingen.' : 'Word lid van de GertisGaaf Community Discord! Speel mee met Fortnite customs via Yunite, krijg een melding als we live gaan, doe mee met giveaways en chat met de community.'}</p><div><a href={DISCORD_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865F2] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">Join de Discord! <ArrowUpRight className="h-4 w-4" aria-hidden /></a></div></section>) } export function DonateSection() {
  return (
    <section aria-labelledby="doneren-title" className="rounded-3xl border bg-card p-6 sm:p-8">
      <h2 id="doneren-title" className="text-2xl font-bold sm:text-3xl">
        Steun de stream
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Vind je de streams leuk? Een donatie helpt om de stream en de site
        te blijven maken. Doneren is helemaal vrijwillig.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a
          href={DONATE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-110"
        >
          <Heart className="h-4 w-4" aria-hidden />
          Doneer via TipeeeStream
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          Elke euro gaat naar de stream
        </span>
      </div>
    </section>
  )
}
