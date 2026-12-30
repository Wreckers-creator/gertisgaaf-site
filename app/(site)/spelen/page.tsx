import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { BobcatGame } from '@/components/community/bobcat-game'
import { GameFrame } from '@/components/community/game-frame'
import { GameTop } from '@/components/community/game-top'
import { HeistPromo } from '@/components/heist/heist-promo'
import { PageIntro, PageShell, SplitLayout } from '@/components/community/page-intro'
import { SubNav } from '@/components/community/sub-nav'
import { SUB_NAV } from '@/lib/nav'

export const metadata: Metadata = pageMetadata(
  '/spelen',
  'Gratis minigames',
  'Speel gratis Bobcat Jacht, Stack It en Gaaf Crush in je browser en pak een plek in de top 10 van de GertisGaaf community.',
)

export default function SpelenPage() {
  return (
    <PageShell wide>
      <PageIntro title="Spelen">Even wachten tot we live gaan? Jaag op bobcats en pak een plek in de top 10.</PageIntro>
      <SubNav label="Spelen" items={SUB_NAV.spelen} />
      <SplitLayout
        before={<HeistPromo />}
        main={
          <GameFrame>
            <BobcatGame />
          </GameFrame>
        }
        side={<GameTop game="bobcat" />}
      />
    </PageShell>
  )
}
