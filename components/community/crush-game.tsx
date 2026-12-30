'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  Bomb,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Feather,
  Flame,
  Gamepad2,
  Hammer,
  Hand,
  Lightbulb,
  Rows3,
  Target,
  Zap,
  Headphones,
  Heart,
  Link2,
  Lock,
  Package,
  Palmtree,
  Play,
  RotateCcw,
  Skull,
  Sparkles,
  Star,
  Timer,
  Trophy,
} from 'lucide-react'
import { CrushMap, isMilestone } from './crush-map'
import { Button } from '@/components/ui/button'
import {
  type Board,
  type Feature,
  type GoalCount,
  type Level,
  type Tier,
  CELLS,
  CRATE_KIND,
  DROP_KIND,
  FREE_LEVELS,
  GOAL_START,
  canSaveLevel,
  LEVEL_COUNT,
  collectDrops,
  SIZE,
  bombSwap,
  canSwap,
  colOf,
  countGoals,
  emptyGoalCount,
  findMove,
  goalsDone,
  hasMove,
  isAdjacent,
  levelConfig,
  matchStep,
  newBoard,
  rowOf,
  settle,
  shuffle,
  swapped,
  tickTimers,
  toBreak,
} from '@/lib/crush'
import { cn } from '@/lib/utils'
import { GameError, type HowToStep, HowTo, NameForm, useGameRun } from './game-shared'
import { NotifyBell } from './notify-bell'

const GUEST_KEY = 'gg-crush-free-level'

function FreeBadge({ level }: { level: number }) {
  return (
    <p className="rounded-full bg-primary/15 px-4 py-1.5 text-sm font-bold text-primary">
      {`Level ${level} van ${FREE_LEVELS} zonder belletje`}
    </p>
  )
}

function BellUnlock({ level }: { level: number }) {
  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-xl border-2 border-primary bg-card p-4">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Lock className="size-6" aria-hidden />
      </span>
      <p className="font-display text-2xl uppercase leading-none">{`Level ${level} zit op slot`}</p>
      <p className="text-pretty text-lg font-bold leading-snug text-center">
        Zet het belletje aan om voor altijd verder te spelen.
      </p>
      <NotifyBell label="Zet het belletje aan" />
      <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
        Je voortgang blijft bewaard. Op een iPhone zet je de site eerst op je beginscherm.
      </p>
    </div>
  )
}

const CRUSH_STEPS: HowToStep[] = [
  { Icon: Hand, text: <><strong>Veeg een blokje</strong> naar zijn buurman. Of tik er twee na elkaar aan.</> },
  { Icon: Rows3, text: '3 dezelfde op een rij? Dan verdwijnen ze en krijg je punten.' },
  { Icon: Target, text: 'Haal de doelen bovenaan voordat je zetten op zijn.' },
  { Icon: Zap, text: '4 of 5 op een rij geeft een bliksem of bom. Die ruimen veel op.' },
]

const EARLY_LEVELS = 3
const EARLY_HINT_MS = 2500

const PIECES = [
  { Icon: Crown, label: 'Kroon', color: 'var(--piece-purple)' },
  { Icon: Gamepad2, label: 'Controller', color: 'var(--piece-blue)' },
  { Icon: Palmtree, label: 'Palmboom', color: 'var(--piece-green)' },
  { Icon: Headphones, label: 'Koptelefoon', color: 'var(--piece-orange)' },
  { Icon: Heart, label: 'Hartje', color: 'var(--piece-red)' },
]

const INTROS: Record<Feature | 'drop', { Icon: typeof Package; title: string; text: string }> = {
  drop: { Icon: Trophy, title: 'Trofeeën', text: 'Laat de trofee naar de onderste rij zakken. Maak rijen eronder, dan valt hij omlaag.' },
  crate: { Icon: Package, title: 'Kratten', text: 'Kratten kun je niet verschuiven. Maak een rij ernaast om ze kapot te slaan.' },
  lock: { Icon: Link2, title: 'Kettingen', text: 'Een blokje aan de ketting zit vast. Maak er een rij mee om het los te breken.' },
  timer: { Icon: Timer, title: 'Tikbommen', text: 'Elke zet telt de bom af. Ruim hem op voor hij op 0 staat, anders is het boem.' },
}

const SWAP_MS = 160
const POP_MS = 220
const FALL_MS = 260
const SWIPE_PX = 18
const CELL_PCT = 100 / SIZE
const FX_MS = 650
const SPARKS = Array.from({ length: 8 }, (_, i) => i * 45)
const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 6) * 90,
  spin: i % 2 ? 1 : -1,
  color: i % 3,
}))
const CONFETTI_COLORS = ['var(--primary)', 'var(--accent)', 'var(--teal)']
const HINT_MS = 6000
const FINALE_MAX = 10
const FINALE_POINTS = 150
const GOLD_START_CHANCE = 0.6
const GOLD_SPAWN_CHANCE = 0.05
const DROP_POINTS = 300

type Fx = { id: number; kind: 'row' | 'col' | 'bomb'; index: number }

type Phase = 'idle' | 'loading' | 'playing' | 'won' | 'lost'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const comboText = (combo: number) => (combo >= 4 ? 'Bizar!' : combo === 3 ? 'Super gaaf!' : 'Gaaf!')

