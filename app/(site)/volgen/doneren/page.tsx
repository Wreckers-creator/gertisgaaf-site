import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { DonateSection } from '@/components/community/socials'
import { SubNav } from '@/components/community/sub-nav'
import { SUB_NAV } from '@/lib/nav'

export const metadata: Metadata = pageMetadata(
  '/volgen/doneren',
  'Doneren',
  'Steun de stream van GertisGaaf met een donatie en kom live in beeld met een animatie.',
)

export default function DonerenPage() {
  return (
    <PageShell>
      <PageIntro title="Volgen">Steun de stream en help ons aan nog meer chaos.</PageIntro>
      <SubNav label="Volgen" items={SUB_NAV.volgen} />
      <DonateSection />
    </PageShell>
  )
}
