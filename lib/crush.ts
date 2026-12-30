export const LEVEL_COUNT = 2500
export const FREE_LEVELS = 3

/** Levels unlock one at a time; the free levels may have been played before the bell was on, so level 4 can be the first save. */
export function canSaveLevel(level: number, savedBest: number) {
  return level > savedBest && level <= Math.max(savedBest, FREE_LEVELS) + 1 && level <= LEVEL_COUNT
}
export const SIZE = 8
export const CELLS = SIZE * SIZE

export type Special = 'row' | 'col' | 'bomb' | null
export type Tile = { id: number; kind: number; special: Special; hp?: number; locked?: boolean; timer?: number }
export type Board = (Tile | null)[]

export type Feature = 'crate' | 'lock' | 'timer'

export type Tier = 'easy' | 'normal' | 'hard' | 'super'

export function tierOf(n: number): Tier {
  if (n < 10) return 'normal'
  if (n % 50 === 0) return 'super'
  const p = n % 10
  if (p === 0 || p === 5) return 'hard'
  if (p === 1 || p === 6) return 'easy'
  return 'normal'
}

const TIER_TUNING: Record<Tier, { moves: number; obstacles: number; target: number }> = {
  easy: { moves: 2, obstacles: 0.8, target: 0.9 },
  normal: { moves: 0, obstacles: 1, target: 1 },
  hard: { moves: -2, obstacles: 1.2, target: 1.1 },
  super: { moves: -3, obstacles: 1.35, target: 1.2 },
}

export type Level = {
  n: number
  tier: Tier
  kinds: number
  moves: number
  target: number
  ice: number[]
  crates: { index: number; hp: number }[]
  locks: number[]
  timers: number[]
  timerStart: number
  timerSpawn: number
  timerMax: number
  intro: Feature | null
  collect: { kind: number; count: number }[]
  specials: number
  drops: number
}

export const GOAL_START = { collect: 5, drops: 12, specials: 22 }

export type GoalCount = { collected: number[]; specials: number; drops: number }

export const emptyGoalCount = (): GoalCount => ({ collected: [0, 0, 0, 0, 0], specials: 0, drops: 0 })

export const goalsDone = (level: Level, count: GoalCount) =>
  level.collect.every((g) => count.collected[g.kind] >= g.count) && count.specials >= level.specials && count.drops >= level.drops

const BOMB_KIND = -1
export const CRATE_KIND = -2
export const DROP_KIND = -3
const MAX_DROPS_ON_BOARD = 2
const DROP_SPAWN_CHANCE = 0.2

export const FEATURE_START: Record<Feature, number> = { crate: 8, lock: 16, timer: 30 }
const ALWAYS_FOR = 12

function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round50 = (v: number) => Math.round(v / 50) * 50

