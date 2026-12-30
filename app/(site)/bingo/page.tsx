import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { BingoPanel } from '@/components/community/community-page'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { getPublicState } from '@/lib/community'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = pageMetadata(
  '/bingo',
  'Stream-bingo',
  'Volg de bingokaart van GertisGaaf live mee. Zie welke challenges we tijdens de stream afvinken.',
)

export default async function BingoPage() {
  const initial = await getPublicState().catch(() => undefined)
  return (
    <PageShell>
      <PageIntro title="Bingo">We vinken de vakken live af. Rij vol? Dan wordt de opdracht onthuld.</PageIntro>
      <BingoPanel initial={initial} />
    </PageShell>
  )
}
