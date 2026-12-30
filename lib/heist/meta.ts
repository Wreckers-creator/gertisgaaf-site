import { LOCATIONS, type LocationDef, type LocationId } from './data'

export type KeyTier = 'brons' | 'zilver' | 'goud'
export const KEY_TIERS: KeyTier[] = ['brons', 'zilver', 'goud']

export const KEY_INFO: Record<KeyTier, { name: string; rarity: string; frags: number; color: string; text: string }> = {
  brons: { name: 'Bronzen sleutel', rarity: 'Gewoon', frags: 5, color: '#c98a4b', text: 'Opent de kleine geheime kluis.' },
  zilver: { name: 'Zilveren sleutel', rarity: 'Zeldzaam', frags: 8, color: '#cbd5e1', text: 'Opent de zilveren kluis en de diamantkamer.' },
  goud: { name: 'Gouden sleutel', rarity: 'Legendarisch', frags: 10, color: '#fbbf24', text: 'Opent de ondergrondse kluis. Zeldzaam en veel waard.' },
}

export type Wallet = Record<KeyTier, number>
export const emptyWallet = (): Wallet => ({ brons: 0, zilver: 0, goud: 0 })

/** Drop chances per successful escape; shown to the player as-is. */
export const DROP_TABLE: { tier: KeyTier; text: string }[] = [
  { tier: 'brons', text: 'Elke ontsnapping met buit: 1 bronzen deel (2 bij ongezien).' },
  { tier: 'zilver', text: 'Moeilijke levels (3+ sterren): 30% kans op een zilveren deel. Ongezien: altijd 1.' },
  { tier: 'goud', text: 'Extreme levels en kluizen: 15% kans op een gouden deel.' },
]

/* ---------------------------------------------------------------- crew */

export type CrewId = 'hacker' | 'chauffeur' | 'planner' | 'inbreker' | 'specialist' | 'onderhandelaar'

export type RunMods = {
  time: number
  camsOff: number
  vision: number
  guardSpeed: number
  loot: number
  coins: number
}

export const neutralMods = (): RunMods => ({ time: 0, camsOff: 0, vision: 1, guardSpeed: 1, loot: 1, coins: 1 })

export type CrewDef = {
  id: CrewId
  name: string
  role: string
  initials: string
  color: string
  unlock: number
  /** Coin cost to hire (index 0) and to upgrade to level 2 and 3. */
  costs: [number, number, number]
  effect: (lvl: number) => string
  apply: (m: RunMods, lvl: number) => void
}

export const CREW: CrewDef[] = [
  {
    id: 'chauffeur', name: 'Sem', role: 'Chauffeur', initials: 'SE', color: '#38bdf8', unlock: 2, costs: [400, 900, 2000],
    effect: (l) => `+${l * 10} seconden tijd`,
    apply: (m, l) => { m.time += l * 10 },
  },
  {
    id: 'hacker', name: 'Nina', role: 'Hacker', initials: 'NI', color: '#a78bfa', unlock: 4, costs: [700, 1500, 3200],
    effect: (l) => `Camera's de eerste ${[0, 8, 14, 20][l]} sec uit`,
    apply: (m, l) => { m.camsOff = Math.max(m.camsOff, [0, 8, 14, 20][l]) },
  },
  {
    id: 'planner', name: 'Iris', role: 'Planner', initials: 'IR', color: '#34d399', unlock: 6, costs: [900, 2000, 4200],
    effect: (l) => `Bewakers zien ${l * 6}% minder ver`,
    apply: (m, l) => { m.vision *= 1 - l * 0.06 },
  },
  {
    id: 'inbreker', name: 'Daan', role: 'Inbreker', initials: 'DA', color: '#f59e0b', unlock: 9, costs: [1200, 2600, 5500],
    effect: (l) => `Alle buit ${l * 5}% meer waard`,
    apply: (m, l) => { m.loot *= 1 + l * 0.05 },
  },
  {
    id: 'specialist', name: 'Mo', role: 'Specialist', initials: 'MO', color: '#f87171', unlock: 12, costs: [1500, 3200, 7000],
    effect: (l) => `Bewakers ${l * 4}% trager`,
    apply: (m, l) => { m.guardSpeed *= 1 - l * 0.04 },
  },
  {
    id: 'onderhandelaar', name: 'Lisa', role: 'Onderhandelaar', initials: 'LI', color: '#f472b6', unlock: 15, costs: [1800, 3800, 8000],
    effect: (l) => `+${l * 10}% munten na afloop`,
    apply: (m, l) => { m.coins *= 1 + l * 0.1 },
  },
]

export const crewById = (id: string) => CREW.find((c) => c.id === id)
export const teamSlots = (level: number) => (level >= 18 ? 3 : level >= 8 ? 2 : 1)

/* ---------------------------------------------------------- key vaults */

export type VaultHeistId = 'kluisje' | 'zilverkluis' | 'diamant' | 'ondergronds'

