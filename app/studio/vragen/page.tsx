import { AdminQuestions } from '@/components/community/admin-push'

export default function StudioVragenPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-6 lg:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-4xl uppercase leading-none tracking-wide">Vragen</h1>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Stel een open vraag. Kijkers antwoorden op Stemmen. Alleen jij ziet de antwoorden, tenzij je er een uitlicht.
        </p>
      </header>
      <AdminQuestions />
    </main>
  )
}