export function levelConfig(n: number): Level {
  const level = Math.min(Math.max(1, Math.floor(n)), LEVEL_COUNT)
  const d = (level - 1) / (LEVEL_COUNT - 1)
  const rand = seeded(level * 7919)
  const kinds = 5
  const tier = tierOf(level)
  const tune = TIER_TUNING[tier]
  const target = round50((700 + 2000 * Math.pow(d, 0.8) + Math.min(level, 50) * 6) * tune.target)
  const doubleShare = Math.min(0.85, Math.max(0, (level - 25) / 1500))

  const spots = Array.from({ length: CELLS }, (_, i) => i)
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[spots[i], spots[j]] = [spots[j], spots[i]]
  }

  const has = (f: Feature, chance: number) => level >= FEATURE_START[f] && (level < FEATURE_START[f] + ALWAYS_FOR || rand() < chance)
  const withCrates = has('crate', 0.6)
  const withLocks = has('lock', 0.5)
  const withTimers = has('timer', 0.35)

  const scale = (v: number, max: number) => Math.min(max, Math.max(1, Math.round(v * tune.obstacles)))
  const crateCount = withCrates ? scale(3 + Math.floor(9 * Math.pow(d, 0.6)), 14) : 0
  const lockCount = withLocks ? scale(2 + Math.floor(8 * Math.pow(d, 0.6)), 12) : 0
  const timerCount = withTimers ? Math.min(3, 1 + Math.floor(d * 3) + (tier === 'super' ? 1 : 0)) : 0

  const baseIce = scale(6 + Math.floor(Math.min(level, 40) / 4) + Math.floor(28 * Math.pow(d, 0.7)), 48)
  const iceCount = Math.max(0, baseIce - crateCount - lockCount)

  let cursor = 0
  const take = (k: number) => {
    const out = spots.slice(cursor, cursor + k)
    cursor += k
    return out
  }

  const ice = Array<number>(CELLS).fill(0)
  for (const i of take(iceCount)) ice[i] = rand() < doubleShare ? 2 : 1
  const strongShare = Math.min(0.7, Math.max(0, (level - 30) / 1200))
  const crates = take(crateCount).map((index) => ({ index, hp: rand() < strongShare ? 2 : 1 }))
  const locks = take(lockCount)
  const timers = take(timerCount)

  const goalRoll = rand()
  type Goal = 'collect' | 'drops' | 'specials' | null
  const firstOf = (start: number, span: number) => level >= start && level < start + span
  let goal: Goal = firstOf(GOAL_START.specials, 2)
    ? 'specials'
    : firstOf(GOAL_START.drops, 3)
      ? 'drops'
      : firstOf(GOAL_START.collect, 3)
        ? 'collect'
        : null
  if (!goal && level >= GOAL_START.collect + 3) {
    if (level > GOAL_START.specials + 1 && goalRoll < 0.15) goal = 'specials'
    else if (level >= GOAL_START.drops + 3 && goalRoll < 0.5) goal = 'drops'
    else if (goalRoll < 0.9) goal = 'collect'
  }
  const withSpecials = goal === 'specials'
  const withDrops = goal === 'drops'
  const withCollect = goal === 'collect' || (withDrops && (tier === 'hard' || tier === 'super') && level >= 100)
  const collectKinds = withCollect ? (level >= 120 && rand() < 0.5 ? 2 : 1) : 0
  const firstKind = Math.floor(rand() * kinds)
  const perKind = Math.min(40, 15 + Math.floor(25 * Math.pow(d, 0.6)))
  const collect = Array.from({ length: collectKinds }, (_, k) => ({
    kind: (firstKind + k * 2) % kinds,
    count: Math.round((collectKinds === 2 ? perKind * 0.7 : perKind) / 5) * 5,
  }))
  const specials = withSpecials ? Math.min(6, 2 + Math.floor(d * 5)) : 0
  const drops = !withDrops
    ? 0
    : firstOf(GOAL_START.drops, 3)
      ? level - GOAL_START.drops + 1
      : Math.min(5, 2 + Math.floor(d * 3) + (tier === 'hard' || tier === 'super' ? 1 : 0))

  const extraMoves = (crateCount ? 1 : 0) + (timerCount ? 1 : 0) + (drops ? 2 : 0)
  const moves = Math.round(19 - 2 * Math.pow(d, 0.8)) + tune.moves + extraMoves

  const intro = (Object.keys(FEATURE_START) as Feature[]).find((f) => FEATURE_START[f] === level) ?? null

  return {
    n: level,
    tier,
    kinds,
    moves,
    target,
    ice,
    crates,
    locks,
    timers,
    timerStart: Math.max(7, 14 - Math.floor(d * 8)),
    timerSpawn: withTimers && level >= 60 ? 0.012 : 0,
    timerMax: timerCount + 1,
    intro,
    collect,
    specials,
    drops,
  }
}

let nextId = 1
const randomKind = (kinds: number) => Math.floor(Math.random() * kinds)
const newTile = (kinds: number): Tile => ({ id: nextId++, kind: randomKind(kinds), special: null })

export const rowOf = (i: number) => Math.floor(i / SIZE)
export const colOf = (i: number) => i % SIZE
export const isAdjacent = (a: number, b: number) =>
  (rowOf(a) === rowOf(b) && Math.abs(a - b) === 1) || (colOf(a) === colOf(b) && Math.abs(a - b) === SIZE)

