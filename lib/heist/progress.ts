import {
  type HeistEventId,
  LOCATIONS,
  type LocationDef,
  type LocationId,
  OUTFITS,
  RANKS,
  type Rank,
  RARITY_ORDER,
  type Rarity,
  collectionId,
  locationById,
  rankFor,
} from './data'
import {
  CREW,
  KEY_INFO,
  KEY_TIERS,
  LOGIN_TRACK,
  MAX_LEVEL,
  MAX_PRESTIGE,
  type RunMods,
  type VaultHeistId,
  type Wallet,
  canAfford,
  crewById,
  emptyWallet,
  levelReward,
  neutralMods,
  prestigeBonus,
  teamSlots,
  vaultHeistById,
} from './meta'

export type RunStats = {
  locationId: LocationId
  escaped: boolean
  reason: string
  collected: number
  secured: number
  items: { rarity: Rarity; value: number; jackpot: boolean }[]
  found: { rarity: Rarity; value: number; jackpot: boolean }[]
  time: number
  maxCombo: number
  comboMult: number
  maxGreed: number
  security: number
  spotted: boolean
  vaults: number
  gadgets: number
  jackpot: boolean
  eventId: HeistEventId
}

type Totals = {
  runs: number
  escapes: number
  busts: number
  secured: number
  loot: number
  vaults: number
  gadgets: number
  ghosts: number
  jackpots: number
  outfits: number
  greedEscapes: number
}

type LocRecord = { score: number; time: number; rank: Rank | null; escapes: number; best: number }

type ChallengeSet = { key: string; ids: string[]; progress: Record<string, number>; done: Record<string, boolean> }

export type Profile = {
  v: number
  xp: number
  coins: number
  outfit: string
  owned: string[]
  achievements: Record<string, number>
  missions: Record<string, number>
  collection: Record<string, number>
  records: Record<LocationId, LocRecord>
  bestCombo: number
  biggestHaul: number
  streak: number
  bestStreak: number
  totals: Totals
  daily: ChallengeSet
  weekly: ChallengeSet
  muted: boolean
  keys: Wallet
  frags: Wallet
  crew: Record<string, number>
  team: string[]
  login: { day: number; last: string }
  prestige: number
  /** Highest player level whose reward was paid out; prevents paying twice. */
  levelPaid: number
}

export const SAVE_KEY = 'gaafstad-heist'
const VERSION = 1

const emptyRecord = (): LocRecord => ({ score: 0, time: 0, rank: null, escapes: 0, best: 0 })

export function freshProfile(): Profile {
  return {
    v: VERSION,
    xp: 0,
    coins: 0,
    outfit: 'schaduw',
    owned: ['schaduw'],
    achievements: {},
    missions: {},
    collection: {},
    records: Object.fromEntries(LOCATIONS.map((l) => [l.id, emptyRecord()])) as Profile['records'],
    bestCombo: 0,
    biggestHaul: 0,
    streak: 0,
    bestStreak: 0,
    totals: { runs: 0, escapes: 0, busts: 0, secured: 0, loot: 0, vaults: 0, gadgets: 0, ghosts: 0, jackpots: 0, outfits: 0, greedEscapes: 0 },
    daily: { key: '', ids: [], progress: {}, done: {} },
    weekly: { key: '', ids: [], progress: {}, done: {} },
    muted: false,
    keys: emptyWallet(),
    frags: emptyWallet(),
    crew: {},
    team: [],
    login: { day: 0, last: '' },
    prestige: 0,
    levelPaid: 1,
  }
}

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

function numMap(v: unknown) {
  const out: Record<string, number> = {}
  for (const [k, n] of Object.entries(obj(v))) if (typeof n === 'number' && Number.isFinite(n)) out[k] = n
  return out
}

