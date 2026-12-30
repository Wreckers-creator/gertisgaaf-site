import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { HallPanel } from '@/components/community/community-page'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { SubNav } from '@/components/community/sub-nav'
import { getPublicState } from '@/lib/community'
import { SUB_NAV } from '@/lib/nav'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = pageMetadata(
  '/ranglijst/eregalerij',
  'Eregalerij',
  'De challenges die we live hebben gedaan, en wie ze bedacht heeft.',
)

export default async function EregalerijPage() {
  const initial = await getPublicState().catch(() => undefined)
  return (
    <PageShell>
      <PageIntro title="Ranglijst">Alle challenges van kijkers die we live hebben gehaald.</PageIntro>
      <SubNav label="Ranglijst" items={SUB_NAV.ranglijst} />
      <HallPanel initial={initial} />
    </PageShell>
  )
}
