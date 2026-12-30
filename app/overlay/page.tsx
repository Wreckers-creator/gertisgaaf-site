'use client'

import { BingoBoard } from '@/components/community/bingo-board'
import { useCommunity } from '@/components/community/use-community'

export default function OverlayPage() {
  const { data } = useCommunity()
  const card = data?.card

  if (!card) return null

  return (
    <main className="flex min-h-dvh items-start p-4">
      <div className="flex w-full max-w-md flex-col gap-3 rounded-2xl border-2 border-primary bg-background/90 p-4">
        <p className="font-display text-2xl uppercase tracking-wide">{card.title}</p>
        <BingoBoard cells={card.cells} lines={card.lines} size="overlay" />
        {card.bingoAt && (
          <div className="bingo-win rounded-lg border-2 border-accent bg-accent/15 p-3 text-center">
            <p className="font-display text-4xl uppercase text-accent">Bingo!</p>
            {card.rewardText && <p className="text-lg font-bold">{card.rewardText}</p>}
          </div>
        )}
      </div>
    </main>
  )
}