function sanitize(raw: unknown): Profile {
  const base = freshProfile()
  const r = obj(raw)
  const records = obj(r.records)
  const totals = obj(r.totals)
  const set = (v: unknown): ChallengeSet => {
    const s = obj(v)
    const done: Record<string, boolean> = {}
    for (const [k, b] of Object.entries(obj(s.done))) if (b === true) done[k] = true
    return {
      key: typeof s.key === 'string' ? s.key : '',
      ids: Array.isArray(s.ids) ? s.ids.filter((x): x is string => typeof x === 'string') : [],
      progress: numMap(s.progress),
      done,
    }
  }
  const owned = Array.isArray(r.owned) ? r.owned.filter((x): x is string => typeof x === 'string' && OUTFITS.some((o) => o.id === x)) : []
  if (!owned.includes('schaduw')) owned.unshift('schaduw')
  const outfit = typeof r.outfit === 'string' && owned.includes(r.outfit) ? r.outfit : 'schaduw'
  const recs = {} as Profile['records']
  for (const l of LOCATIONS) {
    const x = obj(records[l.id])
    recs[l.id] = {
      score: num(x.score),
      time: num(x.time),
      rank: RANKS.includes(x.rank as Rank) ? (x.rank as Rank) : null,
      escapes: num(x.escapes),
      best: num(x.best),
    }
  }
  const t = {} as Totals
  for (const k of Object.keys(base.totals) as (keyof Totals)[]) t[k] = num(totals[k])
  const wallet = (v: unknown): Wallet => {
    const w = obj(v)
    return { brons: Math.max(0, Math.floor(num(w.brons))), zilver: Math.max(0, Math.floor(num(w.zilver))), goud: Math.max(0, Math.floor(num(w.goud))) }
  }
  const crew: Record<string, number> = {}
  for (const [k, n] of Object.entries(numMap(r.crew))) if (crewById(k)) crew[k] = Math.min(3, Math.max(1, Math.floor(n)))
  const xp = Math.max(0, num(r.xp))
  const level = levelInfo(xp).level
  const login = obj(r.login)
  const team = Array.isArray(r.team) ? [...new Set(r.team.filter((x): x is string => typeof x === 'string' && !!crew[x]))].slice(0, teamSlots(level)) : []
  return {
    v: VERSION,
    xp,
    coins: Math.max(0, num(r.coins)),
    outfit,
    owned,
    achievements: numMap(r.achievements),
    missions: numMap(r.missions),
    collection: numMap(r.collection),
    records: recs,
    bestCombo: num(r.bestCombo),
    biggestHaul: num(r.biggestHaul),
    streak: num(r.streak),
    bestStreak: num(r.bestStreak),
    totals: t,
    daily: set(r.daily),
    weekly: set(r.weekly),
    muted: r.muted === true,
    keys: wallet(r.keys),
    frags: wallet(r.frags),
    crew,
    team,
    login: { day: Math.min(LOGIN_TRACK.length, Math.max(0, Math.floor(num(login.day)))), last: typeof login.last === 'string' ? login.last : '' },
    prestige: Math.min(MAX_PRESTIGE, Math.max(0, Math.floor(num(r.prestige)))),
    // Existing saves start counting from their current level, so old levels aren't paid out in one flood.
    levelPaid: typeof r.levelPaid === 'number' ? Math.max(1, Math.floor(r.levelPaid)) : level,
  }
}

export function loadProfile(): { profile: Profile; recovered: boolean } {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return { profile: refreshChallenges(freshProfile()), recovered: false }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || typeof parsed.v !== 'number' || parsed.v > VERSION) throw new Error('bad save')
    return { profile: refreshChallenges(sanitize(parsed)), recovered: false }
  } catch {
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      if (raw) localStorage.setItem(`${SAVE_KEY}-backup`, raw)
    } catch {}
    return { profile: refreshChallenges(freshProfile()), recovered: true }
  }
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(p))
    return true
  } catch {
    return false
  }
}

// Levels: level n needs 300 * n * (n - 1) / 2 total XP.
export const goalMet = (p: Profile, loc: LocationDef) => (p.records[loc.id]?.best ?? 0) >= loc.goal

// A level you already escaped from stays open, so stricter goals never take away progress.
export function isUnlocked(p: Profile, _level: number, loc: LocationDef) {
  const i = LOCATIONS.indexOf(loc)
  if (i <= 0) return true
  return goalMet(p, LOCATIONS[i - 1]) || (p.records[loc.id]?.escapes ?? 0) > 0
}

export const xpForLevel = (n: number) => (300 * n * (n - 1)) / 2
export function levelInfo(xp: number) {
  let level = 1
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++
  const start = xpForLevel(level)
  if (level >= MAX_LEVEL) return { level, into: 1, need: 1, max: true }
  const next = xpForLevel(level + 1)
  return { level, into: xp - start, need: next - start, max: false }
}

export type ChallengeDef = {
  id: string
  text: string
  target: number
  mode: 'sum' | 'max'
  reward: number
  metric: (s: RunStats) => number
}

const esc = (s: RunStats) => (s.escaped ? 1 : 0)

