export function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 pb-8 pt-10 lg:pt-16">
      <h1 className="text-balance font-display text-6xl uppercase leading-[0.9] tracking-wide sm:text-7xl">{title}</h1>
      <p className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">{children}</p>
    </div>
  )
}

export function PageShell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto flex max-w-2xl flex-col px-5 pb-16 lg:pb-24 ${wide ? 'lg:max-w-6xl lg:px-8' : 'lg:max-w-3xl'}`}>
      {children}
    </div>
  )
}

export function SplitLayout({
  before,
  main,
  side,
}: {
  before?: React.ReactNode
  main: React.ReactNode
  side: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-10">
      {before && <div className="flex flex-col gap-6 lg:col-start-2 lg:row-start-2">{before}</div>}
      <div className="flex flex-col gap-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">{main}</div>
      <div className="flex flex-col gap-6 lg:col-start-2 lg:row-start-1">{side}</div>
    </div>
  )
}