const neighbors = (i: number) =>
  [i - SIZE, i + SIZE, colOf(i) > 0 ? i - 1 : -1, colOf(i) < SIZE - 1 ? i + 1 : -1].filter((n) => n >= 0 && n < CELLS)

export const canSwap = (t: Tile | null | undefined): t is Tile => !!t && t.kind !== CRATE_KIND && !t.locked

type Run = { cells: number[]; dir: 'h' | 'v' }

export function findRuns(board: Board): Run[] {
  const runs: Run[] = []
  for (const dir of ['h', 'v'] as const) {
    for (let line = 0; line < SIZE; line++) {
      let start = 0
      for (let k = 1; k <= SIZE; k++) {
        const at = (p: number) => (dir === 'h' ? line * SIZE + p : p * SIZE + line)
        const prev = board[at(k - 1)]
        const cur = k < SIZE ? board[at(k)] : null
        const same = cur && prev && cur.kind >= 0 && cur.kind === prev.kind
        if (!same) {
          if (k - start >= 3 && prev && prev.kind >= 0) {
            runs.push({ cells: Array.from({ length: k - start }, (_, p) => at(start + p)), dir })
          }
          start = k
        }
      }
    }
  }
  return runs
}

function fillNoMatches(kinds: number): Board {
  const board: Board = Array(CELLS).fill(null)
  for (let i = 0; i < CELLS; i++) {
    let tile = newTile(kinds)
    for (let tries = 0; tries < 20; tries++) {
      const left = colOf(i) >= 2 && board[i - 1]?.kind === tile.kind && board[i - 2]?.kind === tile.kind
      const up = rowOf(i) >= 2 && board[i - SIZE]?.kind === tile.kind && board[i - 2 * SIZE]?.kind === tile.kind
      if (!left && !up) break
      tile = { ...tile, kind: randomKind(kinds) }
    }
    board[i] = tile
  }
  return board
}

export function swapped(board: Board, a: number, b: number): Board {
  const next = board.slice()
  ;[next[a], next[b]] = [next[b], next[a]]
  return next
}

export function findMove(board: Board): [number, number] | null {
  for (let i = 0; i < CELLS; i++) {
    const t = board[i]
    if (!canSwap(t)) continue
    for (const j of [i + 1, i + SIZE]) {
      if (j >= CELLS || !isAdjacent(i, j) || !canSwap(board[j])) continue
      if (t.special === 'bomb' || board[j]!.special === 'bomb') return [i, j]
      if (findRuns(swapped(board, i, j)).length) return [i, j]
    }
  }
  return null
}

export const hasMove = (board: Board) => findMove(board) !== null

export function newBoard(level: Level): Board {
  for (let tries = 0; ; tries++) {
    const board = fillNoMatches(level.kinds)
    for (const c of level.crates) board[c.index] = { id: nextId++, kind: CRATE_KIND, special: null, hp: c.hp }
    for (const i of level.locks) board[i] = { ...board[i]!, locked: true }
    for (const i of level.timers) board[i] = { ...board[i]!, timer: level.timerStart }
    if (level.drops) {
      const top = Array.from({ length: SIZE }, (_, c) => c).filter((c) => canSwap(board[c]) && board[c]!.timer === undefined)
      if (top.length) board[top[Math.floor(Math.random() * top.length)]] = newDrop()
    }
    if (hasMove(board) || tries > 200) return board
  }
}

const newDrop = (): Tile => ({ id: nextId++, kind: DROP_KIND, special: null })

export function collectDrops(board: Board) {
  const cells = Array.from({ length: SIZE }, (_, c) => (SIZE - 1) * SIZE + c).filter((i) => board[i]?.kind === DROP_KIND)
  if (!cells.length) return null
  const next = board.slice()
  for (const i of cells) next[i] = null
  return { board: next, cells }
}

