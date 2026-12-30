import { AdminPolls } from '@/components/community/admin-polls'

export default function StudioPollsPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-6 lg:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-4xl uppercase leading-none tracking-wide">Polls</h1>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Stel een vraag met jouw opties. Kijkers stemmen op de community-pagina en je ziet de uitslag live.
        </p>
      </header>
      <AdminPolls />
    </main>
  )
}