function IntroNote({ feature }: { feature: Feature | 'drop' }) {
  const { Icon, title, text } = INTROS[feature]
  return (
    <div className={cn('flex w-full items-start gap-3 rounded-xl border bg-card p-3 text-left', feature === 'drop' ? 'border-gold' : 'border-accent')}>
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-lg',
          feature === 'drop' ? 'bg-gold text-background' : 'bg-accent text-accent-foreground',
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-sm leading-relaxed">
        <span className={cn('font-bold', feature === 'drop' ? 'text-gold' : 'text-accent')}>{`Nieuw: ${title}. `}</span>
        {text}
      </p>
    </div>
  )
}

const TIERS: Partial<Record<Tier, { Icon: typeof Package; title: string; text: string; strong: boolean }>> = {
  easy: { Icon: Feather, title: 'Even op adem komen', text: 'Dit level is wat rustiger. Extra zetten!', strong: false },
  hard: { Icon: Flame, title: 'Pittig level', text: 'Minder zetten, meer obstakels. Denk goed na.', strong: true },
  super: { Icon: Skull, title: 'Superpittig level', text: 'Een echte uitdaging. Lukt het niet meteen? Gewoon opnieuw.', strong: true },
}

function TierNote({ tier }: { tier: Tier }) {
  const info = TIERS[tier]
  if (!info) return null
  const { Icon, title, text, strong } = info
  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left',
        strong ? 'border-destructive bg-destructive/15' : 'border-online bg-online/10',
      )}
    >
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-lg',
          strong ? 'bg-destructive text-foreground' : 'bg-online text-online-foreground',
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-sm leading-relaxed">
        <span className={cn('block font-display text-lg uppercase leading-none', strong ? 'text-destructive' : 'text-online')}>{title}</span>
        {text}
      </p>
    </div>
  )
}

type GoalChip = { key: string; Icon: typeof Package; color: string; label: string; left: number; done: boolean }

function goalItems(level: Level, count: GoalCount | undefined, breakLeft: number | null): GoalChip[] {
  const items: GoalChip[] = []
  if (breakLeft !== null) {
    items.push({ key: 'br', Icon: Hammer, color: 'var(--teal)', label: 'Te breken', left: breakLeft, done: count !== undefined && breakLeft === 0 })
  }
  for (const g of level.collect) {
    const piece = PIECES[g.kind]
    const left = Math.max(0, g.count - (count?.collected[g.kind] ?? 0))
    items.push({ key: `c${g.kind}`, Icon: piece.Icon, color: piece.color, label: `${piece.label}s verzamelen`, left, done: count !== undefined && left === 0 })
  }
  if (level.drops) {
    const left = Math.max(0, level.drops - (count?.drops ?? 0))
    items.push({ key: 'dr', Icon: Trophy, color: 'var(--gold)', label: 'Trofeeën naar beneden brengen', left, done: count !== undefined && left === 0 })
  }
  if (level.specials) {
    const left = Math.max(0, level.specials - (count?.specials ?? 0))
    items.push({ key: 'sp', Icon: Sparkles, color: 'var(--accent)', label: 'Speciale blokjes maken', left, done: count !== undefined && left === 0 })
  }
  return items
}

function GoalChips({ items, preview }: { items: GoalChip[]; preview?: boolean }) {
  if (!items.length) return null
  return (
    <ul className="flex flex-wrap items-center justify-center gap-2" aria-label="Doelen">
      {items.map(({ key, Icon, color, label, left, done }) => (
        <li
          key={done ? `${key}-done` : `${key}-${left}`}
          className={cn(
            'flex min-h-10 items-center gap-1.5 rounded-full border-2 bg-background px-3 font-display text-xl tabular-nums leading-none',
            done ? 'crush-goal-done border-online text-online' : preview ? 'border-border text-foreground' : 'crush-bump border-accent text-foreground',
          )}
        >
          <Icon className="size-5" style={{ color }} aria-hidden />
          <span className="sr-only">{`${label}: ${done ? 'gehaald' : `nog ${left}`}`}</span>
          <span aria-hidden>{done ? <Check className="size-5" strokeWidth={3} /> : left}</span>
        </li>
      ))}
    </ul>
  )
}

