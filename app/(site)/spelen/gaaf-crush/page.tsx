import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { CrushGame } from '@/components/community/crush-game'
import { GameFrame } from '@/components/community/game-frame'
import { GameTop } from '@/components/community/game-top'
import { PageIntro, PageShell, SplitLayout } from '@/components/community/page-intro'
import { SubNav } from '@/components/community/sub-nav'
import { SUB_NAV } from '@/lib/nav'

export const metadata: Metadata = pageMetadata(
  '/spelen/gaaf-crush',
  'Gaaf Crush',
  'Speel gratis Gaaf Crush: 2500 match-3 levels die steeds moeilijker worden. Wie komt het verst in de GertisGaaf community?',
)

export default function GaafCrushPage() {
  return (
    <PageShell wide>
      <PageIntro title="Spelen">2500 levels. Elk level een beetje moeilijker. Hoe ver kom jij?</PageIntro>
      <SubNav label="Spelen" items={SUB_NAV.spelen} />
      <SplitLayout
        main={
          <GameFrame>
            <CrushGame />
          </GameFrame>
        }
        side={<GameTop game="crush" />}
      />
    </PageShell>
  )
}