export const DAILY: ChallengeDef[] = [
  { id: 'd-esc2', text: 'Ontsnap 2 keer', target: 2, mode: 'sum', reward: 150, metric: esc },
  { id: 'd-loot15', text: 'Stel 15 stuks buit veilig', target: 15, mode: 'sum', reward: 150, metric: (s) => (s.escaped ? s.items.length : 0) },
  { id: 'd-vault', text: 'Kraak een kluis', target: 1, mode: 'sum', reward: 200, metric: (s) => s.vaults },
  { id: 'd-gadget', text: 'Gebruik 4 gadgets', target: 4, mode: 'sum', reward: 120, metric: (s) => s.gadgets },
  { id: 'd-3000', text: 'Stel €3.000 veilig in één overval', target: 3000, mode: 'max', reward: 200, metric: (s) => s.secured },
  { id: 'd-ghost', text: 'Ontsnap zonder gezien te worden', target: 1, mode: 'max', reward: 250, metric: (s) => (s.escaped && !s.spotted ? 1 : 0) },
  { id: 'd-combo5', text: 'Haal een kombo van 5', target: 5, mode: 'max', reward: 180, metric: (s) => s.maxCombo },
  { id: 'd-greed', text: 'Ontsnap met 60% hebzucht', target: 60, mode: 'max', reward: 220, metric: (s) => (s.escaped ? Math.round(s.maxGreed * 100) : 0) },
  { id: 'd-rare', text: 'Stel 3 zeldzame of betere spullen veilig', target: 3, mode: 'sum', reward: 180, metric: (s) => (s.escaped ? s.items.filter((i) => i.rarity !== 'common').length : 0) },
]

export const WEEKLY: ChallengeDef[] = [
  { id: 'w-esc10', text: 'Ontsnap 10 keer', target: 10, mode: 'sum', reward: 900, metric: esc },
  { id: 'w-50k', text: 'Stel in totaal €50.000 veilig', target: 50000, mode: 'sum', reward: 1000, metric: (s) => s.secured },
  { id: 'w-vault8', text: 'Kraak 8 kluizen', target: 8, mode: 'sum', reward: 900, metric: (s) => s.vaults },
  { id: 'w-bank', text: 'Ontsnap 3 keer uit de bank', target: 3, mode: 'sum', reward: 1100, metric: (s) => (s.escaped && s.locationId === 'bank' ? 1 : 0) },
  { id: 'w-s', text: 'Haal rang S of hoger', target: 1, mode: 'max', reward: 1200, metric: (s) => (s.escaped && RANKS.indexOf(rankFor(scoreOf(s), locationById(s.locationId).par)) >= 3 ? 1 : 0) },
  { id: 'w-ghost3', text: 'Ontsnap 3 keer zonder gezien te worden', target: 3, mode: 'sum', reward: 1000, metric: (s) => (s.escaped && !s.spotted ? 1 : 0) },
]

export const challengeById = (id: string) => [...DAILY, ...WEEKLY].find((c) => c.id === id)

const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return `${t.getUTCFullYear()}-w${Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)}`
}

