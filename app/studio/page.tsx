import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, BarChart3, Lightbulb, Map as MapIcon, MessageCircleQuestion } from 'lucide-react'
import { AdminAnnouncement, AdminIdeasToggle, AdminNextStream } from '@/components/community/admin-push'
import { AdminChaos } from '@/components/community/admin-chaos'
import { AdminLobby } from '@/components/community/admin-lobby'
import { AdminShoutouts } from '@/components/community/admin-shoutouts'

const TOOLS = [
  { href: '/studio/vragen', label: 'Vragen', text: 'Stel de community een open vraag', Icon: MessageCircleQuestion },
  { href: '/studio/polls', label: 'Polls', text: 'Laat kijkers live kiezen', Icon: BarChart3 },
  { href: '/studio/community', label: 'Community', text: 'Ideeën, bingo, live en meldingen', Icon: Lightbulb },
  { href: '/studio/kaart', label: 'GTA 6 kaart', text: 'Plekken op de kaart zetten', Icon: MapIcon },
]

export default function StudioPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-6 lg:py-10">
      <header className="flex items-center gap-4">
        <Image
          src="/images/gert-avatar.jpg"
          alt=""
          width={256}
          height={256}
          priority
          className="glow-ring size-14 shrink-0 rounded-full"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-display text-4xl uppercase leading-none tracking-wide">Community studio</h1>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            Alles wat je met en voor de community doet. Kijkers zien het direct.
          </p>
        </div>
      </header>

      <nav aria-label="Community tools" className="flex flex-col gap-2">
        {TOOLS.map(({ href, label, text, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-16 items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3 transition-colors hover:border-primary"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-bold">{label}</span>
              <span className="text-sm text-muted-foreground">{text}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </nav>

      <AdminLobby />
      <AdminChaos />
      <AdminNextStream />
      <AdminShoutouts />
      <AdminAnnouncement />
      <AdminIdeasToggle />
    </main>
  )
}
