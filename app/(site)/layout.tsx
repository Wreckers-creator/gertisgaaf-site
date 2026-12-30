import Image from 'next/image'
import Link from 'next/link'
import { AnnouncementBar } from '@/components/community/announcement-bar'
import { CopyGuard } from '@/components/community/copy-guard'
import { LivePill } from '@/components/community/live'
import { NotifyBell } from '@/components/community/notify-bell'
import { BottomNav, DesktopNav } from '@/components/community/site-nav'

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CopyGuard />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex min-h-11 shrink-0 items-center" aria-label="GertisGaaf home">
            <Image src="/images/gertisgaaf-logo.png" alt="" width={1426} height={493} priority className="h-9 w-auto" />
          </Link>
          <DesktopNav />
          <div className="flex items-center gap-2">
            <LivePill />
            <NotifyBell variant="icon" />
          </div>
        </div>
      </header>
      <AnnouncementBar />

      <main className="min-h-dvh pb-24 lg:pb-0">{children}</main>

      <footer className="mx-auto hidden max-w-6xl justify-end px-4 pb-8 text-xs text-muted-foreground lg:flex">
        <Link href="/studio" className="flex min-h-11 items-center underline-offset-4 hover:underline">
          Studio
        </Link>
      </footer>

      <BottomNav />
    </>
  )
}