export type VaultHeist = {
  id: VaultHeistId
  name: string
  text: string
  base: LocationId
  minLevel: number
  cost: Partial<Wallet>
  loot: number
  guards: number
  timeCut: number
  reward: { coins: number; keys?: Partial<Wallet>; frags?: Partial<Wallet> }
}

export const VAULT_HEISTS: VaultHeist[] = [
  {
    id: 'kluisje', name: 'Kleine geheime kluis', text: 'Rustige nacht, dubbele buit.', base: 'jeweler', minLevel: 3,
    cost: { brons: 1 }, loot: 2, guards: 1, timeCut: 0,
    reward: { coins: 400, frags: { zilver: 2 } },
  },
  {
    id: 'zilverkluis', name: 'Zilveren kluis', text: 'Meer bewaking, 2,5x buit.', base: 'bank', minLevel: 8,
    cost: { zilver: 1 }, loot: 2.5, guards: 1.08, timeCut: 10,
    reward: { coins: 1200, frags: { zilver: 3, goud: 1 } },
  },
  {
    id: 'diamant', name: 'Diamantkamer', text: 'Snelle bewakers, 3x buit.', base: 'casino', minLevel: 14,
    cost: { zilver: 2 }, loot: 3, guards: 1.12, timeCut: 15,
    reward: { coins: 2500, frags: { goud: 3 } },
  },
  {
    id: 'ondergronds', name: 'Ondergrondse kluis', text: 'Het zwaarste wat er is. 4x buit.', base: 'vault', minLevel: 22,
    cost: { goud: 2 }, loot: 4, guards: 1.18, timeCut: 25,
    reward: { coins: 6000, keys: { zilver: 1 }, frags: { goud: 4 } },
  },
]

export const vaultHeistById = (id: string | null | undefined) => VAULT_HEISTS.find((v) => v.id === id)

export const canAfford = (w: Wallet, cost: Partial<Wallet>) => KEY_TIERS.every((t) => w[t] >= (cost[t] ?? 0))

export const costLabel = (cost: Partial<Wallet>) =>
  KEY_TIERS.filter((t) => cost[t]).map((t) => `${cost[t]} ${t === 'brons' ? 'bronzen' : t === 'zilver' ? 'zilveren' : 'gouden'}`).join(' + ') + ' sleutel' + (Object.values(cost).reduce((a, b) => a + (b ?? 0), 0) > 1 ? 's' : '')

/** The location the engine plays: same map, tougher guards, shorter clock. */
export function vaultLocation(v: VaultHeist): LocationDef {
  const base = LOCATIONS.find((l) => l.id === v.base) ?? LOCATIONS[0]
  return { ...base, name: v.name, time: base.time - v.timeCut, extreme: base.extreme || v.guards >= 1.12 }
}

/* ------------------------------------------------------ levels & unlocks */

export const MAX_LEVEL = 30

export type LevelReward = { text: string; keys?: Partial<Wallet>; frags?: Partial<Wallet>; coins?: number }

/** What every player level unlocks or pays out. Shown as "next unlock". */
export function levelReward(level: number): LevelReward {
  const crew = CREW.find((c) => c.unlock === level)
  const vault = VAULT_HEISTS.find((v) => v.minLevel === level)
  const parts: string[] = []
  const r: LevelReward = { text: '' }
  if (crew) parts.push(`${crew.role} ${crew.name}`)
  if (vault) parts.push(vault.name)
  if (level === 8 || level === 18) parts.push('extra teamplek')
  if (level === MAX_LEVEL) parts.push('Prestige')
  if (level % 5 === 0) {
    r.keys = { goud: 1 }
    parts.push('gouden sleutel')
  } else if (level % 3 === 0) {
    r.keys = { zilver: 1 }
    parts.push('zilveren sleutel')
  } else {
    r.keys = { brons: 1 }
    parts.push('bronzen sleutel')
  }
  r.coins = 100 * level
  r.text = parts.join(' + ')
  return r
}

/* ---------------------------------------------------------- daily login */

export const LOGIN_TRACK: { text: string; coins?: number; keys?: Partial<Wallet>; frags?: Partial<Wallet> }[] = [
  { text: '200 munten', coins: 200 },
  { text: '2 bronzen delen', frags: { brons: 2 } },
  { text: '400 munten', coins: 400 },
  { text: 'Bronzen sleutel', keys: { brons: 1 } },
  { text: '2 zilveren delen', frags: { zilver: 2 } },
  { text: '800 munten', coins: 800 },
  { text: 'Zilveren sleutel + gouden deel', keys: { zilver: 1 }, frags: { goud: 1 } },
]

/* ------------------------------------------------------------- prestige */

export const MAX_PRESTIGE = 10
export const prestigeBonus = (prestige: number) => 1 + Math.min(prestige, MAX_PRESTIGE) * 0.05
