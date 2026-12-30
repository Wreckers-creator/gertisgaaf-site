import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { PollPanel } from '@/components/community/community-page'
import { PageIntro, PageShell } from '@/components/community/page-intro'
import { QuestionCard } from '@/components/community/question-card'

export const metadata: Metadata = pageMetadata(
  '/stemmen',
  'Live polls',
  'Stem live mee tijdens de stream van GertisGaaf en beslis wat we gaan doen.',
)

export default function StemmenPage() {
  return (
    <PageShell>
      <PageIntro title="Stemmen">Tijdens de stream gooien we hier vragen neer. Jij beslist.</PageIntro>
      <QuestionCard />
      <PollPanel />
    </PageShell>
  )
}