function seededPick(pool: ChallengeDef[], key: string, n: number) {
  let h = 2166136261
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const ids = pool.map((c) => c.id)
  for (let i = ids.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    const j = Math.abs(h) % (i + 1)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.slice(0, n)
}

export function refreshChallenges(p: Profile): Profile {
  const dk = dayKey()
  const wk = weekKey()
  const next = { ...p }
  if (p.daily.key !== dk) next.daily = { key: dk, ids: seededPick(DAILY, dk, 3), progress: {}, done: {} }
  if (p.weekly.key !== wk) next.weekly = { key: wk, ids: seededPick(WEEKLY, wk, 3), progress: {}, done: {} }
  return next
}

export type AchievementDef = { id: string; name: string; text: string; check: (p: Profile, s: RunStats | null) => boolean }

const allCollected = (p: Profile) => LOCATIONS.every((l) => RARITY_ORDER.every((r) => (p.collection[collectionId(l.id, r)] ?? 0) > 0))
const collectedCount = (p: Profile) => Object.values(p.collection).filter((n) => n > 0).length

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first', name: 'Eerste klus', text: 'Ontsnap voor het eerst.', check: (p) => p.totals.escapes >= 1 },
  { id: 'esc10', name: 'Vaste klant', text: 'Ontsnap 10 keer.', check: (p) => p.totals.escapes >= 10 },
  { id: 'esc50', name: 'Beroepscrimineel', text: 'Ontsnap 50 keer.', check: (p) => p.totals.escapes >= 50 },
  { id: 'esc100', name: 'Legende van Gaafstad', text: 'Ontsnap 100 keer.', check: (p) => p.totals.escapes >= 100 },
  { id: 'bust', name: 'Oeps', text: 'Word voor het eerst gepakt.', check: (p) => p.totals.busts >= 1 },
  { id: 'sec10k', name: 'Spaarpot', text: 'Stel in totaal €10.000 veilig.', check: (p) => p.totals.secured >= 10000 },
  { id: 'sec100k', name: 'Ton op zak', text: 'Stel in totaal €100.000 veilig.', check: (p) => p.totals.secured >= 100000 },
  { id: 'sec1m', name: 'Miljonair', text: 'Stel in totaal €1.000.000 veilig.', check: (p) => p.totals.secured >= 1000000 },
  { id: 'haul10k', name: 'Grote vangst', text: 'Stel €10.000 veilig in één overval.', check: (_, s) => !!s?.escaped && s.secured >= 10000 },
  { id: 'haul30k', name: 'Megaklus', text: 'Stel €30.000 veilig in één overval.', check: (_, s) => !!s?.escaped && s.secured >= 30000 },
  { id: 'shop', name: 'Snaaier', text: 'Ontsnap uit de nachtwinkel.', check: (p) => p.records.shop.escapes >= 1 },
  { id: 'jeweler', name: 'Glinster', text: 'Ontsnap uit de juwelier.', check: (p) => p.records.jeweler.escapes >= 1 },
  { id: 'bank', name: 'Bankdirecteur', text: 'Ontsnap uit de bank.', check: (p) => p.records.bank.escapes >= 1 },
  { id: 'casino', name: 'Huis wint niet', text: 'Ontsnap uit het casino.', check: (p) => p.records.casino.escapes >= 1 },
  { id: 'rankS', name: 'Strak werk', text: 'Haal rang S.', check: (p) => LOCATIONS.some((l) => RANKS.indexOf(p.records[l.id].rank ?? 'C') >= 3) },
  { id: 'rankSS', name: 'Perfectie', text: 'Haal rang S+.', check: (p) => LOCATIONS.some((l) => p.records[l.id].rank === 'S+') },
  { id: 'allS', name: 'Meesterdief', text: 'Haal rang S op alle locaties.', check: (p) => LOCATIONS.every((l) => RANKS.indexOf(p.records[l.id].rank ?? 'C') >= 3) },
  { id: 'ghost', name: 'Spook', text: 'Ontsnap zonder gezien te worden.', check: (p) => p.totals.ghosts >= 1 },
  { id: 'ghost10', name: 'Onzichtbaar', text: 'Ontsnap 10 keer zonder gezien te worden.', check: (p) => p.totals.ghosts >= 10 },
  { id: 'vault1', name: 'Krakertje', text: 'Kraak je eerste kluis.', check: (p) => p.totals.vaults >= 1 },
  { id: 'vault25', name: 'Kluizenkoning', text: 'Kraak 25 kluizen.', check: (p) => p.totals.vaults >= 25 },
  { id: 'secret', name: 'Geheim gevonden', text: 'Kraak een geheime kluis.', check: (_, s) => !!s?.escaped && locationById(s.locationId).theme === 'casino' && s.items.some((i) => i.rarity === 'mythic') },
  { id: 'gadget25', name: 'Gadgetfan', text: 'Gebruik 25 gadgets.', check: (p) => p.totals.gadgets >= 25 },
  { id: 'combo5', name: 'Op dreef', text: 'Haal een kombo van 5.', check: (p) => p.bestCombo >= 5 },
  { id: 'combo10', name: 'Niet te stoppen', text: 'Haal een kombo van 10.', check: (p) => p.bestCombo >= 10 },
  { id: 'greed', name: 'Hebberig', text: 'Ontsnap met 100% hebzucht.', check: (p) => p.totals.greedEscapes >= 1 },
  { id: 'streak3', name: 'Lekker bezig', text: 'Ontsnap 3 keer op rij.', check: (p) => p.bestStreak >= 3 },
  { id: 'streak10', name: 'Onaantastbaar', text: 'Ontsnap 10 keer op rij.', check: (p) => p.bestStreak >= 10 },
  { id: 'mythic', name: 'Mythisch', text: 'Stel een mythisch voorwerp veilig.', check: (p) => LOCATIONS.some((l) => (p.collection[collectionId(l.id, 'mythic')] ?? 0) > 0) },
  { id: 'jackpot', name: 'Jackpot!', text: 'Stel een jackpot veilig.', check: (p) => p.totals.jackpots >= 1 },
  { id: 'book10', name: 'Verzamelaar', text: 'Vul 10 plekken in het verzamelboek.', check: (p) => collectedCount(p) >= 10 },
  { id: 'book', name: 'Compleet', text: 'Vul het hele verzamelboek.', check: (p) => allCollected(p) },
  { id: 'outfit', name: 'Nieuwe look', text: 'Koop je eerste outfit.', check: (p) => p.totals.outfits >= 1 },
  { id: 'wardrobe', name: 'Garderobe', text: 'Speel alle outfits vrij.', check: (p) => OUTFITS.every((o) => p.owned.includes(o.id)) },
  { id: 'lvl5', name: 'Level 5', text: 'Bereik level 5.', check: (p) => levelInfo(p.xp).level >= 5 },
  { id: 'lvl10', name: 'Level 10', text: 'Bereik level 10.', check: (p) => levelInfo(p.xp).level >= 10 },
  { id: 'late', name: 'Op het nippertje', text: 'Ontsnap met minder dan 5 seconden over.', check: (_, s) => !!s?.escaped && locationById(s.locationId).time - s.time < 5 },
  { id: 'missions12', name: 'Opdrachtgever', text: 'Haal 12 opdrachten.', check: (p) => missionsDone(p) >= 12 },
  { id: 'missionsAll', name: 'Meesterdief', text: 'Haal alle opdrachten.', check: (p) => missionsDone(p) >= MISSION_TOTAL },
  { id: 'alarm', name: 'Alles of niets', text: 'Ontsnap op beveiligingsniveau 5.', check: (_, s) => !!s?.escaped && s.security >= 5 },
]

