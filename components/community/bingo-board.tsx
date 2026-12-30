'use client'

import Image from 'next/image'
import { cn } from '@/lib/utils'
import type { Cell } from '@/lib/community'

const FREE_POSITION = 12
const LETTERS = ['B', 'I', 'N', 'G', 'O']

type Props = {
  cells: (Cell | null)[]
  lines: number[][]
  selected?: number | null
  onSelect?: (position: number) => void
  size?: 'default' | 'overlay'
}

export function BingoBoard({ cells, lines, selected, onSelect, size = 'default' }: Props) {
  const inLine = new Set(lines.flat())

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-5 gap-1.5" aria-hidden>
        {LETTERS.map((l) => (
          <span key={l} className="neon text-center font-display text-2xl leading-none text-primary sm:text-3xl">
            {l}
          </span>
        ))}
      </div>
      <ol className="grid grid-cols-5 gap-1.5" aria-label="Bingokaart">
        {Array.from({ length: 25 }, (_, position) => {
          const cell = cells[position]
          const isFree = position === FREE_POSITION
          const glowing = inLine.has(position)
          const isSelected = selected === position
          const label = cell
            ? `${cell.text}${cell.byName ? `, bedacht door ${cell.byName}` : ''}${cell.done ? ', gehaald' : ', nog niet gehaald'}`
            : 'Leeg vak'

          const content = (
            <>
              {isFree ? (
                <Image
                  src="/images/gert-avatar.jpg"
                  alt=""
                  width={96}
                  height={96}
                  className="size-9 rounded-full sm:size-12"
                />
              ) : cell ? (
                <span
                  className={cn(
                    'line-clamp-4 text-balance font-bold leading-tight',
                    size === 'overlay' ? 'text-sm' : 'text-[10px] sm:text-xs',
                  )}
                >
                  {cell.text}
                </span>
              ) : (
                <span className="font-display text-xl text-border">?</span>
              )}
              {cell?.done && !isFree && (
                <span aria-hidden className="stamp absolute inset-0 grid place-items-center">
                  <span className="-rotate-12 rounded-sm border-2 border-accent px-1 font-display text-xs uppercase tracking-wider text-accent sm:text-sm">
                    Gehaald
                  </span>
                </span>
              )}
            </>
          )

          const className = cn(
            'relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border-2 p-1 text-center transition-colors',
            cell?.done ? 'border-accent/70 bg-accent/15 text-foreground/60' : 'border-border bg-card text-foreground',
            isFree && 'border-primary bg-primary/15',
            glowing && 'cell-glow border-primary',
            isSelected && 'ring-2 ring-teal ring-offset-2 ring-offset-background',
          )

          return (
            <li key={position} className="flex">
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(position)}
                  aria-label={label}
                  aria-pressed={isSelected}
                  className={className}
                >
                  {content}
                </button>
              ) : (
                <div className={className} aria-label={label} role="img">
                  {content}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
