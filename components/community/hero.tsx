import Image from 'next/image'
import Link from 'next/link'

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden border-b-4 border-primary">
      <Image
        src="/images/vice-city-hero.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="hero-pan -z-20 object-cover object-center"
      />
      <div aria-hidden className="hero-shade absolute inset-0 -z-10" />

      <div className="mx-auto flex min-h-[62dvh] max-w-6xl flex-col items-center justify-end gap-5 px-4 pb-10 pt-12 text-center lg:grid lg:min-h-[34rem] lg:grid-cols-[minmax(0,1fr)_auto] lg:content-center lg:items-center lg:gap-x-16 lg:gap-y-6 lg:px-8 lg:py-20 lg:text-left">
        <Image
          src="/images/gert-avatar.jpg"
          alt="GertisGaaf met headset, paarse hoodie en geschrokken gezicht"
          width={512}
          height={512}
          priority
          className="reveal glow-ring size-40 rounded-full object-cover sm:size-48 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:size-80"
          style={{ '--d': '0ms' } as React.CSSProperties}
        />
        <h1
          id="hero-title"
          className="reveal text-balance font-display text-5xl uppercase leading-none tracking-wide text-accent sm:text-6xl lg:col-start-1 lg:row-start-1 lg:text-8xl lg:leading-[0.9]"
          style={{ '--d': '120ms' } as React.CSSProperties}
        >
          <span className="mb-2 block font-sans text-sm font-bold tracking-[0.3em] text-foreground lg:mb-4 lg:text-base">GertisGaaf</span>
          Jullie bepalen de chaos
        </h1>
        <p
          className="reveal max-w-md text-pretty leading-relaxed lg:col-start-1 lg:row-start-2 lg:max-w-lg lg:text-xl"
          style={{ '--d': '240ms' } as React.CSSProperties}
        >
          Bedenk challenges, stem op de polls en kijk in de livestreams hoe we ze samen afvinken.
        </p>
        <Link
          href="/meedoen"
          className="reveal cta-glow flex min-h-13 w-full items-center justify-center rounded-xl bg-primary px-8 text-lg font-bold text-primary-foreground transition-transform hover:brightness-110 active:scale-[0.98] sm:w-auto lg:col-start-1 lg:row-start-3 lg:justify-self-start lg:px-10"
          style={{ '--d': '360ms' } as React.CSSProperties}
        >
          Doe mee
        </Link>
      </div>
    </section>
  )
}