export type MissionDef = { id: string; text: string; reward: number; check: (s: RunStats) => boolean }

const ghost = (s: RunStats) => !s.spotted
const noGadgets = (s: RunStats) => s.gadgets === 0
const vaults = (n: number) => (s: RunStats) => s.vaults >= n
const within = (sec: number) => (s: RunStats) => s.time <= sec
const combo = (n: number) => (s: RunStats) => s.maxCombo >= n
const haul = (n: number) => (s: RunStats) => s.secured >= n
const loot = (n: number) => (s: RunStats) => s.items.length >= n
const calm = (lvl: number) => (s: RunStats) => s.security <= lvl
const rare = (r: Rarity) => (s: RunStats) => s.items.some((i) => RARITY_ORDER.indexOf(i.rarity) >= RARITY_ORDER.indexOf(r))
const fullGreed = (s: RunStats) => s.maxGreed >= 0.999

type MissionSpec = [text: string, reward: number, check: (s: RunStats) => boolean]

const MISSION_SPECS: Record<LocationId, MissionSpec[]> = {
  shop: [
    ['Kraak de kluis', 100, vaults(1)],
    ['Ontsnap binnen 1:30', 150, within(90)],
    ['Blijf ongezien', 200, ghost],
  ],
  gas: [
    ['Steel 5 buitjes', 120, loot(5)],
    ['Gebruik geen gadgets', 150, noGadgets],
    ['Stel €3.500 veilig', 250, haul(3500)],
  ],
  jeweler: [
    ['Kraak beide kluizen', 200, vaults(2)],
    ['Steel iets episch', 250, rare('epic')],
    ['Blijf ongezien', 350, ghost],
  ],
  market: [
    ['Haal een kombo van 4', 200, combo(4)],
    ['Ontsnap binnen 1:50', 250, within(110)],
    ['Stel €6.000 veilig', 350, haul(6000)],
  ],
  watch: [
    ['Kraak beide kluizen', 250, vaults(2)],
    ['Ontsnap met volle hebzucht', 300, fullGreed],
    ['Houd het alarm op niveau 1', 400, calm(1)],
  ],
  bank: [
    ['Kraak alle 3 kluizen', 300, vaults(3)],
    ['Gebruik geen gadgets', 350, noGadgets],
    ['Stel €14.000 veilig', 500, haul(14000)],
  ],
  museum: [
    ['Steel iets legendarisch', 400, rare('legendary')],
    ['Haal een kombo van 6', 450, combo(6)],
    ['Blijf ongezien', 700, ghost],
  ],
  depot: [
    ['Kraak alle 4 kluizen', 400, vaults(4)],
    ['Ontsnap binnen 2:30', 450, within(150)],
    ['Steel 7 buitjes', 500, loot(7)],
  ],
  casino: [
    ['Kraak 3 kluizen, ook de geheime', 450, vaults(3)],
    ['Houd het alarm op niveau 2', 500, calm(2)],
    ['Stel €25.000 veilig', 700, haul(25000)],
  ],
  poker: [
    ['Haal een kombo van 8', 500, combo(8)],
    ['Gebruik geen gadgets', 550, noGadgets],
    ['Blijf ongezien', 800, ghost],
  ],
  vault: [
    ['Kraak 8 kluizen', 600, vaults(8)],
    ['Ontsnap binnen 3:20', 700, within(200)],
    ['Stel €50.000 veilig', 1000, haul(50000)],
  ],
  kiosk: [
    ['Kraak de kluis', 120, vaults(1)],
    ['Stel €3.500 veilig', 200, haul(3500)],
    ['Blijf ongezien', 250, ghost],
  ],
  harbor: [
    ['Kraak de verborgen kluis', 300, vaults(2)],
    ['Steel 7 buitjes', 250, loot(7)],
    ['Houd het alarm op niveau 1', 400, calm(1)],
  ],
  lab: [
    ['Kraak beide kluizen', 350, vaults(2)],
    ['Steel iets legendarisch', 400, rare('legendary')],
    ['Gebruik geen gadgets', 500, noGadgets],
  ],
  marina: [
    ['Haal een kombo van 6', 450, combo(6)],
    ['Stel €16.000 veilig', 600, haul(16000)],
    ['Blijf ongezien', 800, ghost],
  ],
  mint: [
    ['Kraak alle 3 kluizen', 600, vaults(3)],
    ['Ontsnap binnen 3:30', 700, within(210)],
    ['Stel €28.000 veilig', 1000, haul(28000)],
  ],
  tower: [
    ['Kraak 4 kluizen, ook de geheime', 700, vaults(4)],
    ['Steel iets mythisch', 800, rare('mythic')],
    ['Blijf ongezien', 1200, ghost],
  ],
}

