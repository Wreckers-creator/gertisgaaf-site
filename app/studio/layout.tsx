import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { StudioNav } from '@/components/studio-nav'
import { isSessionValid, SESSION_COOKIE } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'GertisGaaf Studio',
  robots: { index: false, follow: false },
}

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!(await isSessionValid(token))) redirect('/login?next=/studio')

  return (
    <>
      <StudioNav />
      {children}
    </>
  )
}
