import { CATEGORIE, type CategorieId } from '@/lib/kaart/locaties'
import { cn } from '@/lib/utils'

export function CategorieIcoon({ id, className }: { id: CategorieId; className?: string }) {
  const Icon = CATEGORIE[id].icon
  return (
    <span
      className={cn(
        'kaart-swatch flex size-8 shrink-0 items-center justify-center rounded-lg',
        `kaart-kleur-${id}`,
        className,
      )}
      aria-hidden
    >
      <Icon className="size-4" />
    </span>
  )
}

export function Voortgang({ waarde, totaal, kleur }: { waarde: number; totaal: number; kleur?: CategorieId }) {
  const pct = totaal ? Math.round((waarde / totaal) * 100) : 0
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={totaal}
      aria-valuenow={waarde}
      aria-label={`${waarde} van ${totaal} gevonden`}
    >
      <div
        className={cn('kaart-bar-fill h-full rounded-full transition-[width] duration-300', kleur && `kaart-kleur-${kleur}`)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