export const MISSIONS: Record<LocationId, MissionDef[]> = Object.fromEntries(
  LOCATIONS.map((l) => [l.id, MISSION_SPECS[l.id].map(([text, reward, check], i) => ({ id: `${l.id}-${i}`, text, reward, check }))]),
) as Record<LocationId, MissionDef[]>

export const MISSION_TOTAL = LOCATIONS.length * 3

export const missionsDone = (p: Profile, id?: LocationId) =>
  (id ? MISSIONS[id] : Object.values(MISSIONS).flat()).filter((m) => p.missions[m.id]).length

export function scoreOf(s: RunStats) {
  return s.escaped ? Math.round(s.secured * s.comboMult) : 0
}

export type RunSummary = {
  stats: RunStats
  aborted: boolean
  score: number
  rank: Rank | null
  xp: number
  coins: number
  streak: number
  streakBonus: string | null
  levelBefore: number
  levelAfter: number
  challenges: string[]
  missions: string[]
  achievements: string[]
  records: string[]
  newItems: string[]
  /** Keys, fragments and level rewards earned this run. */
  rewards: string[]
  vault: string | null
}

function unlockOutfits(p: Profile) {
  const level = levelInfo(p.xp).level
  for (const o of OUTFITS) {
    if (!o.unlock || p.owned.includes(o.id)) continue
    if ((o.unlock.type === 'level' && level >= o.unlock.value) || (o.unlock.type === 'streak' && p.bestStreak >= o.unlock.value)) p.owned = [...p.owned, o.id]
  }
}