function goalText(level: Level, breakCount: number) {
  const parts: string[] = []
  if (breakCount) parts.push(level.crates.length ? 'breek al het ijs en alle kratten' : 'breek al het ijs')
  if (level.collect.length) parts.push('verzamel de blokjes hierboven')
  if (level.drops) parts.push(`laat ${level.drops === 1 ? 'de trofee' : `${level.drops} trofeeën`} naar de onderste rij zakken`)
  if (level.specials) parts.push(`maak ${level.specials} speciale blokjes (rij van 4 of meer)`)
  parts.push(`haal ${level.target} punten`)
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} en ${parts[parts.length - 1]}` : parts[0]
  return `${text[0].toUpperCase()}${text.slice(1)}.`
}

type BriefRow = { key: string; Icon: typeof Package; color: string; count: number; text: string }

function briefRows(level: Level, breakCount: number): BriefRow[] {
  const rows: BriefRow[] = []
  if (breakCount) {
    rows.push({
      key: 'br',
      Icon: Hammer,
      color: 'var(--teal)',
      count: breakCount,
      text: level.crates.length ? 'Breek al het ijs en alle kratten' : 'Breek al het ijs',
    })
  }
  for (const g of level.collect) {
    const piece = PIECES[g.kind]
    rows.push({ key: `c${g.kind}`, Icon: piece.Icon, color: piece.color, count: g.count, text: `Verzamel ${piece.label.toLowerCase()}s` })
  }
  if (level.drops) {
    rows.push({
      key: 'dr',
      Icon: Trophy,
      color: 'var(--gold)',
      count: level.drops,
      text: `Laat ${level.drops === 1 ? 'de gouden trofee' : 'de gouden trofeeën'} zakken tot de onderste rij`,
    })
  }
  if (level.specials) {
    rows.push({ key: 'sp', Icon: Sparkles, color: 'var(--accent)', count: level.specials, text: 'Maak speciale blokjes (4 of meer op een rij)' })
  }
  rows.push({ key: 'pt', Icon: Star, color: 'var(--primary)', count: level.target, text: 'Haal genoeg punten' })
  return rows
}

function LevelBriefing({ level, breakCount, onGo }: { level: Level; breakCount: number; onGo: () => void }) {
  const rows = briefRows(level, breakCount)
  const tier = TIERS[level.tier]
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crush-brief-title"
      className="rise absolute inset-0 z-10 flex flex-col overflow-y-auto rounded-2xl bg-background/95 p-3 backdrop-blur-sm"
    >
      <div className="m-auto flex w-full flex-col items-center gap-3">
        <div className="flex flex-col items-center gap-1 text-center">
          <p id="crush-brief-title" className="neon font-display text-3xl uppercase leading-none">{`Level ${level.n}`}</p>
          <p className="text-sm font-semibold">
            {'Dit moet je doen in '}
            <span className="text-accent">{`${level.moves} zetten`}</span>
          </p>
        </div>
        <ol className="flex w-full flex-col gap-1.5">
          {rows.map(({ key, Icon, color, count, text }) => (
            <li
              key={key}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-xl border-2 bg-card px-3 py-1.5',
                key === 'dr' ? 'border-gold' : 'border-border',
              )}
            >
              <Icon className="size-6 shrink-0" style={{ color }} strokeWidth={2.4} aria-hidden />
              <span className="flex-1 text-pretty text-sm font-medium leading-snug">{text}</span>
              <span className="font-display text-2xl tabular-nums leading-none">{count}</span>
            </li>
          ))}
        </ol>
        {tier?.strong && (
          <p className="flex items-center gap-1.5 text-sm font-bold text-destructive">
            <tier.Icon className="size-4" aria-hidden />
            {tier.title}
          </p>
        )}
        <Button type="button" autoFocus onClick={onGo} className="cta-glow min-h-12 gap-2 px-10 text-base font-bold">
          <Play className="size-5" aria-hidden />
          Begin!
        </Button>
      </div>
    </div>
  )
}

const isPlain = (t: Board[number]): t is NonNullable<Board[number]> => !!t && t.kind >= 0 && !t.special && !t.locked && t.timer === undefined
const starsFor = (movesLeft: number, total: number) => (movesLeft / total >= 0.35 ? 3 : movesLeft / total >= 0.15 ? 2 : 1)

function pickGolden(board: Board, from?: Set<number>) {
  const options = board.filter(isPlain).filter((t) => !from || from.has(t.id))
  return options.length ? options[Math.floor(Math.random() * options.length)].id : null
}

export function CrushGame() {
  const run = useGameRun('crush')
  const [savedLevel, setSavedLevel] = useState(0)
  const [guestLevel, setGuestLevel] = useState(0)
  const savedBest = Math.max(run.best, savedLevel)
  const cleared = Math.max(savedBest, guestLevel)
  const unlocked = Math.min(LEVEL_COUNT, cleared + 1)
  const needsBell = (n: number) => !run.hasBell && n > FREE_LEVELS

  useEffect(() => {
    const stored = Number(localStorage.getItem(GUEST_KEY))
    if (stored > 0) setGuestLevel(Math.min(FREE_LEVELS, Math.floor(stored)))
  }, [])

  const [picked, setPicked] = useState<number | null>(null)
  const chosen = Math.min(picked ?? unlocked, unlocked)

  const [phase, setPhase] = useState<Phase>('idle')
  const [briefing, setBriefing] = useState(false)
  const [level, setLevel] = useState(() => levelConfig(1))
  const [board, setBoard] = useState<Board>(() => Array(CELLS).fill(null))
  const [ice, setIce] = useState<number[]>(() => Array(CELLS).fill(0))
  const [score, setScore] = useState(0)
  const [moves, setMoves] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [popping, setPopping] = useState<Set<number>>(new Set())
  const [hit, setHit] = useState<Set<number>>(new Set())
  const [boom, setBoom] = useState(false)
  const [spawned, setSpawned] = useState<Set<number>>(new Set())
  const [flash, setFlash] = useState<{ id: number; text: string } | null>(null)
  const [fx, setFx] = useState<Fx[]>([])
  const [fresh, setFresh] = useState<Set<number>>(new Set())
  const [landing, setLanding] = useState<Set<number>>(new Set())
  const [shake, setShake] = useState(false)
  const [hopFrom, setHopFrom] = useState<number | null>(null)
  const [goals, setGoals] = useState<GoalCount>(emptyGoalCount)
  const goalsRef = useRef<GoalCount>(emptyGoalCount())
  const [breakTotal, setBreakTotal] = useState(0)
  const [golden, setGolden] = useState<number | null>(null)
  const goldenRef = useRef<number | null>(null)
  const [hint, setHint] = useState<{ on: Board; cells: [number, number] } | null>(null)
  const [stars, setStars] = useState(1)
  const [bonus, setBonus] = useState(0)
  const fxId = useRef(0)

  const boardRef = useRef(board)
  const iceRef = useRef(ice)
  const scoreRef = useRef(0)
  const movesRef = useRef(0)
  const busy = useRef(false)
  const flashId = useRef(0)
  const gesture = useRef<{ index: number; x: number; y: number } | null>(null)
  const boardEl = useRef<HTMLDivElement>(null)
  const autoSaved = useRef(0)

  const needsSave = phase === 'won' && run.hasBell && canSaveLevel(level.n, savedBest)
  const lockedNext = phase === 'won' && needsBell(level.n + 1)
  const left = toBreak(board, ice)

  useEffect(() => {
    if (phase !== 'won' || run.hasBell || level.n > FREE_LEVELS) return
    setGuestLevel((g) => {
      const next = Math.max(g, level.n)
      localStorage.setItem(GUEST_KEY, String(next))
      return next
    })
  }, [phase, run.hasBell, level.n])
  const chosenLevel = levelConfig(chosen)
  const chosenIntro = chosenLevel.intro
  const goalsMet = goalsDone(level, goals)

  useEffect(() => {
    if (run.submitState === 'done') setSavedLevel((s) => Math.max(s, level.n))
  }, [run.submitState, level.n])

  useEffect(() => {
    if (needsSave && run.playerName && run.submitState === 'idle' && autoSaved.current !== level.n) {
      autoSaved.current = level.n
      run.save(level.n)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsSave, run.playerName, run.submitState, level.n])

  useEffect(() => {
    if (phase !== 'playing' || briefing) return
    const timer = setTimeout(() => {
      if (busy.current) return
      const cells = findMove(boardRef.current)
      if (cells) setHint({ on: boardRef.current, cells })
    }, level.n <= EARLY_LEVELS ? EARLY_HINT_MS : HINT_MS)
    return () => clearTimeout(timer)
  }, [phase, briefing, board, selected, level.n])

  const hintCells = hint && hint.on === board && selected === null && phase === 'playing' ? hint.cells : null

  function setGold(id: number | null) {
    goldenRef.current = id
    setGolden(id)
  }

  async function finale(on: Board) {
    const count = Math.min(movesRef.current, FINALE_MAX)
    if (!count) return
    setFlash({ id: ++flashId.current, text: 'Gaaf-finale!' })
    await wait(550)
    const popped = new Set<number>()
    for (let k = 0; k < count; k++) {
      const index = Math.floor(Math.random() * CELLS)
      const kind = k % 2 ? 'col' : 'row'
      const id = ++fxId.current
      setFx((prev) => [...prev, { id, kind, index }])
      setTimeout(() => setFx((prev) => prev.filter((f) => f.id !== id)), FX_MS)
      on.forEach((t, i) => {
        if (t && (kind === 'row' ? rowOf(i) === rowOf(index) : colOf(i) === colOf(index))) popped.add(t.id)
      })
      setPopping(new Set(popped))
      movesRef.current -= 1
      setMoves(movesRef.current)
      scoreRef.current += FINALE_POINTS
      setScore(scoreRef.current)
      await wait(200)
    }
    setBonus(count * FINALE_POINTS)
    shakeBoard()
    await wait(350)
  }

  function show(next: Board) {
    boardRef.current = next
    setBoard(next)
  }

  function shakeBoard() {
    setShake(true)
    setTimeout(() => setShake(false), 400)
  }

  function burst(on: Board, cleared: number[], combo: number) {
    const fired = cleared.flatMap((i): Fx[] => {
      const special = on[i]?.special
      return special ? [{ id: ++fxId.current, kind: special, index: i }] : []
    })
    if (fired.length) {
      const ids = new Set(fired.map((f) => f.id))
      setFx((prev) => [...prev, ...fired])
      setTimeout(() => setFx((prev) => prev.filter((f) => !ids.has(f.id))), FX_MS)
    }
    if (fired.some((f) => f.kind === 'bomb') || fired.length > 1 || combo >= 3) shakeBoard()
  }

  async function start(n: number) {
    if (needsBell(n)) return
    const config = levelConfig(n)
    setPhase('loading')
    setLevel(config)
    setPicked(config.n)
    const first = newBoard(config)
    show(first)
    setBreakTotal(toBreak(first, config.ice))
    setGold(Math.random() < GOLD_START_CHANCE ? pickGolden(first) : null)
    setHint(null)
    setBonus(0)
    setBoom(false)
    setHit(new Set())
    iceRef.current = config.ice
    setIce(config.ice)
    scoreRef.current = 0
    setScore(0)
    goalsRef.current = emptyGoalCount()
    setGoals(goalsRef.current)
    movesRef.current = config.moves
    setMoves(config.moves)
    setSelected(null)
    setPopping(new Set())
    setSpawned(new Set())
    setFlash(null)
    setFx([])
    setFresh(new Set())
    setShake(false)
    busy.current = false
    if (run.hasBell && !(await run.begin())) {
      setPhase('idle')
      return
    }
    setBriefing(true)
    setPhase('playing')
  }

  async function attempt(a: number, b: number) {
    if (busy.current || phase !== 'playing' || !isAdjacent(a, b)) return
    if (!canSwap(boardRef.current[a]) || !canSwap(boardRef.current[b])) {
      setSelected(null)
      setFlash({ id: ++flashId.current, text: 'Zit vast!' })
      return
    }
    busy.current = true
    setSelected(null)
    const before = boardRef.current
    const isBomb = before[a]?.special === 'bomb' || before[b]?.special === 'bomb'
    let current = swapped(before, a, b)
    show(current)
    await wait(SWAP_MS)

    let result = isBomb ? bombSwap(current, iceRef.current, a, b) : matchStep(current, iceRef.current, [a, b], 1)
    if (!result) {
      show(before)
      await wait(SWAP_MS)
      busy.current = false
      return
    }

    movesRef.current -= 1
    setMoves(movesRef.current)
    let combo = 1
    while (result) {
      const ids = new Set(result.step.cleared.map((i) => current[i]?.id).filter((id): id is number => id !== undefined))
      setPopping(ids)
      burst(current, result.step.cleared, combo)
      const goldHit = goldenRef.current !== null && ids.has(goldenRef.current)
      if (goldHit) {
        setGold(null)
        movesRef.current += 1
        setMoves(movesRef.current)
      }
      setFresh(new Set(result.step.created.map((c) => c.tile.id)))
      setHit(new Set(result.step.hits.map((i) => current[i]?.id).filter((id): id is number => id !== undefined)))
      scoreRef.current += result.step.points
      setScore(scoreRef.current)
      const goalsBefore = goalsDone(level, goalsRef.current)
      goalsRef.current = countGoals(goalsRef.current, result.step)
      setGoals(goalsRef.current)
      if (!goalsBefore && (level.collect.length || level.specials || level.drops) && goalsDone(level, goalsRef.current)) {
        setFlash({ id: ++flashId.current, text: 'Doel gehaald!' })
      }
      iceRef.current = result.ice
      setIce(result.ice)
      if (combo > 1) setFlash({ id: ++flashId.current, text: comboText(combo) })
      if (goldHit) setFlash({ id: ++flashId.current, text: '+1 zet!' })
      await wait(POP_MS)

      const dropsLeft = () => level.drops - goalsRef.current.drops
      let settled = settle(result.board, level, dropsLeft())
      setSpawned(settled.spawned)
      setPopping(new Set())
      setHit(new Set())
      current = settled.board
      if (goldenRef.current !== null && !current.some((t) => t?.id === goldenRef.current)) setGold(null)
      if (goldenRef.current === null && Math.random() < GOLD_SPAWN_CHANCE) setGold(pickGolden(current, settled.spawned))
      show(current)
      await wait(FALL_MS)

      for (let landed = collectDrops(current); landed; landed = collectDrops(current)) {
        const ids = new Set(landed.cells.map((i) => current[i]!.id))
        setPopping(ids)
        setLanding(ids)
        const doneBefore = goalsDone(level, goalsRef.current)
        goalsRef.current = { ...goalsRef.current, drops: goalsRef.current.drops + landed.cells.length }
        setGoals(goalsRef.current)
        scoreRef.current += DROP_POINTS * landed.cells.length
        setScore(scoreRef.current)
        setFlash({
          id: ++flashId.current,
          text: !doneBefore && goalsDone(level, goalsRef.current) ? 'Doel gehaald!' : 'Trofee binnen!',
        })
        await wait(POP_MS * 2)
        settled = settle(landed.board, level, dropsLeft())
        setSpawned(settled.spawned)
        setPopping(new Set())
        setLanding(new Set())
        current = settled.board
        show(current)
        await wait(FALL_MS)
      }
      combo += 1
      result = matchStep(current, iceRef.current, [], combo)
    }

    const won = scoreRef.current >= level.target && toBreak(current, iceRef.current) === 0 && goalsDone(level, goalsRef.current)
    const ticked = won ? null : tickTimers(current)
    if (ticked) {
      current = ticked.board
      show(current)
    }

    if (won) {
      setStars(starsFor(movesRef.current, level.moves))
      await finale(current)
      setPhase('won')
    } else if (ticked?.exploded) {
      setBoom(true)
      shakeBoard()
      setFlash({ id: ++flashId.current, text: 'Boem!' })
      await wait(POP_MS * 2)
      setPhase('lost')
    } else if (movesRef.current <= 0) {
      setPhase('lost')
    } else if (!hasMove(current)) {
      setFlash({ id: ++flashId.current, text: 'Husselen...' })
      await wait(POP_MS)
      show(shuffle(current, level.kinds))
    }
    busy.current = false
  }

  function tap(index: number) {
    if (phase !== 'playing' || briefing || busy.current) return
    if (!canSwap(boardRef.current[index])) {
      setSelected(null)
      setFlash({ id: ++flashId.current, text: 'Zit vast!' })
      return
    }
    if (selected === null) return setSelected(index)
    if (selected === index) return setSelected(null)
    if (isAdjacent(selected, index)) return void attempt(selected, index)
    setSelected(index)
  }

  function cellAt(x: number, y: number) {
    const rect = boardEl.current?.getBoundingClientRect()
    if (!rect) return null
    const c = Math.floor(((x - rect.left) / rect.width) * SIZE)
    const r = Math.floor(((y - rect.top) / rect.height) * SIZE)
    if (c < 0 || r < 0 || c >= SIZE || r >= SIZE) return null
    return r * SIZE + c
  }

  function onPointerDown(e: React.PointerEvent) {
    if (!e.isPrimary || phase !== 'playing' || briefing) return
    const index = cellAt(e.clientX, e.clientY)
    if (index === null) return
    gesture.current = { index, x: e.clientX, y: e.clientY }
  }

  function onPointerMove(e: React.PointerEvent) {
    const g = gesture.current
    if (!g) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return
    gesture.current = null
    const target =
      Math.abs(dx) > Math.abs(dy)
        ? colOf(g.index) + Math.sign(dx) >= 0 && colOf(g.index) + Math.sign(dx) < SIZE
          ? g.index + Math.sign(dx)
          : null
        : rowOf(g.index) + Math.sign(dy) >= 0 && rowOf(g.index) + Math.sign(dy) < SIZE
          ? g.index + Math.sign(dy) * SIZE
          : null
    if (target !== null) void attempt(g.index, target)
  }

  function onPointerUp() {
    const g = gesture.current
    gesture.current = null
    if (g) tap(g.index)
  }

  const progress = Math.min(100, Math.round((score / level.target) * 100))
  const nextIntro = level.n < LEVEL_COUNT ? levelConfig(level.n + 1).intro : undefined
  const toMilestone = 10 - (level.n % 10)
  const nextTeaser = nextIntro
    ? `Volgend level: nieuw, ${INTROS[nextIntro].title.toLowerCase()}!`
    : toMilestone < 10 && toMilestone <= 3
      ? `Nog ${toMilestone} ${toMilestone === 1 ? 'level' : 'levels'} tot je volgende trofee.`
      : null
  const goalsLeft = goalItems(level, goals, null).reduce((sum, g) => sum + g.left, 0)
  const previewBreak = toBreak(newBoard(chosenLevel), chosenLevel.ice)
  const nearMiss = !boom && (left ? left <= 2 : !goalsMet ? goalsLeft <= 3 : progress >= 80)
  const inGame = phase === 'playing' || phase === 'won' || phase === 'lost'

  return (
    <section aria-labelledby="crush-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="crush-title" className="neon font-display text-3xl uppercase leading-none tracking-wide">
          Gaaf Crush
        </h2>
        <span className="rounded-full border border-accent px-3 py-1 font-display text-lg tabular-nums text-accent">
          {inGame ? `Level ${level.n}` : `${cleared} / ${LEVEL_COUNT}`}
        </span>
      </div>

      {inGame && (
        <div className="flex flex-col gap-2">
          <div className="flex items-stretch gap-2">
            <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-lg bg-background py-2">
              <span className="text-xs text-muted-foreground">Zetten</span>
              <span
                key={moves <= 3 ? moves : 'ok'}
                className={cn('font-display text-3xl leading-none tabular-nums', moves <= 3 ? 'crush-low text-destructive' : 'text-foreground')}
              >
                {moves}
              </span>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-1.5 rounded-lg bg-background px-3 py-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-muted-foreground">Punten</span>
                <span className="flex items-center gap-1 font-display text-lg leading-none tabular-nums">
                  <span className={progress >= 100 ? 'text-online' : 'text-primary'}>{score}</span>
                  <span className="text-muted-foreground">{`/ ${level.target}`}</span>
                  {progress >= 100 && <Check className="size-4 text-online" strokeWidth={3} aria-label="gehaald" />}
                </span>
              </div>
              <div
                className="h-3 overflow-hidden rounded-full bg-card"
                role="progressbar"
                aria-label="Punten richting doel"
                aria-valuemin={0}
                aria-valuemax={level.target}
                aria-valuenow={Math.min(score, level.target)}
              >
                <div
                  className={cn('poll-bar h-full rounded-full', progress >= 100 ? 'crush-full bg-online' : 'bg-primary')}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
          <GoalChips items={goalItems(level, goals, breakTotal ? left : null)} />
        </div>
      )}

      <div className="relative">
        <div
          ref={boardEl}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (gesture.current = null)}
          role="grid"
          aria-label="Speelbord"
          className={cn(
            'crush-board relative aspect-square w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-primary bg-background',
            shake && 'crush-shake',
          )}
        >
          {ice.map((layers, i) =>
            layers ? (
              <span
                key={`ice-${i}`}
                aria-hidden
                className={cn('crush-ice absolute', layers > 1 && 'crush-ice-double')}
                style={{ left: `${colOf(i) * CELL_PCT}%`, top: `${rowOf(i) * CELL_PCT}%`, width: `${CELL_PCT}%`, height: `${CELL_PCT}%` }}
              />
            ) : null,
          )}

          {board.map((tile, i) => {
            if (!tile) return null
            const crate = tile.kind === CRATE_KIND
            const drop = tile.kind === DROP_KIND
            const piece = PIECES[tile.kind] ?? PIECES[0]
            const bomb = tile.special === 'bomb'
            const Icon = crate ? Package : drop ? Trophy : bomb ? Bomb : piece.Icon
            const label = crate
              ? `Krat${(tile.hp ?? 1) > 1 ? ', sterk' : ''}`
              : drop
                ? 'Trofee, laat zakken naar de onderste rij'
                : `${bomb ? 'Bom' : piece.label}${tile.special && !bomb ? ', bliksem' : ''}${tile.locked ? ', aan de ketting' : ''}${tile.timer !== undefined ? `, tikbom ${tile.timer}` : ''}${golden === tile.id ? ', goud: +1 zet' : ''}`
            return (
              <button
                key={tile.id}
                type="button"
                tabIndex={phase === 'playing' && !briefing ? 0 : -1}
                aria-label={`${label}, rij ${rowOf(i) + 1} kolom ${colOf(i) + 1}${ice[i] ? ', op ijs' : ''}`}
                aria-pressed={selected === i}
                onClick={(e) => {
                  if (e.detail === 0) tap(i)
                }}
                className={cn('crush-cell absolute flex p-0.5 outline-none', spawned.has(tile.id) && 'crush-drop')}
                style={{ left: `${colOf(i) * CELL_PCT}%`, top: `${rowOf(i) * CELL_PCT}%`, width: `${CELL_PCT}%`, height: `${CELL_PCT}%` }}
              >
                <span
                  className={cn(
                    'crush-tile flex size-full items-center justify-center rounded-xl',
                    bomb && 'crush-bomb',
                    crate && 'crush-crate',
                    drop && 'crush-trophy',
                    landing.has(tile.id) && 'crush-landed',
                    crate && (tile.hp ?? 1) > 1 && 'crush-crate-strong',
                    tile.locked && 'crush-locked',
                    tile.special === 'row' && 'crush-row',
                    tile.special === 'col' && 'crush-col',
                    fresh.has(tile.id) && 'crush-born',
                    golden === tile.id && 'crush-golden',
                    hintCells?.includes(i) && 'crush-hint',
                    selected === i && 'crush-selected',
                    hit.has(tile.id) && 'crush-hit',
                    popping.has(tile.id) && 'crush-pop',
                    boom && tile.timer !== undefined && tile.timer <= 0 && 'crush-pop',
                  )}
                  style={{ '--c': drop ? 'var(--gold)' : crate ? 'var(--accent)' : bomb ? 'var(--foreground)' : piece.color } as React.CSSProperties}
                >
                  <Icon className="relative size-[55%]" strokeWidth={2.4} aria-hidden />
                  {tile.locked && (
                    <span className="crush-chain absolute inset-0 flex items-center justify-center" aria-hidden>
                      <Link2 className="size-[45%] text-foreground" strokeWidth={2.8} />
                    </span>
                  )}
                  {tile.timer !== undefined && (
                    <span
                      aria-hidden
                      className={cn(
                        'absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full px-1 font-display text-xs leading-4 tabular-nums',
                        tile.timer <= 3 ? 'crush-timer-low bg-destructive text-foreground' : 'bg-foreground text-background',
                      )}
                    >
                      {Math.max(0, tile.timer)}
                    </span>
                  )}
                </span>
              </button>
            )
          })}

          {fx.map((f) =>
            f.kind === 'bomb' ? (
              <span
                key={f.id}
                aria-hidden
                className="pointer-events-none absolute"
                style={{
                  left: `${(colOf(f.index) + 0.5) * CELL_PCT}%`,
                  top: `${(rowOf(f.index) + 0.5) * CELL_PCT}%`,
                }}
              >
                <span className="crush-wave" />
                {SPARKS.map((deg) => (
                  <span key={deg} className="crush-spark" style={{ '--a': `${deg}deg` } as React.CSSProperties} />
                ))}
              </span>
            ) : (
              <span
                key={f.id}
                aria-hidden
                className={cn('crush-beam pointer-events-none absolute', f.kind === 'row' ? 'crush-beam-row' : 'crush-beam-col')}
                style={
                  f.kind === 'row'
                    ? { left: 0, right: 0, top: `${rowOf(f.index) * CELL_PCT}%`, height: `${CELL_PCT}%` }
                    : { top: 0, bottom: 0, left: `${colOf(f.index) * CELL_PCT}%`, width: `${CELL_PCT}%` }
                }
              />
            ),
          )}

          {flash && (
            <span
              key={flash.id}
              aria-hidden
              className="neon pointer-events-none absolute inset-x-0 top-1/3 animate-out text-center font-display text-5xl uppercase text-foreground fade-out zoom-out-75 fill-mode-forwards duration-700"
            >
              {flash.text}
            </span>
          )}
        </div>

        {inGame && level.drops > 0 && (
          <div className="mt-1 flex items-center justify-around text-gold" aria-hidden>
            {Array.from({ length: SIZE }, (_, c) => (
              <ArrowDown key={c} className="crush-exit size-4" strokeWidth={3} style={{ animationDelay: `${c * 80}ms` }} />
            ))}
          </div>
        )}

        {phase === 'playing' && briefing && (
          <LevelBriefing level={level} breakCount={breakTotal} onGo={() => setBriefing(false)} />
        )}

        {(phase === 'idle' || phase === 'loading') && (
          <div className="absolute inset-0 flex flex-col overflow-y-auto rounded-2xl bg-background/90 p-4 text-center backdrop-blur-sm">
            <div className="m-auto flex w-full flex-col items-center gap-3">
              {run.isLoading ? null : (
                <>
                  <CrushMap
                    chosen={chosen}
                    unlocked={unlocked}
                    hopFrom={hopFrom}
                    onPick={(n) => {
  if (phase !== 'loading' && n <= unlocked) start(n)
  }}
                    onHopDone={() => setHopFrom(null)}
                  />
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label="Lager level"
                      disabled={chosen <= 1}
                      onClick={() => setPicked(chosen - 1)}
                    >
                      <ChevronLeft className="size-5" aria-hidden />
                    </Button>
                    <span className="min-w-28 font-display text-3xl uppercase tabular-nums" aria-live="polite">{`Level ${chosen}`}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label="Hoger level"
                      disabled={chosen >= unlocked}
                      onClick={() => setPicked(chosen + 1)}
                    >
                      <ChevronRight className="size-5" aria-hidden />
                    </Button>
                  </div>
                  {needsBell(chosen) ? (
                    <BellUnlock level={chosen} />
                  ) : (
                  <>
                    {!run.hasBell && <FreeBadge level={chosen} />}
                    {chosenIntro && <IntroNote feature={chosenIntro} />}
                    {chosen === GOAL_START.drops && <IntroNote feature="drop" />}
                    <TierNote tier={chosenLevel.tier} />
                    <div className="flex w-full flex-col items-center gap-3 rounded-xl border-2 border-accent bg-card p-3">
                      <p className="font-display text-xl uppercase leading-none text-accent">{`Jouw doelen in ${chosenLevel.moves} zetten`}</p>
                      <GoalChips
                        preview
                        items={[
                          ...goalItems(chosenLevel, undefined, previewBreak || null),
                          { key: 'pt', Icon: Star, color: 'var(--primary)', label: 'Punten halen', left: chosenLevel.target, done: false },
                        ]}
                      />
                      <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{goalText(chosenLevel, previewBreak)}</p>
                    </div>
                  <Button type="button" onClick={() => start(chosen)} disabled={phase === 'loading'} className="cta-glow min-h-12 gap-2 px-8 text-base font-bold">
                    <Play className="size-5" aria-hidden />
                    {phase === 'loading' ? 'Even laden...' : 'Spelen'}
                  </Button>
                  </>
                  )}
                </>
              )}
              <HowTo steps={CRUSH_STEPS} open={unlocked <= 2} />
            </div>
          </div>
        )}

        {(phase === 'won' || phase === 'lost') && (
          <div
            className="rise absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-background/90 p-5 text-center backdrop-blur-sm"
            aria-live="polite"
          >
            {phase === 'won' ? (
              <>
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden>
                  {CONFETTI.map((c, i) => (
                    <span
                      key={i}
                      className="crush-confetti"
                      style={
                        {
                          left: `${c.left}%`,
                          animationDelay: `${c.delay}ms`,
                          '--spin': c.spin,
                          background: CONFETTI_COLORS[c.color],
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
                <div className="flex items-end gap-1" role="img" aria-label={`${stars} van de 3 sterren`}>
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={cn('crush-star', s === 2 ? 'size-12' : 'size-9', s <= stars ? 'fill-accent text-accent' : 'text-muted')}
                      style={{ animationDelay: `${s * 180}ms` }}
                      aria-hidden
                    />
                  ))}
                </div>
                <p className="neon font-display text-4xl uppercase leading-none">
                  {isMilestone(level.n) ? `Mijlpaal: level ${level.n}!` : `Level ${level.n} gehaald!`}
                </p>
                <p className="text-sm text-muted-foreground">
                  {stars === 3 ? 'Perfect gespeeld.' : `Met meer zetten over krijg je ${stars === 2 ? '3' : 'meer'} sterren.`}
                </p>
                {bonus > 0 && <p className="font-display text-xl uppercase leading-none text-accent">{`Gaaf-finale: +${bonus} punten`}</p>}
                {needsSave && run.submitState !== 'done' ? (
                  run.playerName ? (
                    <p className="text-sm text-muted-foreground">Voortgang opslaan...</p>
                  ) : (
                    <div className="w-full text-left">
                      <NameForm run={run} score={level.n} />
                    </div>
                  )
                ) : level.n >= LEVEL_COUNT ? (
                  <p className="text-pretty leading-relaxed">Je hebt alle levels uitgespeeld. Legendarisch.</p>
                ) : (
                  <>
                  {lockedNext ? (
                    <>
                      <p className="text-pretty text-lg font-bold leading-snug text-primary">
                        Zet het belletje aan om voor altijd verder te spelen.
                      </p>
                      <NotifyBell label="Zet het belletje aan" />
                    </>
                  ) : (
                    <>
                  {nextTeaser && <p className="text-sm font-semibold text-accent">{nextTeaser}</p>}
                  <Button
                    type="button"
                    onClick={() => {
                      setHopFrom(level.n)
                      setPicked(level.n + 1)
                      setPhase('idle')
                    }}
                    className="cta-glow min-h-12 gap-2 px-8 text-base font-bold"
                  >
                    <Play className="size-5" aria-hidden />
                    {`Naar level ${level.n + 1}`}
                  </Button>
                    </>
                  )}
                  </>
                )}
              </>
            ) : (
              <>
                <p className="font-display text-4xl uppercase leading-none">{boom ? 'Boem!' : nearMiss ? 'Zo dichtbij!' : 'Zetten op!'}</p>
                <p className="text-pretty leading-relaxed text-muted-foreground">
                  {boom
                    ? 'Een tikbom ging af. Ruim ze op voor de teller op 0 staat.'
                    : left
                      ? `Nog ${left} te breken.`
                      : !goalsMet
                        ? 'Je extra doel is nog niet gehaald.'
                        : `Nog ${Math.max(0, level.target - score)} punten nodig.`}
                </p>
                {!boom && !left && !goalsMet && <GoalChips items={goalItems(level, goals, null)} />}
                <Button type="button" onClick={() => start(level.n)} className="min-h-12 gap-2 px-8 text-base font-bold">
                  <RotateCcw className="size-5" aria-hidden />
                  Opnieuw
                </Button>
              </>
            )}
            <button type="button" onClick={() => setPhase('idle')} className="min-h-11 px-3 text-sm text-muted-foreground underline underline-offset-4">
              Kies een ander level
            </button>
          </div>
        )}
  </div>
  
  {phase === 'playing' && level.n <= EARLY_LEVELS && (
    <p
      aria-live="polite"
      className={cn(
        'flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-center text-sm leading-snug transition-colors',
        hintCells ? 'border-accent bg-accent/10 font-bold text-accent' : 'border-border text-muted-foreground',
      )}
    >
      <Lightbulb className="size-4 shrink-0" aria-hidden />
      {hintCells ? 'Tip: wissel de twee knipperende blokjes.' : 'Veeg een blokje naar links, rechts, boven of onder.'}
    </p>
  )}

  <GameError run={run} />
    </section>
  )
}
