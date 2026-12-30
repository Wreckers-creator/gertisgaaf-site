import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { SocialCards } from '@/components/community/live'; import { DiscordSection } from '@/components/community/socials'
import { NotifyBell } from '@/components/community/notify-bell'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { SubNav } from '@/components/community/sub-nav'
import { SUB_NAV } from '@/lib/nav'

export const metadata: Metadata = pageMetadata(
  '/volgen',
  'Volg GertisGaaf',
  'Volg GertisGaaf op Twitch, YouTube, TikTok en Instagram, en krijg een melding als we live gaan.',
)

export default function VolgenPage() {
  return (
    <PageShell>
      <PageIntro title="Volgen">Zie waar we live zijn en mis nooit meer een stream.</PageIntro>
      <SubNav label="Volgen" items={SUB_NAV.volgen} />
      <div className="flex flex-col gap-4">
        <NotifyBell />
        <DiscordSection /> <SocialCards />
      </div>
    </PageShell>
  )
}