export function finishRun(prev: Profile, s: RunStats, ctx: { vault?: VaultHeistId } = {}): { profile: Profile; summary: RunSummary } {
  const p: Profile = structuredClone(refreshChallenges(prev))
  const loc = locationById(s.locationId)
  const vault = vaultHeistById(ctx.vault)
  const levelBefore = levelInfo(p.xp).level
  const rewards: string[] = []

  // Driving off with an empty bag is a cancelled heist: it must not farm streaks, records or achievements.
  if (s.escaped && s.secured <= 0) {
    p.totals.runs++
    p.totals.gadgets += s.gadgets
    return {
      profile: p,
      summary: { stats: s, aborted: true, score: 0, rank: null, xp: 0, coins: 0, streak: p.streak, streakBonus: null, levelBefore, levelAfter: levelBefore, challenges: [], missions: [], achievements: [], records: [], newItems: [], rewards: [], vault: vault?.name ?? null },
    }
  }
  const score = scoreOf(s)
  const rank = s.escaped ? rankFor(score, loc.par) : null
  const records: string[] = []
  const newItems: string[] = []
  let streakBonus: string | null = null

  p.totals.runs++
  if (s.escaped) {
    p.streak++
    p.totals.escapes++
    p.totals.secured += s.secured
    p.totals.loot += s.items.length
    if (!s.spotted) p.totals.ghosts++
    if (s.maxGreed >= 0.999) p.totals.greedEscapes++
    if (s.items.some((i) => i.jackpot)) p.totals.jackpots++
    for (const it of s.items) {
      const key = collectionId(s.locationId, it.rarity)
      if (!p.collection[key]) newItems.push(loc.items[it.rarity])
      p.collection[key] = (p.collection[key] ?? 0) + 1
    }
    // Key-vault loot is multiplied, so it must not count toward the base level's records or goal.
    const rec = vault ? emptyRecord() : p.records[s.locationId]
    rec.escapes++
    if (s.secured > rec.best) {
      if (!vault && rec.best < loc.goal && s.secured >= loc.goal) records.push(`Doel gehaald: ${loc.name}`)
      rec.best = s.secured
    }
    if (score > rec.score) {
      if (rec.score > 0) records.push(`Hoogste score ${loc.name}`)
      rec.score = score
    }
    if (rec.time === 0 || s.time < rec.time) {
      if (rec.time > 0) records.push(`Snelste ontsnapping ${loc.name}`)
      rec.time = s.time
    }
    if (rank && (!rec.rank || RANKS.indexOf(rank) > RANKS.indexOf(rec.rank))) rec.rank = rank
    if (s.secured > p.biggestHaul) {
      if (p.biggestHaul > 0) records.push('Grootste buit ooit')
      p.biggestHaul = s.secured
    }
  } else {
    p.streak = 0
    p.totals.busts++
  }
  p.totals.vaults += s.vaults
  p.totals.gadgets += s.gadgets
  if (s.maxCombo > p.bestCombo) {
    if (p.bestCombo > 0) records.push('Hoogste kombo')
    p.bestCombo = s.maxCombo
  }
  if (p.streak > p.bestStreak) p.bestStreak = p.streak

  const streakMult = s.escaped ? 1 + Math.min(p.streak - 1, 5) * 0.1 : 0
  let coins = Math.round((score / 40) * streakMult)
  let xp = s.escaped ? Math.round(score / 10) + 50 : 15
  if (s.escaped && p.streak === 3) {
    coins += 250
    streakBonus = '3 op rij: +250 munten'
  } else if (s.escaped && p.streak === 5) {
    coins += 500
    streakBonus = '5 op rij: +500 munten en de Bobcat-outfit'
  } else if (s.escaped && p.streak > 0 && p.streak % 10 === 0) {
    coins += 1500
    streakBonus = `${p.streak} op rij: +1.500 munten`
  } else if (s.escaped && p.streak > 1) {
    streakBonus = `${p.streak} op rij: +${Math.round((streakMult - 1) * 100)}% munten`
  }

  const challenges: string[] = []
  for (const set of [p.daily, p.weekly]) {
    for (const id of set.ids) {
      const def = challengeById(id)
      if (!def || set.done[id]) continue
      const value = def.metric(s)
      set.progress[id] = def.mode === 'sum' ? (set.progress[id] ?? 0) + value : Math.max(set.progress[id] ?? 0, value)
      if (set.progress[id] >= def.target) {
        set.done[id] = true
        coins += def.reward
        const tier = set === p.weekly ? 'zilver' : 'brons'
        p.frags[tier] += 2
        challenges.push(`${def.text} (+${def.reward}, +2 ${tier === 'zilver' ? 'zilveren' : 'bronzen'} delen)`)
      }
    }
  }

  const missions: string[] = []
  if (s.escaped && !vault) {
    for (const m of MISSIONS[s.locationId]) {
      if (p.missions[m.id] || !m.check(s)) continue
      p.missions[m.id] = Date.now()
      coins += m.reward
      missions.push(`${m.text} (+${m.reward})`)
    }
  }

  if (s.escaped) {
    if (vault) {
      coins += vault.reward.coins
      rewards.push(...grant(p, { keys: vault.reward.keys, frags: vault.reward.frags }))
    }
    const drops: Partial<Wallet> = { brons: s.spotted ? 1 : 2 }
    if (!s.spotted || (loc.difficulty >= 3 && Math.random() < 0.3)) drops.zilver = 1
    if ((loc.extreme || vault) && Math.random() < 0.15) drops.goud = 1
    rewards.push(...grant(p, { frags: drops }))
  }

  const bonus = prestigeBonus(p.prestige)
  coins = Math.round(coins * teamMods(p).coins * bonus)
  xp = Math.round(xp * bonus)
  p.coins += coins
  p.xp += xp
  const levelAfter = levelInfo(p.xp).level
  for (let lvl = p.levelPaid + 1; lvl <= levelAfter; lvl++) {
    const r = levelReward(lvl)
    rewards.push(`Level ${lvl}: ${r.text}`)
    grant(p, r)
  }
  p.levelPaid = Math.max(p.levelPaid, levelAfter)
  unlockOutfits(p)

  const achievements: string[] = []
  for (const a of ACHIEVEMENTS) {
    if (p.achievements[a.id]) continue
    if (a.check(p, s)) {
      p.achievements[a.id] = Date.now()
      achievements.push(a.name)
    }
  }

  return {
    profile: p,
    summary: {
      stats: s,
      aborted: false,
      score,
      rank,
      xp,
      coins,
      streak: p.streak,
      streakBonus,
      levelBefore,
      levelAfter,
      challenges,
      missions,
      achievements,
      records,
      newItems,
      rewards,
      vault: vault?.name ?? null,
    },
  }
}

const tierWord = (t: (typeof KEY_TIERS)[number]) => (t === 'brons' ? 'bronzen' : t === 'zilver' ? 'zilveren' : 'gouden')

