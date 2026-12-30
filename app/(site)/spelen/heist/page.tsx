import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { HeistGame } from '@/components/heist/heist-game'
import { GameFrame } from '@/components/community/game-frame'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { SubNav } from '@/components/community/sub-nav'
import { SUB_NAV } from '@/lib/nav'

export const metadata: Metadata = pageMetadata(
  '/spelen/heist',
  'Gaafstad: The Heist',
  'Speel gratis Gaafstad: The Heist. Overval vier locaties, kraak kluizen, ontwijk bewakers en ontsnap op tijd met je buit.',
)

export default function HeistPage() {
  return (
    <PageShell>
      <PageIntro title="Spelen">Pak de buit, ontwijk de bewakers en ontsnap op tijd.</PageIntro>
      <SubNav label="Spelen" items={SUB_NAV.spelen} />
      <GameFrame>
        <HeistGame />
      </GameFrame>
    </PageShell>
  )
}
