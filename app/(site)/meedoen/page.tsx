import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { SubmitPanel } from '@/components/community/community-page'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { getPublicState } from '@/lib/community'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = pageMetadata(
  '/meedoen',
  'Bedenk een challenge',
  'Bedenk een challenge voor de stream van GertisGaaf. De beste ideeën komen op de bingokaart en doen we live.',
)

export default async function MeedoenPage() {
  const initial = await getPublicState().catch(() => undefined)
  return (
    <PageShell>
      <PageIntro title="Doe mee">
        Stuur je clip, meme of idee in. Maximaal 2 inzendingen per stream per
        persoon. Luuk keurt elke inzending eerst goed voordat deze zichtbaar
        wordt.
      </PageIntro>
      <SubmitPanel id="meedoen" title="Doe mee" intro="Stuur je clip, meme of idee in. Maximaal 2 inzendingen per stream per persoon. Luuk keurt elke inzending eerst goed." initial={initial} />
    </PageShell>
  )
}
