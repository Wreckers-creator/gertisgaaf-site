import type { Metadata } from 'next'
import Image from 'next/image'
import { LoginForm } from '@/components/login-form'

export const metadata: Metadata = {
  title: 'Inloggen – GertisGaaf Studio',
  robots: { index: false, follow: false },
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/studio'

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Image
            src="/images/gert-avatar.jpg"
            alt=""
            width={160}
            height={160}
            priority
            className="glow-ring size-20 rounded-full"
          />
          <h1 className="font-display text-3xl uppercase tracking-wide">Studio</h1>
          <p className="text-sm text-muted-foreground">Alleen voor GertisGaaf.</p>
        </div>
        <LoginForm next={safeNext} />
        <a href="/" className="text-center text-sm text-muted-foreground underline-offset-4 hover:underline">
          Terug naar de community
        </a>
      </div>
    </main>
  )
}