export function shuffle(board: Board, kinds: number): Board {
  const spots = board.flatMap((t, i) => (canSwap(t) && t.kind !== DROP_KIND ? [i] : []))
  const ok = (b: Board) => !findRuns(b).length && hasMove(b)
  for (let tries = 0; tries < 80; tries++) {
    const tiles = spots.map((i) => board[i]!)
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
    }
    const next = board.slice()
    spots.forEach((s, k) => (next[s] = tiles[k]))
    if (ok(next)) return next
  }
  for (let tries = 0; tries < 200; tries++) {
    const next = board.slice()
    for (const s of spots) if (!next[s]!.special) next[s] = { ...next[s]!, kind: randomKind(kinds) }
    if (ok(next)) return next
  }
  return board
}

export type Step = {
  cleared: number[]
  hits: number[]
  created: { index: number; tile: Tile }[]
  points: number
  iceHits: number[]
  kinds: number[]
}

export function countGoals(count: GoalCount, step: Step): GoalCount {
  const collected = count.collected.slice()
  for (const k of step.kinds) collected[k] += 1
  return { ...count, collected, specials: count.specials + step.created.length }
}

function mostCommonKind(board: Board) {
  const counts = new Map<number, number>()
  for (const t of board) if (t && t.kind >= 0) counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1)
  return [...counts.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 0
}

function expandSpecials(board: Board, start: Set<number>, protect: Set<number>) {
  const queue = [...start]
  const seen = new Set(start)
  while (queue.length) {
    const i = queue.pop()!
    const tile = board[i]
    if (!tile?.special || protect.has(i)) continue
    let hits: number[] = []
    if (tile.special === 'row') hits = Array.from({ length: SIZE }, (_, c) => rowOf(i) * SIZE + c)
    if (tile.special === 'col') hits = Array.from({ length: SIZE }, (_, r) => r * SIZE + colOf(i))
    if (tile.special === 'bomb') {
      const kind = mostCommonKind(board)
      hits = board.flatMap((t, k) => (t?.kind === kind ? [k] : []))
    }
    for (const h of hits) {
      if (!seen.has(h) && board[h]) {
        seen.add(h)
        queue.push(h)
      }
    }
  }
  return seen
}

function applyStep(board: Board, ice: number[], cleared: Set<number>, created: Step['created'], combo: number): { board: Board; ice: number[]; step: Step } {
  const next = board.slice()
  const nextIce = ice.slice()
  const iceHits: number[] = []
  const removed: number[] = []
  const hits: number[] = []
  const damage = new Set<number>()

  for (const i of cleared) {
    const t = board[i]
    if (!t || t.kind === DROP_KIND) continue
    if (nextIce[i] > 0) {
      nextIce[i] -= 1
      iceHits.push(i)
    }
    if (t.kind === CRATE_KIND || t.locked) {
      damage.add(i)
      continue
    }
    removed.push(i)
    next[i] = null
    for (const n of neighbors(i)) if (board[n]?.kind === CRATE_KIND) damage.add(n)
  }

  for (const i of damage) {
    const t = board[i]!
    if (t.locked) {
      next[i] = { ...t, locked: false }
      hits.push(i)
    } else if ((t.hp ?? 1) > 1) {
      next[i] = { ...t, hp: (t.hp ?? 1) - 1 }
      hits.push(i)
    } else {
      next[i] = null
      removed.push(i)
    }
  }

  for (const c of created) next[c.index] = c.tile
  const points = (removed.length * 10 + damage.size * 20 + iceHits.length * 20) * combo
  const kinds = removed.flatMap((i) => {
    const k = board[i]?.kind ?? -1
    return k >= 0 ? [k] : []
  })
  return { board: next, ice: nextIce, step: { cleared: removed, hits, created, points, iceHits, kinds } }
}