/** Adds coins, keys and fragments; returns readable lines for the end screen. */
function grant(p: Profile, r: { coins?: number; keys?: Partial<Wallet>; frags?: Partial<Wallet> }) {
  const lines: string[] = []
  if (r.coins) p.coins += r.coins
  for (const t of KEY_TIERS) {
    const k = r.keys?.[t] ?? 0
    const f = r.frags?.[t] ?? 0
    if (k > 0) {
      p.keys[t] += k
      lines.push(`+${k} ${tierWord(t)} sleutel`)
    }
    if (f > 0) {
      p.frags[t] += f
      lines.push(`+${f} ${tierWord(t)} ${f === 1 ? 'deel' : 'delen'}`)
    }
  }
  return lines
}

export function teamMods(p: Profile): RunMods {
  const m = neutralMods()
  for (const id of p.team) {
    const def = crewById(id)
    const lvl = p.crew[id]
    if (def && lvl) def.apply(m, lvl)
  }
  return m
}

/** Crew modifiers combined with a key vault's loot and guard multipliers. */
export function runMods(p: Profile, vaultId?: VaultHeistId | null): RunMods {
  const m = teamMods(p)
  const v = vaultHeistById(vaultId)
  if (v) {
    m.loot *= v.loot
    m.guardSpeed *= v.guards
  }
  return m
}

export function convertFragments(prev: Profile, tier: (typeof KEY_TIERS)[number]): Profile | null {
  const need = KEY_INFO[tier].frags
  if (prev.frags[tier] < need) return null
  const p: Profile = structuredClone(prev)
  p.frags[tier] -= need
  p.keys[tier] += 1
  return p
}

/** Spends the vault's keys up front, so restarting can't reuse them. */
export function spendVaultKeys(prev: Profile, id: VaultHeistId): Profile | null {
  const v = vaultHeistById(id)
  if (!v || levelInfo(prev.xp).level < v.minLevel || !canAfford(prev.keys, v.cost)) return null
  const p: Profile = structuredClone(prev)
  for (const t of KEY_TIERS) p.keys[t] -= v.cost[t] ?? 0
  return p
}

export function hireOrUpgrade(prev: Profile, id: string): Profile | null {
  const def = crewById(id)
  if (!def) return null
  const lvl = prev.crew[id] ?? 0
  if (lvl >= 3 || levelInfo(prev.xp).level < def.unlock || prev.coins < def.costs[lvl]) return null
  const p: Profile = structuredClone(prev)
  p.coins -= def.costs[lvl]
  p.crew[id] = lvl + 1
  if (lvl === 0 && p.team.length < teamSlots(levelInfo(p.xp).level)) p.team.push(id)
  return p
}

export function toggleTeam(prev: Profile, id: string): Profile | null {
  if (!prev.crew[id]) return null
  const p: Profile = structuredClone(prev)
  if (p.team.includes(id)) p.team = p.team.filter((x) => x !== id)
  else if (p.team.length < teamSlots(levelInfo(p.xp).level)) p.team.push(id)
  else return null
  return p
}

export const todayKey = () => new Date().toISOString().slice(0, 10)

/** One login reward per calendar day; skipping a day never resets the track. */
export function claimLogin(prev: Profile): { profile: Profile; text: string } | null {
  const today = todayKey()
  if (prev.login.last === today) return null
  const p: Profile = structuredClone(prev)
  const idx = p.login.day % LOGIN_TRACK.length
  const r = LOGIN_TRACK[idx]
  grant(p, r)
  p.login = { day: idx + 1, last: today }
  return { profile: p, text: r.text }
}

export const canPrestige = (p: Profile) => levelInfo(p.xp).level >= MAX_LEVEL && p.prestige < MAX_PRESTIGE

/** Optional: XP back to 0 for a permanent +5% coins and XP. Everything else is kept. */
export function doPrestige(prev: Profile): Profile | null {
  if (!canPrestige(prev)) return null
  const p: Profile = structuredClone(prev)
  p.prestige++
  p.xp = 0
  p.levelPaid = 1
  p.team = p.team.slice(0, teamSlots(1))
  return p
}

export function buyOutfit(prev: Profile, id: string): Profile | null {
  const o = OUTFITS.find((x) => x.id === id)
  if (!o || o.unlock || prev.owned.includes(id) || prev.coins < o.cost) return null
  const p: Profile = structuredClone(prev)
  p.coins -= o.cost
  p.owned.push(id)
  p.outfit = id
  p.totals.outfits++
  for (const a of ACHIEVEMENTS) if (!p.achievements[a.id] && a.check(p, null)) p.achievements[a.id] = Date.now()
  return p
}
