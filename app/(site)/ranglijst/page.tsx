import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { TopPanel } from '@/components/community/community-page'
import { GameTop } from '@/components/community/game-top'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { SubNav } from '@/components/community/sub-nav'
import { getPublicState } from '@/lib/community'
import { SUB_NAV } from '@/lib/nav'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = pageMetadata(
  '/ranglijst',
  'Ranglijst',
  'Zie wie de beste challenges bedenkt voor de stream van GertisGaaf.',
)

export default async function RanglijstPage() {
  const initial = await getPublicState().catch(() => undefined)
  return (
    <PageShell wide>
      <PageIntro title="Ranglijst">Wie bedenkt de beste chaos? Hier staan de toppers.</PageIntro>
      <SubNav label="Ranglijst" items={SUB_NAV.ranglijst} />
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
        <TopPanel initial={initial} />
        <GameTop showPlayLink />
      </div>
    </PageShell>
  )
}
