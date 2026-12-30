import { AdminCommunity } from '@/components/community/admin-community'
import { AdminGame } from '@/components/community/admin-game'
import { AdminLive } from '@/components/community/admin-live'
import { AdminSubscribers } from '@/components/community/admin-subscribers'

export default function StudioCommunityPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-4 py-6 lg:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-4xl uppercase leading-none tracking-wide">Community beheren</h1>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Keur ideeën goed, zet ze op de bingokaart en vink af wat je live haalt. Kijkers zien alles direct.
        </p>
      </header>
      <AdminLive />
      <AdminSubscribers />
      <AdminCommunity />
      <AdminGame />
    </main>
  )
}
