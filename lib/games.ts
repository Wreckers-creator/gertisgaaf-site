export const GAME_IDS = ['bobcat', 'stack', 'crush'] as const
export type GameId = (typeof GAME_IDS)[number]

export const GAMES: Record<GameId, { label: string; href: string; unit: [string, string] }> = {
  bobcat: { label: 'Bobcat Jacht', href: '/spelen', unit: ['punt', 'punten'] },
  stack: { label: 'Stack It', href: '/spelen/stack-it', unit: ['laag', 'lagen'] },
  crush: { label: 'Gaaf Crush', href: '/spelen/gaaf-crush', unit: ['level', 'levels'] },
}

export const WEEKLY_GAMES: readonly GameId[] = ['bobcat', 'stack']
export const isWeeklyGame = (game: GameId) => WEEKLY_GAMES.includes(game)

export const isGameId = (v: unknown): v is GameId => typeof v === 'string' && (GAME_IDS as readonly string[]).includes(v)

export const scoreLabel = (game: GameId, n: number) => `${n} ${GAMES[game].unit[n === 1 ? 0 : 1]}`
