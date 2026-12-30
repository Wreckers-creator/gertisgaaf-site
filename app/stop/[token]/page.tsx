import type { Metadata } from 'next'
import { UnsubscribeCard } from '@/components/community/unsubscribe-card'

export const metadata: Metadata = {
  title: 'Meldingen uitzetten – GertisGaaf',
  robots: { index: false },
}

export default async function StopPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <UnsubscribeCard token={token} />
    </main>
  )
}
