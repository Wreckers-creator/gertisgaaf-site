import { AdminMap } from '@/components/community/admin-map'

export default function StudioKaartPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-6 lg:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-4xl uppercase leading-none tracking-wide">GTA 6 kaart</h1>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Tik op de kaart, kies wat er is en sla op. Kijkers zien de plek meteen.
        </p>
      </header>
      <AdminMap />
    </main>
  )
}
