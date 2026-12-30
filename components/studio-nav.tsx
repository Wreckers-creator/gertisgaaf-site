'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/studio', label: 'Overzicht' },
  { href: '/studio/vragen', label: 'Vragen' },
  { href: '/studio/polls', label: 'Polls' },
  { href: '/studio/community', label: 'Community' },
  { href: '/', label: 'Publieke pagina' },
]

export function StudioNav() {
  const pathname = usePathname()

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.assign('/')
  }

  return (
    <nav aria-label="Studio" className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-2 py-2">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={pathname === l.href ? 'page' : undefined}
            className={cn(
              'flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-bold transition-colors',
              pathname === l.href ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {l.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={logout}
          className="ml-auto flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-bold text-muted-foreground hover:text-foreground"
        >
          <LogOut className="size-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">Uitloggen</span>
        </button>
      </div>
    </nav>
  )
}
