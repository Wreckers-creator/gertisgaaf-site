const STEPS = [
  ['Bedenk', 'Stuur een challenge voor elke game of een bingo-opdracht in. Hoe gekker, hoe beter.'],
  ['Wij kiezen', 'Alleen wij zien de ingestuurde ideeën en kiezen de beste uit.'],
  ['Kijk live', 'Gekozen ideeën komen op de bingokaart. We vinken ze live af op stream.'],
  ['BINGO', 'Rij vol? Dan wordt de opdracht onthuld en moeten we hem doen.'],
] as const

export function HowItWorks() {
  return (
    <section aria-labelledby="hoe-title" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 lg:py-16">
      <h2 id="hoe-title" className="text-balance font-display text-4xl uppercase leading-none tracking-wide sm:text-5xl">
        Zo werkt het
      </h2>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="step-card flex gap-4 rounded-2xl border border-border bg-card p-5 lg:flex-col">
            <span aria-hidden className="w-8 shrink-0 font-display text-5xl leading-none text-primary neon">
              {i + 1}
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-2xl uppercase leading-none tracking-wide">{title}</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