export function bombSwap(board: Board, ice: number[], a: number, b: number) {
  const ta = board[a]!
  const tb = board[b]!
  const bothBombs = ta.special === 'bomb' && tb.special === 'bomb'
  const other = ta.special === 'bomb' ? tb : ta
  const target = other.kind >= 0 || bothBombs ? other.kind : mostCommonKind(board)
  const cleared = new Set<number>([a, b])
  board.forEach((t, i) => {
    if (t && (bothBombs || t.kind === target)) cleared.add(i)
  })
  const all = expandSpecials(board, cleared, new Set([a, b]))
  return applyStep(board, ice, all, [], 2)
}

export function matchStep(board: Board, ice: number[], focus: number[], combo: number) {
  const runs = findRuns(board)
  if (!runs.length) return null
  const cleared = new Set<number>()
  const created: Step['created'] = []
  const used = new Set<number>()
  const sorted = [...runs].sort((x, y) => y.cells.length - x.cells.length)
  const crossing = new Set<number>()
  const counts = new Map<number, number>()
  for (const r of runs) for (const c of r.cells) counts.set(c, (counts.get(c) ?? 0) + 1)
  for (const [c, n] of counts) if (n > 1) crossing.add(c)

  for (const run of sorted) {
    for (const c of run.cells) cleared.add(c)
    if (run.cells.some((c) => used.has(c))) continue
    const cross = run.cells.find((c) => crossing.has(c))
    const len = run.cells.length
    if (len < 4 && cross === undefined) continue
    const free = run.cells.filter((c) => !board[c]?.locked)
    if (!free.length) continue
    const pivot = free.find((c) => focus.includes(c)) ?? (cross !== undefined && free.includes(cross) ? cross : free[Math.floor(free.length / 2)])
    const base = board[pivot]!
    const special: Special = len >= 5 || cross !== undefined ? 'bomb' : run.dir === 'h' ? 'row' : 'col'
    created.push({ index: pivot, tile: { id: nextId++, kind: special === 'bomb' ? BOMB_KIND : base.kind, special } })
    for (const c of run.cells) used.add(c)
  }

  const protect = new Set(created.filter((c) => !board[c.index]?.special).map((c) => c.index))
  const all = expandSpecials(board, cleared, protect)
  return applyStep(board, ice, all, created, combo)
}

export function settle(board: Board, level: Level, dropsLeft = 0): { board: Board; spawned: Set<number> } {
  const next: Board = Array(CELLS).fill(null)
  const spawned = new Set<number>()
  let timers = board.filter((t) => t?.timer !== undefined).length
  let drops = board.filter((t) => t?.kind === DROP_KIND).length
  const dropRoom = Math.min(MAX_DROPS_ON_BOARD, dropsLeft)
  for (let c = 0; c < SIZE; c++) {
    let write = SIZE - 1
    for (let r = SIZE - 1; r >= 0; r--) {
      const t = board[r * SIZE + c]
      if (t) next[write-- * SIZE + c] = t
    }
    for (; write >= 0; write--) {
      if (drops < dropRoom && write === 0 && (drops === 0 || Math.random() < DROP_SPAWN_CHANCE)) {
        const drop = newDrop()
        drops++
        next[c] = drop
        spawned.add(drop.id)
        continue
      }
      const tile = newTile(level.kinds)
      if (level.timerSpawn && timers < level.timerMax && Math.random() < level.timerSpawn) {
        tile.timer = level.timerStart
        timers++
      }
      next[write * SIZE + c] = tile
      spawned.add(tile.id)
    }
  }
  return { board: next, spawned }
}

export function tickTimers(board: Board) {
  let exploded = false
  let changed = false
  const next = board.map((t) => {
    if (t?.timer === undefined) return t
    changed = true
    const timer = t.timer - 1
    if (timer <= 0) exploded = true
    return { ...t, timer }
  })
  return { board: changed ? next : board, exploded }
}

export const iceLeft = (ice: number[]) => ice.reduce((sum, v) => sum + v, 0)

export const toBreak = (board: Board, ice: number[]) =>
  iceLeft(ice) + board.reduce((sum, t) => sum + (t?.kind === CRATE_KIND ? (t.hp ?? 1) : 0) + (t?.locked ? 1 : 0), 0)
