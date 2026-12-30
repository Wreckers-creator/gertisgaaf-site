import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { GameFrame } from '@/components/community/game-frame'
import { GameTop } from '@/components/community/game-top'
import { PageIntro, PageShell, SplitLayout } from '@/components/community/page-intro'
import { StackGame } from '@/components/community/stack-game'
import { SubNav } from '@/components/community/sub-nav'
import { SUB_NAV } from '@/lib/nav'

export const metadata: Metadata = pageMetadata(
  '/spelen/stack-it',
  'Stack It',
  'Speel gratis Stack It: bouw de hoogste toren in je browser en kom in de top 10 van de GertisGaaf community.',
)

export default function StackItPage() {
  return (
    <PageShell wide>
      <PageIntro title="Spelen">Bouw de hoogste toren en pak een plek in de top 10.</PageIntro>
      <SubNav label="Spelen" items={SUB_NAV.spelen} />
      <SplitLayout
        main={
          <GameFrame>
            <StackGame />
          </GameFrame>
        }
        side={<GameTop game="stack" />}
      />
    </PageShell>
  )
}
