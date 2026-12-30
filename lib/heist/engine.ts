import {
  GADGETS,
  type HeistEventId,
  type LocationDef,
  type Outfit,
  RARITY,
  RARITY_ORDER,
  type Rarity,
  formatMoney,
  formatTime,
} from './data'
import type { RunStats } from './progress'
import type { RunMods } from './meta'
import { sfx } from './sfx'

export type HeistInput = { x: number; y: number; sprint: boolean; act: boolean }

type V = { x: number; y: number }
type GState = 'patrol' | 'suspicious' | 'investigate' | 'chase' | 'search' | 'return'
type Guard = V & {
  facing: number
  state: GState
  route: V[]
  wp: number
  dir: 1 | -1
  path: V[]
  pathKey: number
  sus: number
  timer: number
  target: V | null
  lastSeen: V | null
  lostFor: number
  searchBase: number
  heatGiven: boolean
  homeFacing: number
  phase: number
}
type Cam = V & { angle: number; speed: number; meter: number; cooldown: number; disabled: number }
type LootItem = { rarity: Rarity; value: number; jackpot: boolean }
type Loot = V & LootItem & { taken: boolean }
type Vault = V & { hidden: boolean; revealed: boolean; cracked: boolean; jammed: boolean; misses: number; contents: LootItem[] }
type Particle = V & { vx: number; vy: number; life: number; max: number; color: string; size: number; kind: 'spark' | 'ring' | 'smoke' }
type FloatText = V & { text: string; color: string; life: number }
type Target = { kind: 'loot'; ref: Loot } | { kind: 'vault'; ref: Vault } | { kind: 'exit' } | { kind: 'stash' } | null
type Laser = V & { phase: number; horiz: boolean }

const LASER_CYCLE = 3.4
const LASER_ON = 1.9

const TAU = Math.PI * 2
const STATIC_TS = 72
const LIGHT_RES = 1

function shade(hex: string, amt: number) {
  if (hex[0] !== '#' || hex.length !== 7) return hex
  const n = parseInt(hex.slice(1), 16)
  const target = amt < 0 ? 0 : 255
  const p = Math.abs(amt)
  const mix = (c: number) => Math.round(c + (target - c) * p)
  return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`
}
const GUARD_FOV = 1.25
const CAM_FOV = 0.85
const START_GRACE = 3
const wrap = (a: number) => {
  a = (a + Math.PI) % TAU
  if (a < 0) a += TAU
  return a - Math.PI
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y)

export type EngineOptions = {
  canvas: HTMLCanvasElement
  loc: LocationDef
  outfit: Outfit
  eventId: HeistEventId
  jackpot: boolean
  touch: boolean
  /** Crew and key-vault modifiers; omitted means a plain run. */
  mods?: RunMods
  onEnd: (stats: RunStats) => void
  onFrame?: (e: HeistEngine) => void
}

export class HeistEngine {
  readonly input: HeistInput = { x: 0, y: 0, sprint: false, act: false }
  private gadgetQueue: number[] = []
  private o: EngineOptions
  private ctx: CanvasRenderingContext2D
  private W: number
  private H: number
  private grid: string[]
  private solid: Uint8Array
  private sight: Uint8Array
  private street: Uint8Array
  private player = { x: 0, y: 0, facing: -Math.PI / 2, moving: false, step: 0 }
  private start: V = { x: 0, y: 0 }
  private guards: Guard[] = []
  private cams: Cam[] = []
  private loot: Loot[] = []
  private vaults: Vault[] = []
  private exits: V[] = []
  private exitCenter: V = { x: 0, y: 0 }
  private vans: V[] = []
  private vanCenter: V | null = null
  private lasers: Laser[] = []
  private laserCd = 0
  /** Part of `carried` already loaded into the stash van: it no longer weighs you down. */
  stashed = 0
  private waypoints: Record<string, V> = {}
  private smokes: (V & { r: number; life: number })[] = []
  private decoys: (V & { life: number; ping: number })[] = []
  private particles: Particle[] = []
  private texts: FloatText[] = []
  private banner: { title: string; sub: string; color: string; t: number } | null = null
  private crack: { v: Vault; angle: number; speed: number; target: number; width: number; locked: number; need: number; flash: number } | null = null
  private target: Target = null
  private timeLeft: number
  private elapsed = 0
  private heat = 0
  security = 1
  carried = 0
  private found: LootItem[] = []
  private combo = 0
  private comboTimer = 0
  private maxCombo = 0
  private maxComboMult = 1
  greed = 0
  private maxGreed = 0
  private spotted = false
  private vaultsCracked = 0
  private gadgetsUsed = 0
  private cooldowns = [0, 0, 0, 0]
  private boost = 0
  private flash = 0
  private noiseTimer = 0
  private state: 'play' | 'paused' | 'over' = 'play'
  private overT = 0
  private overWin = false
  private overReason = ''
  private ended = false
  private raf = 0
  private last = 0
  private t = 0
  private view = { w: 0, h: 0, dpr: 1, scale: 40, cx: 0, cy: 0 }
  private layer: HTMLCanvasElement
  private light: HTMLCanvasElement
  private lctx: CanvasRenderingContext2D | null
  private vignette: CanvasGradient | null = null
  private fontDisplay = 'Impact, sans-serif'
  private fontSans = 'system-ui, sans-serif'
  private bfsPrev: Int32Array
  private bfsQueue: Int32Array

  constructor(o: EngineOptions) {
    this.o = o
    const ctx = o.canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas not supported')
    this.ctx = ctx
    this.grid = o.loc.grid
    this.W = this.grid[0].length
    this.H = this.grid.length
    this.solid = new Uint8Array(this.W * this.H)
    this.sight = new Uint8Array(this.W * this.H)
    this.street = new Uint8Array(this.W * this.H)
    this.bfsPrev = new Int32Array(this.W * this.H)
    this.bfsQueue = new Int32Array(this.W * this.H)
    this.timeLeft = o.loc.time + (o.mods?.time ?? 0)
    const cs = getComputedStyle(document.body)
    const display = cs.getPropertyValue('--font-anton').trim()
    const sans = cs.getPropertyValue('--font-inter').trim()
    if (display) this.fontDisplay = `${display}, Impact, sans-serif`
    if (sans) this.fontSans = `${sans}, system-ui, sans-serif`
    this.parse()
    this.layer = this.buildLayer()
    this.light = document.createElement('canvas')
    this.lctx = this.light.getContext('2d')
    this.resize()
    if (o.eventId === 'blackout') this.cams.forEach((c) => (c.disabled = 25))
    const camsOff = o.mods?.camsOff ?? 0
    if (camsOff > 0) this.cams.forEach((c) => (c.disabled = Math.max(c.disabled, camsOff)))
    const intro = o.jackpot ? 'JACKPOT-NACHT' : o.loc.name.toUpperCase()
    this.showBanner(intro, o.jackpot ? 'Zoek de gouden buit met de ster.' : 'Pak de buit en ga naar de vluchtauto.', o.jackpot ? '#fbbf24' : '#ffffff')
  }

  private parse() {
    const { loc, eventId, jackpot } = this.o
    const spots: V[] = []
    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        const c = this.grid[y][x]
        const i = y * this.W + x
        const center = { x: x + 0.5, y: y + 0.5 }
        if (c === '#' || c === 'o' || c === 'V' || c === 'S' || c === 'w') this.solid[i] = 1
        if (c === '#' || c === 'o') this.sight[i] = 1
        if (c === 'r' || c === 'P' || c === 'X' || c === 'Y') this.street[i] = 1
        if (c === 'P') this.start = center
        else if (c === 'X') this.exits.push(center)
        else if (c === 'Y') this.vans.push(center)
        else if (c === 'L') {
          const wallAbove = '#w'.includes(this.grid[y - 1]?.[x] ?? '#')
          const wallBelow = '#w'.includes(this.grid[y + 1]?.[x] ?? '#')
          this.lasers.push({ ...center, horiz: !(wallAbove && wallBelow), phase: (x * 0.73 + y * 1.31) % LASER_CYCLE })
        }
        else if (c === '$') spots.push(center)
        else if (c === 'C') this.cams.push({ ...center, angle: Math.random() * TAU, speed: (Math.random() < 0.5 ? -1 : 1) * rand(0.55, 0.85), meter: 0, cooldown: 0, disabled: 0 })
        else if (c === 'V' || c === 'S') {
          const hidden = c === 'S'
          const contents: LootItem[] = hidden
            ? [this.makeItem('mythic'), this.makeItem('legendary'), this.makeItem('epic')]
            : Array.from({ length: 3 }, (_, k) => this.makeItem(this.rollRarity(k === 0 ? 2 : 1)))
          this.vaults.push({ ...center, hidden, revealed: !hidden, cracked: false, jammed: false, misses: 0, contents })
        } else if (c >= '1' && c <= '9') this.waypoints[c] = center
      }
    }
    this.player.x = this.start.x
    this.player.y = this.start.y
    this.exitCenter = {
      x: this.exits.reduce((s, e) => s + e.x, 0) / this.exits.length,
      y: this.exits.reduce((s, e) => s + e.y, 0) / this.exits.length,
    }
    if (this.vans.length) {
      this.vanCenter = {
        x: this.vans.reduce((s, e) => s + e.x, 0) / this.vans.length,
        y: this.vans.reduce((s, e) => s + e.y, 0) / this.vans.length,
      }
    }
    const shuffled = spots.sort(() => Math.random() - 0.5)
    const keep = Math.max(6, Math.round(shuffled.length * rand(0.78, 0.95)))
    shuffled.slice(0, keep).forEach((s, idx) => {
      const isJackpot = jackpot && idx === 0
      const item = isJackpot ? { ...this.makeItem('legendary'), jackpot: true } : this.makeItem(this.rollRarity(0))
      if (isJackpot) item.value *= 2
      this.loot.push({ ...s, ...item, taken: false })
    })
    const routes = [...loc.guards, ...(eventId === 'double' ? loc.extraGuards : [])]
    routes.forEach((r) => this.addGuard(r))
  }

  private addGuard(routeChars: string, at?: V) {
    const route = [...routeChars].map((c) => this.waypoints[c]).filter(Boolean)
    if (!route.length) return null
    const farFromStart = route.map((_, i) => i).filter((i) => dist(route[i], this.start) >= 6)
    const pool = farFromStart.length ? farFromStart : route.map((_, i) => i)
    const wp = pool[Math.floor(Math.random() * pool.length)]
    const pos = at ?? route[wp]
    const g: Guard = {
      x: pos.x,
      y: pos.y,
      facing: Math.random() * TAU,
      state: 'patrol',
      route,
      wp,
      dir: Math.random() < 0.5 ? 1 : -1,
      path: [],
      pathKey: -1,
      sus: 0,
      timer: 0,
      target: null,
      lastSeen: null,
      lostFor: 0,
      searchBase: 0,
      heatGiven: false,
      homeFacing: Math.random() * TAU,
      phase: Math.random() * TAU,
    }
    this.guards.push(g)
    return g
  }

  private rollRarity(minTier: number): Rarity {
    const w = [...this.o.loc.weights]
    if (this.o.eventId === 'goldrush') for (let i = 1; i < 5; i++) w[i] *= 2.2
    for (let i = 0; i < minTier; i++) w[i] = 0
    const total = w.reduce((a, b) => a + b, 0)
    let r = Math.random() * total
    for (let i = 0; i < 5; i++) {
      r -= w[i]
      if (r <= 0) return RARITY_ORDER[i]
    }
    return RARITY_ORDER[minTier]
  }

  private makeItem(rarity: Rarity): LootItem {
    const def = RARITY[rarity]
    const mult = (this.o.eventId === 'double' ? 1.3 : 1) * (this.o.mods?.loot ?? 1)
    return { rarity, value: Math.round((rand(def.min, def.max) * mult) / 10) * 10, jackpot: false }
  }

  // ---------- lifecycle ----------

  run() {
    this.last = performance.now()
    let errors = 0
    const loop = (now: number) => {
      // Schedule first so a single faulty frame can never freeze the game.
      this.raf = requestAnimationFrame(loop)
      const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000))
      this.last = now
      try {
        this.update(dt)
        this.render()
        this.o.onFrame?.(this)
      } catch (err) {
        if (errors++ < 3) console.error('[heist] frame error', err)
      }
    }
    this.raf = requestAnimationFrame(loop)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
  }

  setPaused(p: boolean) {
    if (this.state === 'over') return
    this.state = p ? 'paused' : 'play'
    this.input.act = false
    this.gadgetQueue.length = 0
  }

  pressGadget(i: number) {
    if (this.state === 'play' && i >= 0 && i < GADGETS.length && this.gadgetQueue.length < 4) this.gadgetQueue.push(i)
  }

  get paused() {
    return this.state === 'paused'
  }

  get hasTarget() {
    return this.target !== null || this.crack !== null
  }

  get cracking() {
    return this.crack !== null
  }

  cooldownFrac(i: number) {
    return this.cooldowns[i] / GADGETS[i].cooldown
  }

  resize() {
    const c = this.o.canvas
    const w = c.clientWidth || 1
    const h = c.clientHeight || 1
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
    this.view.w = w
    this.view.h = h
    this.view.dpr = dpr
    this.view.scale = clamp(Math.min(w, h) / 10, 30, 56)
    if (this.light) {
      this.light.width = Math.max(1, Math.round(w * LIGHT_RES))
      this.light.height = Math.max(1, Math.round(h * LIGHT_RES))
    }
    const g = this.ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.55)')
    this.vignette = g
  }

  // ---------- grid helpers ----------

  private isSolid(x: number, y: number) {
    const tx = Math.floor(x)
    const ty = Math.floor(y)
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return true
    return this.solid[ty * this.W + tx] === 1
  }

  private blocked(x: number, y: number, r: number) {
    return this.isSolid(x - r, y - r) || this.isSolid(x + r, y - r) || this.isSolid(x - r, y + r) || this.isSolid(x + r, y + r)
  }

  private los(a: V, b: V) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const d = Math.hypot(dx, dy)
    const steps = Math.ceil(d / 0.15)
    for (let i = 1; i < steps; i++) {
      const x = a.x + (dx * i) / steps
      const y = a.y + (dy * i) / steps
      const tx = Math.floor(x)
      const ty = Math.floor(y)
      if (this.sight[ty * this.W + tx]) return false
    }
    for (const s of this.smokes) {
      const t = clamp(((s.x - a.x) * dx + (s.y - a.y) * dy) / (d * d || 1), 0, 1)
      if (Math.hypot(a.x + dx * t - s.x, a.y + dy * t - s.y) < s.r * 0.85) return false
    }
    return true
  }

  private rayDist(x: number, y: number, a: number, range: number) {
    const cx = Math.cos(a)
    const cy = Math.sin(a)
    for (let t = 0.15; t < range; t += 0.12) {
      const tx = Math.floor(x + cx * t)
      const ty = Math.floor(y + cy * t)
      if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H || this.sight[ty * this.W + tx]) return t
    }
    return range
  }

  private playerHidden() {
    return this.smokes.some((s) => dist(s, this.player) < s.r * 0.9)
  }

  private findPath(from: V, to: V, avoidStreet = false): V[] {
    const W = this.W
    const sx = Math.floor(from.x)
    const sy = Math.floor(from.y)
    const ex = Math.floor(to.x)
    const ey = Math.floor(to.y)
    if (this.isSolid(to.x, to.y)) return []
    const start = sy * W + sx
    const end = ey * W + ex
    if (start === end) return [{ x: to.x, y: to.y }]
    const prev = this.bfsPrev
    const q = this.bfsQueue
    prev.fill(-1)
    prev[start] = start
    let head = 0
    let tail = 0
    q[tail++] = start
    while (head < tail) {
      const cur = q[head++]
      if (cur === end) break
      const cx = cur % W
      const cy = (cur - cx) / W
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue
          const nx = cx + dx
          const ny = cy + dy
          if (nx < 0 || ny < 0 || nx >= W || ny >= this.H) continue
          const ni = ny * W + nx
          if (prev[ni] !== -1 || this.solid[ni] || (avoidStreet && this.street[ni])) continue
          if (dx && dy && (this.solid[cy * W + nx] || this.solid[ny * W + cx])) continue
          prev[ni] = cur
          q[tail++] = ni
        }
      }
    }
    if (prev[end] === -1) return []
    const path: V[] = []
    let c = end
    while (c !== start) {
      path.push({ x: (c % W) + 0.5, y: Math.floor(c / W) + 0.5 })
      c = prev[c]
    }
    path.reverse()
    path[path.length - 1] = { x: to.x, y: to.y }
    return path
  }

  private goTo(g: Guard, target: V, speed: number, dt: number) {
    const key = Math.floor(target.y) * this.W + Math.floor(target.x)
    if (g.pathKey !== key) {
      // Guards patrol inside the building; they only step onto the street to follow a target that is on it.
      const avoidStreet = !this.street[key] && !this.street[Math.floor(g.y) * this.W + Math.floor(g.x)]
      g.path = (avoidStreet && this.findPath(g, target, true)) || []
      if (!g.path.length) g.path = this.findPath(g, target)
      g.pathKey = key
    } else if (g.path.length) {
      g.path[g.path.length - 1] = { x: target.x, y: target.y }
    }
    let step = speed * dt
    while (step > 0 && g.path.length) {
      const n = g.path[0]
      const d = dist(g, n)
      if (d > 0.01) g.facing = this.turn(g.facing, Math.atan2(n.y - g.y, n.x - g.x), 9 * dt)
      if (d <= step) {
        g.x = n.x
        g.y = n.y
        g.path.shift()
        step -= d
      } else {
        g.x += ((n.x - g.x) / d) * step
        g.y += ((n.y - g.y) / d) * step
        step = 0
      }
    }
    return g.path.length === 0
  }

  private turn(from: number, to: number, max: number) {
    const d = wrap(to - from)
    return from + clamp(d, -max, max)
  }

  // ---------- gameplay ----------

  private showBanner(title: string, sub: string, color: string) {
    this.banner = { title, sub, color, t: 2.6 }
  }

  private addHeat(amount: number) {
    this.heat += amount
    const level = Math.min(5, 1 + Math.floor(this.heat))
    if (level <= this.security) return
    this.security = level
    sfx.alarm()
    this.flash = 0.6
    if (level === 5) {
      this.timeLeft = Math.min(this.timeLeft, 30)
      this.showBanner('POLITIE ONDERWEG', 'Nog 30 seconden. Ren naar de auto!', '#f87171')
    } else {
      this.showBanner(`BEVEILIGING ${level}`, level >= 3 ? 'Er komt een extra bewaker bij.' : 'Bewakers zijn alerter.', '#fbbf24')
    }
    if (level >= 3) {
      const keys = Object.keys(this.waypoints)
      const g = this.addGuard(keys[Math.floor(Math.random() * keys.length)], { ...this.start })
      if (g) {
        g.state = 'investigate'
        g.target = { x: this.player.x, y: this.player.y }
      }
    }
  }

  private noise(x: number, y: number, r: number) {
    for (const g of this.guards) {
      if (g.state === 'chase' || Math.hypot(g.x - x, g.y - y) > r) continue
      g.state = 'investigate'
      g.target = { x, y }
      g.pathKey = -1
    }
  }

  private alertNearest(n: number) {
    const list = this.guards.filter((g) => g.state !== 'chase').sort((a, b) => dist(a, this.player) - dist(b, this.player))
    for (const g of list.slice(0, n)) {
      g.state = 'investigate'
      g.target = { x: this.player.x, y: this.player.y }
      g.pathKey = -1
      g.sus = Math.max(g.sus, 0.5)
    }
  }

  private collect(item: LootItem, at: V) {
    this.carried += item.value
    this.found.push(item)
    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1
    this.comboTimer = 4.5
    this.maxCombo = Math.max(this.maxCombo, this.combo)
    this.maxComboMult = Math.max(this.maxComboMult, this.comboMult())
    const color = item.jackpot ? '#fbbf24' : RARITY[item.rarity].color
    const tier = RARITY_ORDER.indexOf(item.rarity)
    this.texts.push({ x: at.x, y: at.y - 0.3, text: `+${formatMoney(item.value)}`, color, life: 1.3 })
    this.burst(at, color, 10 + tier * 8)
    sfx.pickup(tier)
    if (item.jackpot) this.showBanner('JACKPOT!', `${formatMoney(item.value)} in één keer`, '#fbbf24')
    else if (tier >= 3) this.showBanner(RARITY[item.rarity].label.toUpperCase(), this.o.loc.items[item.rarity], color)
  }

  private comboMult() {
    return Math.min(3, 1 + 0.15 * Math.max(0, this.combo - 1))
  }

  private burst(at: V, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU
      const s = rand(1, 4)
      this.particles.push({ x: at.x, y: at.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.9), max: 0.9, color, size: rand(0.04, 0.09), kind: 'spark' })
    }
    this.particles.push({ x: at.x, y: at.y, vx: 0, vy: 0, life: 0.5, max: 0.5, color, size: 1.2, kind: 'ring' })
  }

  private useGadget(i: number) {
    if (this.cooldowns[i] > 0 || this.state !== 'play') return
    const p = this.player
    this.cooldowns[i] = GADGETS[i].cooldown
    this.gadgetsUsed++
    sfx.gadget()
    if (i === 0) {
      this.smokes.push({ x: p.x, y: p.y, r: 0.4, life: 7 })
      for (let k = 0; k < 24; k++) {
        const a = Math.random() * TAU
        this.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * rand(0.5, 2), vy: Math.sin(a) * rand(0.5, 2), life: rand(1, 2), max: 2, color: '#cbd5e1', size: rand(0.3, 0.6), kind: 'smoke' })
      }
      this.texts.push({ x: p.x, y: p.y - 0.6, text: 'ROOK', color: '#e2e8f0', life: 1 })
    } else if (i === 1) {
      let n = 0
      for (const c of this.cams) {
        if (dist(c, p) < 7.5) {
          c.disabled = 10
          c.meter = 0
          n++
        }
      }
      this.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.7, max: 0.7, color: '#22d3ee', size: 7.5, kind: 'ring' })
      this.texts.push({ x: p.x, y: p.y - 0.6, text: n ? `EMP: ${n} CAMERA UIT` : 'EMP: GEEN CAMERA', color: '#22d3ee', life: 1.2 })
    } else if (i === 2) {
      this.boost = 4
      this.texts.push({ x: p.x, y: p.y - 0.6, text: 'TURBO', color: '#34d399', life: 1 })
    } else {
      let dx = p.x + Math.cos(p.facing) * 2.2
      let dy = p.y + Math.sin(p.facing) * 2.2
      if (this.isSolid(dx, dy) || !this.los(p, { x: dx, y: dy })) {
        dx = p.x
        dy = p.y
      }
      this.decoys.push({ x: dx, y: dy, life: 7, ping: 0 })
      this.texts.push({ x: dx, y: dy - 0.6, text: 'LOKAAS', color: '#fbbf24', life: 1 })
    }
  }

  private findTarget(): Target {
    const p = this.player
    if (this.exits.some((e) => dist(e, p) < 1.25)) return { kind: 'exit' }
    if (this.carried > this.stashed && this.vans.some((e) => dist(e, p) < 1.25)) return { kind: 'stash' }
    let best: Loot | null = null
    let bd = 0.95
    for (const l of this.loot) {
      if (l.taken) continue
      const d = dist(l, p)
      if (d < bd) {
        bd = d
        best = l
      }
    }
    if (best) return { kind: 'loot', ref: best }
    for (const v of this.vaults) {
      if (v.cracked || v.jammed || !v.revealed) continue
      if (dist(v, p) < 1.3) return { kind: 'vault', ref: v }
    }
    return null
  }

  private interact() {
    const t = this.target
    if (!t) return
    if (t.kind === 'exit') return this.end(true, 'Ontsnapt!')
    if (t.kind === 'stash') {
      const load = this.carried - this.stashed
      this.stashed = this.carried
      const at = this.vanCenter ?? this.player
      sfx.click()
      this.burst(at, '#fbbf24', 26)
      this.texts.push({ x: at.x, y: at.y - 0.6, text: `+${formatMoney(load)} IN HET BUSJE`, color: '#fbbf24', life: 1.4 })
      this.showBanner('BUIT INGELADEN', 'Je tas is weer licht. Het busje rijdt mee als je ontsnapt.', '#fbbf24')
      return
    }
    if (t.kind === 'loot') {
      t.ref.taken = true
      this.collect(t.ref, t.ref)
      return
    }
    const d = this.o.loc.difficulty
    this.crack = { v: t.ref, angle: 0, speed: 2.3 + d * 0.25, target: rand(1.5, 4.5), width: 1.05, locked: 0, need: this.o.loc.pins, flash: 0 }
  }

  private crackPress() {
    const c = this.crack
    if (!c) return
    if (Math.abs(wrap(c.angle - c.target)) <= c.width / 2) {
      c.locked++
      c.flash = 0.25
      sfx.click()
      if (c.locked >= c.need) {
        c.v.cracked = true
        this.crack = null
        this.vaultsCracked++
        sfx.crack()
        this.showBanner('KLUIS GEKRAAKT', 'Alles zit in je tas.', '#34d399')
        for (const item of c.v.contents) this.collect(item, c.v)
        return
      }
      c.width = Math.max(0.42, c.width * 0.86)
      c.speed = -Math.sign(c.speed) * Math.abs(c.speed) * 1.1
      c.target = c.angle + Math.sign(c.speed) * rand(2, 4.2)
    } else {
      c.v.misses++
      sfx.fail()
      this.flash = 0.35
      this.noise(c.v.x, c.v.y, 7)
      this.addHeat(0.35)
      this.texts.push({ x: c.v.x, y: c.v.y - 0.6, text: 'MIS! HERRIE', color: '#f87171', life: 1.1 })
      if (c.v.misses >= 3) {
        c.v.jammed = true
        this.crack = null
        this.showBanner('KLUIS ZIT VAST', 'Drie keer mis. Deze gaat niet meer open.', '#f87171')
      }
    }
  }

  private end(win: boolean, reason: string) {
    if (this.state === 'over') return
    this.state = 'over'
    this.overWin = win
    this.overReason = reason
    this.overT = 1.8
    this.crack = null
    if (win) {
      sfx.escape()
      this.burst(this.exitCenter, '#34d399', 40)
    } else {
      sfx.bust()
      this.flash = 1
    }
  }

  private stats(): RunStats {
    return {
      locationId: this.o.loc.id,
      escaped: this.overWin,
      reason: this.overReason,
      collected: this.carried,
      secured: this.overWin ? this.carried : 0,
      items: this.overWin ? this.found : [],
      found: this.found,
      time: Math.round(this.elapsed),
      maxCombo: this.maxCombo,
      comboMult: this.maxComboMult,
      maxGreed: this.maxGreed,
      security: this.security,
      spotted: this.spotted,
      vaults: this.vaultsCracked,
      gadgets: this.gadgetsUsed,
      jackpot: this.found.some((i) => i.jackpot),
      eventId: this.o.eventId,
    }
  }

  private update(dt: number) {
    this.t += dt
    if (this.banner) {
      this.banner.t -= dt
      if (this.banner.t <= 0) this.banner = null
    }
    this.flash = Math.max(0, this.flash - dt * 1.6)
    this.updateParticles(dt)
    if (this.state === 'paused') return
    if (this.state === 'over') {
      this.overT -= dt
      if (this.overT <= 0 && !this.ended) {
        this.ended = true
        this.o.onEnd(this.stats())
      }
      return
    }

    this.elapsed += dt
    this.timeLeft -= dt
    if (this.timeLeft <= 0) return this.end(false, 'De politie is er. Je was te laat.')

    const inp = this.input
    while (this.gadgetQueue.length) this.useGadget(this.gadgetQueue.shift()!)
    if (inp.act) {
      inp.act = false
      if (this.crack) this.crackPress()
      else this.interact()
    }

    const mag = Math.min(1, Math.hypot(inp.x, inp.y))
    if (this.crack) {
      this.crack.angle += this.crack.speed * dt
      this.crack.flash = Math.max(0, this.crack.flash - dt)
      if (mag > 0.5) this.crack = null
    }

    this.greed = clamp((this.carried - this.stashed) / this.o.loc.greedCap, 0, 1)
    this.maxGreed = Math.max(this.maxGreed, this.greed)
    this.updatePlayer(dt, mag)
    this.updateLasers(dt)
    if (this.state !== 'play') return
    for (const v of this.vaults) {
      if (v.hidden && !v.revealed && dist(v, this.player) < 2.6) {
        v.revealed = true
        this.showBanner('GEHEIME KLUIS', 'Je hebt de verborgen kluis gevonden!', '#fb7185')
        this.burst(v, '#fb7185', 30)
      }
    }
    this.target = this.crack ? null : this.findTarget()
    this.updateGuards(dt)
    if (this.state !== 'play') return
    this.updateCams(dt)

    for (const s of this.smokes) {
      s.life -= dt
      s.r = Math.min(2.4, s.r + dt * 6)
    }
    this.smokes = this.smokes.filter((s) => s.life > 0)
    for (const d of this.decoys) {
      d.life -= dt
      d.ping -= dt
      if (d.ping <= 0) {
        d.ping = 1
        this.noise(d.x, d.y, 9)
        this.particles.push({ x: d.x, y: d.y, vx: 0, vy: 0, life: 0.6, max: 0.6, color: '#fbbf24', size: 2.5, kind: 'ring' })
      }
    }
    this.decoys = this.decoys.filter((d) => d.life > 0)
    if (this.comboTimer > 0) {
      this.comboTimer -= dt
      if (this.comboTimer <= 0) this.combo = 0
    }
    for (let i = 0; i < 4; i++) this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt)
    this.boost = Math.max(0, this.boost - dt)
  }

  private updatePlayer(dt: number, mag: number) {
    const p = this.player
    const inp = this.input
    p.moving = false
    if (this.crack || mag < 0.12) return
    const sprint = inp.sprint || mag > 0.92
    const speed = 3.1 * (1 - 0.22 * this.greed) * (this.boost > 0 ? 1.6 : 1) * (sprint ? 1.5 : 1) * mag
    const nx = (inp.x / (Math.hypot(inp.x, inp.y) || 1)) * speed * dt
    const ny = (inp.y / (Math.hypot(inp.x, inp.y) || 1)) * speed * dt
    const r = 0.3
    if (!this.blocked(p.x + nx, p.y, r)) p.x += nx
    if (!this.blocked(p.x, p.y + ny, r)) p.y += ny
    p.facing = this.turn(p.facing, Math.atan2(ny, nx), 14 * dt)
    p.moving = true
    p.step += speed * dt
    if (sprint && this.boost <= 0) {
      this.noiseTimer -= dt
      if (this.noiseTimer <= 0) {
        this.noiseTimer = 0.45
        this.noise(p.x, p.y, 3.2)
        this.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.4, max: 0.4, color: '#94a3b8', size: 1.6, kind: 'ring' })
      }
    }
  }

  private laserState(l: Laser): 'on' | 'warn' | 'off' {
    const t = (this.elapsed + l.phase) % LASER_CYCLE
    if (t < LASER_ON) return 'on'
    return t > LASER_CYCLE - 0.45 ? 'warn' : 'off'
  }

  private updateLasers(dt: number) {
    this.laserCd = Math.max(0, this.laserCd - dt)
    if (!this.lasers.length || this.laserCd > 0 || this.inStartGrace) return
    const p = this.player
    const hit = this.lasers.find((l) => this.laserState(l) === 'on' && Math.abs(l.x - p.x) < 0.62 && Math.abs(l.y - p.y) < 0.62)
    if (!hit) return
    this.laserCd = 1.6
    this.spotted = true
    this.flash = 0.45
    sfx.spotted()
    this.addHeat(0.45)
    this.noise(hit.x, hit.y, 9)
    this.alertNearest(2)
    this.texts.push({ x: hit.x, y: hit.y - 0.6, text: 'LASER! ALARM', color: '#f87171', life: 1.2 })
  }

  private drawLasers(s: number) {
    const ctx = this.ctx
    for (const l of this.lasers) {
      const st = this.laserState(l)
      const cx = l.x * s
      const cy = l.y * s
      const half = s * 0.5
      const [x1, y1, x2, y2] = l.horiz ? [cx - half, cy, cx + half, cy] : [cx, cy - half, cx, cy + half]
      ctx.fillStyle = '#334155'
      for (const [ex, ey] of [[x1, y1], [x2, y2]]) {
        ctx.beginPath()
        ctx.arc(ex, ey, s * 0.09, 0, TAU)
        ctx.fill()
      }
      if (st === 'off') continue
      const blink = st === 'warn' ? (Math.sin(this.t * 40) > 0 ? 0.45 : 0.1) : 0.85 + Math.sin(this.t * 22) * 0.15
      ctx.strokeStyle = `rgba(248,113,113,${blink * 0.35})`
      ctx.lineWidth = s * 0.22
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      ctx.strokeStyle = `rgba(254,202,202,${blink})`
      ctx.lineWidth = Math.max(1.5, s * 0.05)
      ctx.stroke()
      ctx.fillStyle = `rgba(248,113,113,${blink})`
      for (const [ex, ey] of [[x1, y1], [x2, y2]]) {
        ctx.beginPath()
        ctx.arc(ex, ey, s * 0.06, 0, TAU)
        ctx.fill()
      }
    }
  }

  private get inStartGrace() {
    return this.elapsed < START_GRACE
  }

  private guardSees(g: Guard) {
    if (this.inStartGrace) return false
    if (this.playerHidden()) return false
    const p = this.player
    const d = dist(g, p)
    const fog = this.o.eventId === 'fog' ? 0.75 : 1
    const range = (g.state === 'chase' ? 7.5 : 4.4 + 0.3 * (this.security - 1)) * (1 + 0.3 * this.greed) * fog * (this.o.loc.extreme ? 1.1 : 1) * (this.o.mods?.vision ?? 1)
    if (d > range) return false
    if (d > 0.9 && Math.abs(wrap(Math.atan2(p.y - g.y, p.x - g.x) - g.facing)) > GUARD_FOV / 2) return false
    if (this.smokes.some((s) => dist(s, g) < s.r * 0.8)) return false
    return this.los(g, p)
  }

  private startChase(g: Guard) {
    if (g.state !== 'chase') {
      sfx.spotted()
      this.texts.push({ x: g.x, y: g.y - 0.7, text: '!', color: '#f87171', life: 0.9 })
    }
    g.state = 'chase'
    g.lostFor = 0
    g.sus = 1
    this.spotted = true
    if (!g.heatGiven) {
      g.heatGiven = true
      this.addHeat(0.5)
    }
    for (const o of this.guards) {
      if (o !== g && o.state !== 'chase' && dist(o, g) < 6) {
        o.state = 'investigate'
        o.target = { x: this.player.x, y: this.player.y }
        o.pathKey = -1
      }
    }
  }

  private updateGuards(dt: number) {
    const p = this.player
    const speedMul = (1 + 0.06 * (this.security - 1)) * (1 + 0.15 * this.greed) * (this.o.loc.extreme ? 1.1 : 1) * (this.o.mods?.guardSpeed ?? 1)
    for (const g of this.guards) {
      const sees = this.guardSees(g)
      if (sees) {
        const d = dist(g, p)
        const alerted = g.state === 'investigate' || g.state === 'search' || g.state === 'suspicious'
        const rate = (1.1 + 2.6 * Math.max(0, 1 - d / 6)) * (1 + 0.8 * this.greed) * (alerted ? 1.8 : 1) * (this.input.sprint ? 1.3 : 1)
        g.sus = Math.min(1, g.sus + rate * dt)
        g.lastSeen = { x: p.x, y: p.y }
        if (g.state === 'chase') g.lostFor = 0
        else if (g.sus >= (alerted ? 0.6 : 1)) this.startChase(g)
        else if (g.sus >= 0.3 && (g.state === 'patrol' || g.state === 'return')) {
          g.state = 'suspicious'
          g.timer = 1.1
          this.texts.push({ x: g.x, y: g.y - 0.7, text: '?', color: '#fde047', life: 0.8 })
        }
      } else if (g.state !== 'chase') {
        g.sus = Math.max(0, g.sus - dt * 0.25)
      }

      switch (g.state) {
        case 'patrol': {
          if (g.route.length === 1) {
            if (dist(g, g.route[0]) > 0.1) this.goTo(g, g.route[0], 1.6 * speedMul, dt)
            else g.facing = g.homeFacing + Math.sin(this.t * 0.7 + g.phase) * 1.3
          } else if (g.timer > 0) {
            g.timer -= dt
            g.facing += Math.sin(this.t * 3 + g.phase) * dt
          } else if (this.goTo(g, g.route[g.wp], 1.55 * speedMul, dt)) {
            if (g.route.length === 2) g.wp = 1 - g.wp
            else g.wp = (g.wp + g.dir + g.route.length) % g.route.length
            g.timer = rand(0.4, 1.1)
          }
          break
        }
        case 'suspicious': {
          g.facing = this.turn(g.facing, Math.atan2(p.y - g.y, p.x - g.x), 4 * dt)
          g.timer -= dt
          if (g.timer <= 0) {
            if (g.lastSeen && g.sus >= 0.35) {
              g.state = 'investigate'
              g.target = g.lastSeen
            } else g.state = 'return'
          }
          break
        }
        case 'investigate': {
          if (!g.target || this.goTo(g, g.target, 2.3 * speedMul, dt) || (g.path.length === 0 && g.pathKey !== -1)) {
            g.state = 'search'
            g.timer = 3.2
            g.searchBase = g.facing
          }
          break
        }
        case 'chase': {
          const target = sees ? p : (g.lastSeen ?? p)
          const arrived = this.goTo(g, target, 3.35 * speedMul, dt)
          if (!sees) {
            g.lostFor += dt
            if ((arrived && dist(g, target) < 0.3) || g.lostFor > 5) {
              g.state = 'search'
              g.timer = 3.5
              g.searchBase = g.facing
              g.sus = 0.5
            }
          }
          break
        }
        case 'search': {
          g.timer -= dt
          g.facing = g.searchBase + Math.sin((3.5 - g.timer) * 2.1) * 1.5
          if (g.timer <= 0) {
            g.state = 'return'
            g.heatGiven = false
            g.pathKey = -1
          }
          break
        }
        case 'return': {
          if (this.goTo(g, g.route[g.wp], 1.8 * speedMul, dt)) {
            g.state = 'patrol'
            g.timer = 0.5
          }
          break
        }
      }

      if (!this.inStartGrace && dist(g, p) < 0.58) {
        this.end(false, 'Gepakt door een bewaker.')
        return
      }
    }
  }

  private updateCams(dt: number) {
    const p = this.player
    const hidden = this.playerHidden()
    for (const c of this.cams) {
      c.angle += c.speed * dt
      if (c.disabled > 0) {
        c.disabled -= dt
        continue
      }
      if (c.cooldown > 0) {
        c.cooldown -= dt
        continue
      }
      const d = dist(c, p)
      const sees = !hidden && !this.inStartGrace && d < 4.4 && Math.abs(wrap(Math.atan2(p.y - c.y, p.x - c.x) - c.angle)) < CAM_FOV / 2 && this.los(c, p)
      if (sees) {
        c.meter += dt * 1.5 * (1 + 0.6 * this.greed)
        c.speed = Math.sign(c.speed) * 0.2
      } else {
        c.meter = Math.max(0, c.meter - dt * 0.6)
        c.speed = Math.sign(c.speed) * Math.max(Math.abs(c.speed), 0.55)
      }
      if (c.meter >= 1) {
        c.meter = 0
        c.cooldown = 5
        c.speed = Math.sign(c.speed) * 0.7
        this.spotted = true
        this.flash = 0.5
        this.texts.push({ x: c.x, y: c.y - 0.6, text: 'CAMERA-ALARM', color: '#f87171', life: 1.3 })
        this.alertNearest(2)
        this.addHeat(1)
        if (this.security < 5) sfx.alarm()
      }
    }
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      p.life -= dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 0.92
      p.vy *= 0.92
    }
    if (this.particles.length) this.particles = this.particles.filter((p) => p.life > 0)
    for (const t of this.texts) {
      t.life -= dt
      t.y -= dt * 0.7
    }
    if (this.texts.length) this.texts = this.texts.filter((t) => t.life > 0)
  }

  // ---------- rendering ----------

  private buildLayer() {
    const S = STATIC_TS
    const c = document.createElement('canvas')
    c.width = this.W * S
    c.height = this.H * S
    const g = c.getContext('2d')!
    const at = (x: number, y: number) => this.grid[y]?.[x] ?? '#'
    const isStreet = (ch: string) => ch === 'r' || ch === 'P' || ch === 'X' || ch === 'Y'
    let seed = 1337
    const rnd = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }

    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        const ch = at(x, y)
        if (ch === '#') continue
        if (isStreet(ch)) this.paintStreet(g, x, y, S, !isStreet(at(x, y - 1)), !isStreet(at(x, y + 1)), rnd)
        else if (ch === 'w' || ch === '=') this.paintWater(g, x * S, y * S, S, rnd)
        else this.paintFloor(g, x * S, y * S, S, x, y, rnd)
        if (ch === '=') this.paintBridge(g, x * S, y * S, S, at(x - 1, y) !== '=', at(x + 1, y) !== '=')
      }
    }

    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        const ch = at(x, y)
        if (ch === '#' || isStreet(ch)) continue
        const px = x * S
        const py = y * S
        if (at(x, y - 1) === '#') {
          const sg = g.createLinearGradient(0, py, 0, py + S * 0.45)
          sg.addColorStop(0, 'rgba(0,0,0,0.42)')
          sg.addColorStop(1, 'rgba(0,0,0,0)')
          g.fillStyle = sg
          g.fillRect(px, py, S, S * 0.45)
        }
        if (at(x - 1, y) === '#') {
          const sg = g.createLinearGradient(px, 0, px + S * 0.25, 0)
          sg.addColorStop(0, 'rgba(0,0,0,0.28)')
          sg.addColorStop(1, 'rgba(0,0,0,0)')
          g.fillStyle = sg
          g.fillRect(px, py, S * 0.25, S)
        }
      }
    }

    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        if (at(x, y) === 'o') this.paintFurniture(g, x * S, y * S, S, rnd)
      }
    }

    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        if (at(x, y) !== '#') continue
        this.paintWall(g, x * S, y * S, S, at(x, y + 1) !== '#', {
          n: at(x, y - 1) !== '#',
          w: at(x - 1, y) !== '#',
          e: at(x + 1, y) !== '#',
        })
      }
    }

    this.paintCar(g, S)
    if (this.vans.length) this.paintCar(g, S, this.vans, ['#fde68a', '#f59e0b', '#92400e'], '#b45309')
    return c
  }

  private paintWater(g: CanvasRenderingContext2D, px: number, py: number, S: number, rnd: () => number) {
    const wg = g.createLinearGradient(px, py, px, py + S)
    wg.addColorStop(0, '#0c2a3f')
    wg.addColorStop(1, '#082033')
    g.fillStyle = wg
    g.fillRect(px, py, S, S)
    g.strokeStyle = 'rgba(125,211,252,0.16)'
    g.lineWidth = Math.max(1, S * 0.03)
    for (let k = 0; k < 2; k++) {
      const wy = py + S * (0.3 + k * 0.4) + (rnd() - 0.5) * S * 0.1
      const wx = px + rnd() * S * 0.4
      g.beginPath()
      g.moveTo(wx, wy)
      g.quadraticCurveTo(wx + S * 0.15, wy - S * 0.06, wx + S * 0.3, wy)
      g.quadraticCurveTo(wx + S * 0.45, wy + S * 0.06, wx + S * 0.6, wy)
      g.stroke()
    }
  }

  private paintBridge(g: CanvasRenderingContext2D, px: number, py: number, S: number, edgeL: boolean, edgeR: boolean) {
    const inset = S * 0.08
    const left = px + (edgeL ? inset : 0)
    const right = px + S - (edgeR ? inset : 0)
    g.fillStyle = 'rgba(0,0,0,0.4)'
    g.fillRect(left + S * 0.04, py + S * 0.06, right - left, S)
    const planks = 4
    for (let k = 0; k < planks; k++) {
      g.fillStyle = k % 2 ? '#7c5a3a' : '#8b6844'
      g.fillRect(left, py + (k * S) / planks + 1, right - left, S / planks - 2)
    }
    g.fillStyle = '#4a3422'
    if (edgeL) g.fillRect(left, py, Math.max(2, S * 0.06), S)
    if (edgeR) g.fillRect(right - Math.max(2, S * 0.06), py, Math.max(2, S * 0.06), S)
  }

  private paintFloor(g: CanvasRenderingContext2D, px: number, py: number, S: number, x: number, y: number, rnd: () => number) {
    const pal = this.o.loc.palette
    const id = this.o.loc.theme
    const line = Math.max(1, S * 0.025)
    if (id === 'bank') {
      g.fillStyle = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? pal.floor : pal.floor2
      g.fillRect(px, py, S, S)
      const sh = g.createLinearGradient(px, py, px + S, py + S)
      sh.addColorStop(0, 'rgba(255,255,255,0.06)')
      sh.addColorStop(1, 'rgba(0,0,0,0.08)')
      g.fillStyle = sh
      g.fillRect(px, py, S, S)
      g.fillStyle = 'rgba(0,0,0,0.32)'
      if (x % 2 === 0) g.fillRect(px, py, line, S)
      if (y % 2 === 0) g.fillRect(px, py, S, line)
      g.fillStyle = 'rgba(255,255,255,0.05)'
      if (x % 2 === 0) g.fillRect(px + line, py, line, S)
    } else if (id === 'casino') {
      g.fillStyle = pal.floor
      g.fillRect(px, py, S, S)
      g.strokeStyle = 'rgba(251,191,36,0.14)'
      g.lineWidth = line * 1.2
      g.beginPath()
      g.moveTo(px + S / 2, py)
      g.lineTo(px + S, py + S / 2)
      g.lineTo(px + S / 2, py + S)
      g.lineTo(px, py + S / 2)
      g.closePath()
      g.stroke()
      g.fillStyle = pal.floor2
      g.beginPath()
      g.arc(px + S / 2, py + S / 2, S * 0.13, 0, TAU)
      g.fill()
      g.fillStyle = 'rgba(251,191,36,0.22)'
      g.beginPath()
      g.arc(px + S / 2, py + S / 2, S * 0.04, 0, TAU)
      g.arc(px, py, S * 0.05, 0, TAU)
      g.fill()
    } else if (id === 'jeweler') {
      g.fillStyle = (x + y) % 2 ? pal.floor : pal.floor2
      g.fillRect(px, py, S, S)
      g.strokeStyle = 'rgba(255,255,255,0.08)'
      g.lineWidth = line
      for (let k = 0; k < 2; k++) {
        g.beginPath()
        g.moveTo(px + rnd() * S, py)
        g.quadraticCurveTo(px + rnd() * S, py + S * 0.5, px + rnd() * S, py + S)
        g.stroke()
      }
      g.fillStyle = 'rgba(212,175,55,0.25)'
      g.fillRect(px, py, S, line)
      g.fillRect(px, py, line, S)
    } else {
      g.fillStyle = (x + y) % 2 ? pal.floor : pal.floor2
      g.fillRect(px, py, S, S)
      g.fillStyle = 'rgba(0,0,0,0.3)'
      g.fillRect(px, py, S, line)
      g.fillRect(px, py, line, S)
      g.fillStyle = 'rgba(255,255,255,0.045)'
      g.fillRect(px + line, py + line, S - line, line)
    }
    for (let k = 0; k < 7; k++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)'
      g.fillRect(px + rnd() * S, py + rnd() * S, 2, 2)
    }
  }

  private paintStreet(g: CanvasRenderingContext2D, x: number, y: number, S: number, curbTop: boolean, curbBottom: boolean, rnd: () => number) {
    const px = x * S
    const py = y * S
    g.fillStyle = '#151922'
    g.fillRect(px, py, S, S)
    for (let k = 0; k < 14; k++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)'
      g.fillRect(px + rnd() * S, py + rnd() * S, 2, 2)
    }
    if (rnd() < 0.08) {
      g.strokeStyle = 'rgba(0,0,0,0.35)'
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(px + rnd() * S, py + rnd() * S)
      g.lineTo(px + rnd() * S, py + rnd() * S)
      g.lineTo(px + rnd() * S, py + rnd() * S)
      g.stroke()
    }
    const curb = S * 0.16
    if (curbTop) {
      g.fillStyle = '#394152'
      g.fillRect(px, py, S, curb)
      g.fillStyle = 'rgba(255,255,255,0.14)'
      g.fillRect(px, py + curb - 2, S, 2)
      g.fillStyle = 'rgba(0,0,0,0.25)'
      g.fillRect(px + S - 1.5, py, 1.5, curb)
      const sg = g.createLinearGradient(0, py + curb, 0, py + curb + S * 0.2)
      sg.addColorStop(0, 'rgba(0,0,0,0.35)')
      sg.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = sg
      g.fillRect(px, py + curb, S, S * 0.2)
    }
    if (curbBottom) {
      g.fillStyle = '#394152'
      g.fillRect(px, py + S - curb, S, curb)
      g.fillStyle = 'rgba(255,255,255,0.14)'
      g.fillRect(px, py + S - curb, S, 2)
      if (x % 6 === 3) {
        const glow = g.createRadialGradient(px, py + S * 0.6, 0, px, py + S * 0.6, S * 1.4)
        glow.addColorStop(0, 'rgba(253,224,141,0.22)')
        glow.addColorStop(1, 'rgba(253,224,141,0)')
        g.fillStyle = glow
        g.fillRect(px - S * 1.4, py - S * 0.8, S * 2.8, S * 1.8)
        g.fillStyle = '#1f2430'
        g.beginPath()
        g.arc(px, py + S - curb * 0.5, S * 0.09, 0, TAU)
        g.fill()
        g.fillStyle = '#fde68a'
        g.beginPath()
        g.arc(px, py + S - curb * 0.5, S * 0.045, 0, TAU)
        g.fill()
      }
    }
    if (y === this.H - 2 && x % 2 === 0) {
      g.fillStyle = 'rgba(234,196,72,0.75)'
      g.fillRect(px + S * 0.15, py - S * 0.04, S * 0.7, S * 0.08)
    }
  }

  private paintWall(g: CanvasRenderingContext2D, px: number, py: number, S: number, front: boolean, open: { n: boolean; w: boolean; e: boolean }) {
    const pal = this.o.loc.palette
    const topH = front ? S * 0.6 : S
    const edge = Math.max(2, S * 0.05)
    const tg = g.createLinearGradient(0, py, 0, py + topH)
    tg.addColorStop(0, shade(pal.wallTop, 0.08))
    tg.addColorStop(1, shade(pal.wallTop, -0.1))
    g.fillStyle = tg
    g.fillRect(px, py, S, topH)
    g.fillStyle = 'rgba(255,255,255,0.16)'
    if (open.n) g.fillRect(px, py, S, edge)
    if (open.w) g.fillRect(px, py, edge * 0.8, topH)
    g.fillStyle = 'rgba(0,0,0,0.2)'
    if (open.e) g.fillRect(px + S - edge * 0.8, py, edge * 0.8, topH)
    if (!front) return
    const fg = g.createLinearGradient(0, py + topH, 0, py + S)
    fg.addColorStop(0, pal.wall)
    fg.addColorStop(1, shade(pal.wall, -0.4))
    g.fillStyle = fg
    g.fillRect(px, py + topH, S, S - topH)
    g.fillStyle = 'rgba(255,255,255,0.22)'
    g.fillRect(px, py + topH, S, Math.max(1.5, S * 0.03))
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.fillRect(px + S * 0.5 - 0.75, py + topH, 1.5, S - topH)
    g.fillRect(px, py + topH + (S - topH) * 0.5, S, 1.2)
  }

  private paintFurniture(g: CanvasRenderingContext2D, px: number, py: number, S: number, rnd: () => number) {
    const pal = this.o.loc.palette
    const id = this.o.loc.theme
    const m = S * 0.08
    g.fillStyle = 'rgba(0,0,0,0.4)'
    g.beginPath()
    g.roundRect(px + m + S * 0.05, py + m + S * 0.1, S - m * 2, S - m * 2, S * 0.12)
    g.fill()
    const bx = px + m
    const by = py + m
    const bw = S - m * 2
    const bh = S - m * 2.4
    const body = g.createLinearGradient(0, by, 0, by + bh)
    body.addColorStop(0, shade(pal.furn, 0.15))
    body.addColorStop(1, shade(pal.furn, -0.25))
    g.fillStyle = body
    g.beginPath()
    g.roundRect(bx, by, bw, bh, S * 0.12)
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.18)'
    g.lineWidth = Math.max(1, S * 0.025)
    g.stroke()

    const ix = bx + S * 0.09
    const iy = by + S * 0.09
    const iw = bw - S * 0.18
    const ih = bh - S * 0.2
    if (id === 'jeweler') {
      g.fillStyle = '#2b1640'
      g.beginPath()
      g.roundRect(ix, iy, iw, ih, S * 0.06)
      g.fill()
      const gems = ['#8fd3ff', '#f472b6', '#fde047', '#a7f3d0']
      for (let k = 0; k < 3; k++) {
        const gx = ix + iw * (0.22 + k * 0.28)
        const gy = iy + ih * (0.35 + (k % 2) * 0.3)
        const r = S * 0.07
        g.fillStyle = gems[Math.floor(rnd() * gems.length)]
        g.beginPath()
        g.moveTo(gx, gy - r)
        g.lineTo(gx + r, gy)
        g.lineTo(gx, gy + r)
        g.lineTo(gx - r, gy)
        g.closePath()
        g.fill()
      }
      const glass = g.createLinearGradient(ix, iy, ix + iw, iy + ih)
      glass.addColorStop(0, 'rgba(186,230,253,0.35)')
      glass.addColorStop(0.45, 'rgba(186,230,253,0.06)')
      glass.addColorStop(0.55, 'rgba(186,230,253,0.2)')
      glass.addColorStop(1, 'rgba(186,230,253,0.04)')
      g.fillStyle = glass
      g.beginPath()
      g.roundRect(ix, iy, iw, ih, S * 0.06)
      g.fill()
    } else if (id === 'casino') {
      const felt = g.createRadialGradient(ix + iw / 2, iy + ih / 2, 0, ix + iw / 2, iy + ih / 2, iw * 0.7)
      felt.addColorStop(0, shade(pal.furnTop, 0.15))
      felt.addColorStop(1, shade(pal.furnTop, -0.25))
      g.fillStyle = felt
      g.beginPath()
      g.roundRect(ix, iy, iw, ih, S * 0.2)
      g.fill()
      g.strokeStyle = 'rgba(253,230,138,0.45)'
      g.lineWidth = 1.2
      g.beginPath()
      g.roundRect(ix + S * 0.05, iy + S * 0.05, iw - S * 0.1, ih - S * 0.1, S * 0.15)
      g.stroke()
      const chips = ['#ef4444', '#f8fafc', '#2563eb', '#111827']
      for (let k = 0; k < 3; k++) {
        const cx = ix + iw * (0.25 + rnd() * 0.5)
        const cy = iy + ih * (0.25 + rnd() * 0.5)
        g.fillStyle = chips[k % chips.length]
        g.beginPath()
        g.arc(cx, cy, S * 0.055, 0, TAU)
        g.fill()
        g.strokeStyle = 'rgba(255,255,255,0.6)'
        g.lineWidth = 1
        g.stroke()
      }
      g.fillStyle = '#f8fafc'
      g.save()
      g.translate(ix + iw * 0.7, iy + ih * 0.3)
      g.rotate(0.3)
      g.fillRect(-S * 0.05, -S * 0.07, S * 0.1, S * 0.14)
      g.restore()
    } else if (id === 'bank') {
      const top = g.createLinearGradient(ix, iy, ix + iw, iy + ih)
      top.addColorStop(0, shade(pal.furnTop, 0.15))
      top.addColorStop(1, shade(pal.furnTop, -0.15))
      g.fillStyle = top
      g.beginPath()
      g.roundRect(ix, iy, iw, ih, S * 0.04)
      g.fill()
      g.save()
      g.translate(ix + iw * 0.4, iy + ih * 0.5)
      g.rotate(-0.18)
      g.fillStyle = '#e5e7eb'
      g.fillRect(-S * 0.12, -S * 0.09, S * 0.22, S * 0.17)
      g.fillStyle = 'rgba(15,23,42,0.35)'
      for (let k = 0; k < 3; k++) g.fillRect(-S * 0.09, -S * 0.05 + k * S * 0.045, S * 0.15, 1.2)
      g.restore()
      g.fillStyle = '#16a34a'
      g.beginPath()
      g.arc(ix + iw * 0.8, iy + ih * 0.3, S * 0.07, 0, TAU)
      g.fill()
      g.fillStyle = '#fde68a'
      g.beginPath()
      g.arc(ix + iw * 0.8, iy + ih * 0.3, S * 0.03, 0, TAU)
      g.fill()
    } else {
      const colors = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e2e8f0']
      g.fillStyle = 'rgba(0,0,0,0.35)'
      g.fillRect(ix, iy, iw, ih)
      const rows = 2
      const rowH = ih / rows
      for (let r = 0; r < rows; r++) {
        let cx = ix + S * 0.03
        while (cx < ix + iw - S * 0.08) {
          const w = S * (0.08 + rnd() * 0.07)
          const h = rowH * (0.55 + rnd() * 0.35)
          g.fillStyle = colors[Math.floor(rnd() * colors.length)]
          g.fillRect(cx, iy + r * rowH + rowH - h - S * 0.02, Math.min(w, ix + iw - cx - S * 0.02), h)
          cx += w + S * 0.02
        }
        g.fillStyle = 'rgba(255,255,255,0.25)'
        g.fillRect(ix, iy + (r + 1) * rowH - 1.5, iw, 1.5)
      }
    }
    const shine = g.createLinearGradient(0, by, 0, by + bh * 0.4)
    shine.addColorStop(0, 'rgba(255,255,255,0.12)')
    shine.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = shine
    g.beginPath()
    g.roundRect(bx, by, bw, bh * 0.4, S * 0.12)
    g.fill()
  }

  private paintCar(g: CanvasRenderingContext2D, S: number, tiles: V[] = this.exits, colors = ['#fb4467', '#e11d48', '#8f1033'], cabin = '#c3173f') {
    const xs = tiles.map((e) => e.x)
    const ys = tiles.map((e) => e.y)
    const minX = (Math.min(...xs) - 0.5) * S
    const maxX = (Math.max(...xs) + 0.5) * S
    const top = (Math.min(...ys) - 0.5) * S
    const cw = maxX - minX
    const ch = S * 0.86
    const cy = top + (S - ch) / 2
    const r = S * 0.24

    g.fillStyle = 'rgba(0,0,0,0.5)'
    g.beginPath()
    g.roundRect(minX + S * 0.1, cy + S * 0.12, cw - S * 0.1, ch, r)
    g.fill()

    g.fillStyle = '#0b0d12'
    for (const wx of [minX + cw * 0.2, maxX - cw * 0.26]) {
      g.beginPath()
      g.roundRect(wx, cy - S * 0.05, cw * 0.14, S * 0.14, 3)
      g.roundRect(wx, cy + ch - S * 0.09, cw * 0.14, S * 0.14, 3)
      g.fill()
    }

    const body = g.createLinearGradient(0, cy, 0, cy + ch)
    body.addColorStop(0, colors[0])
    body.addColorStop(0.5, colors[1])
    body.addColorStop(1, colors[2])
    g.fillStyle = body
    g.beginPath()
    g.roundRect(minX + S * 0.04, cy, cw - S * 0.08, ch, r)
    g.fill()
    g.strokeStyle = 'rgba(0,0,0,0.45)'
    g.lineWidth = Math.max(1.5, S * 0.03)
    g.stroke()

    const cabinX = minX + cw * 0.3
    const cabinW = cw * 0.44
    const glass = g.createLinearGradient(cabinX, 0, cabinX + cabinW, 0)
    glass.addColorStop(0, '#0f172a')
    glass.addColorStop(0.75, '#1e293b')
    glass.addColorStop(1, '#475569')
    g.fillStyle = glass
    g.beginPath()
    g.roundRect(cabinX, cy + ch * 0.14, cabinW, ch * 0.72, S * 0.14)
    g.fill()
    g.fillStyle = cabin
    g.beginPath()
    g.roundRect(cabinX + cabinW * 0.24, cy + ch * 0.2, cabinW * 0.5, ch * 0.6, S * 0.08)
    g.fill()
    g.fillStyle = 'rgba(255,255,255,0.22)'
    g.fillRect(cabinX + cabinW * 0.3, cy + ch * 0.24, cabinW * 0.38, Math.max(1.5, S * 0.03))

    g.fillStyle = 'rgba(255,255,255,0.28)'
    g.beginPath()
    g.roundRect(minX + S * 0.14, cy + ch * 0.1, cw * 0.14, S * 0.05, 2)
    g.roundRect(maxX - cw * 0.24, cy + ch * 0.1, cw * 0.14, S * 0.05, 2)
    g.fill()

    g.fillStyle = '#fef3c7'
    g.beginPath()
    g.roundRect(maxX - S * 0.16, cy + ch * 0.12, S * 0.08, ch * 0.2, 2)
    g.roundRect(maxX - S * 0.16, cy + ch * 0.68, S * 0.08, ch * 0.2, 2)
    g.fill()
    g.fillStyle = '#ef4444'
    g.beginPath()
    g.roundRect(minX + S * 0.08, cy + ch * 0.12, S * 0.06, ch * 0.2, 2)
    g.roundRect(minX + S * 0.08, cy + ch * 0.68, S * 0.06, ch * 0.2, 2)
    g.fill()
  }

  private render() {
    const { ctx } = this
    const { w, h, dpr, scale: s } = this.view
    const p = this.player
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#070a12'
    ctx.fillRect(0, 0, w, h)

    const mw = this.W * s
    const mh = this.H * s
    const landscape = w > h
    const topPad = landscape && h < 500 ? 70 : 90
    const bottomPad = this.o.touch && !landscape ? 240 : 40
    let cx = p.x * s - w / 2
    let cy = p.y * s - h / 2 + (bottomPad - topPad) / 2
    cx = mw + 40 > w ? clamp(cx, -20, mw - w + 20) : (mw - w) / 2
    cy = mh + topPad + bottomPad > h ? clamp(cy, -topPad, mh - h + bottomPad) : (mh - h) / 2 + (bottomPad - topPad) / 2
    this.view.cx = cx
    this.view.cy = cy

    ctx.save()
    ctx.translate(-cx, -cy)
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(this.layer, 0, 0, mw, mh)

    // exit glow
    const pulse = 0.5 + Math.sin(this.t * 4) * 0.5
    ctx.strokeStyle = `rgba(52,211,153,${0.35 + pulse * 0.45})`
    ctx.lineWidth = 3
    const ex = this.exits.map((e) => e.x)
    const ey = this.exits.map((e) => e.y)
    ctx.beginPath()
    ctx.roundRect((Math.min(...ex) - 0.6) * s, (Math.min(...ey) - 0.6) * s, (Math.max(...ex) - Math.min(...ex) + 1.2) * s, 1.2 * s, 10)
    ctx.stroke()
    if (this.vans.length && this.carried > this.stashed) {
      const vx = this.vans.map((e) => e.x)
      const vy = this.vans.map((e) => e.y)
      ctx.strokeStyle = `rgba(251,191,36,${0.3 + pulse * 0.5})`
      ctx.beginPath()
      ctx.roundRect((Math.min(...vx) - 0.6) * s, (Math.min(...vy) - 0.6) * s, (Math.max(...vx) - Math.min(...vx) + 1.2) * s, 1.2 * s, 10)
      ctx.stroke()
    }

    this.drawLoot(s)
    this.drawVaults(s)
    this.drawLasers(s)

    for (const d of this.decoys) {
      const ring = (this.t * 2) % 1
      ctx.strokeStyle = `rgba(251,191,36,${0.7 * (1 - ring)})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(d.x * s, d.y * s, s * (0.2 + ring * 0.6), 0, TAU)
      ctx.stroke()
      ctx.fillStyle = '#fbbf24'
      ctx.beginPath()
      ctx.arc(d.x * s, d.y * s, s * 0.16, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.roundRect(d.x * s - s * 0.07, d.y * s - s * 0.05, s * 0.14, s * 0.1, 2)
      ctx.fill()
    }

    for (const c of this.cams) this.drawCone(c.x, c.y, c.angle, CAM_FOV, 4.4, 14, c.disabled > 0 ? null : c.cooldown > 0 ? 'rgba(248,113,113,0.3)' : `rgba(56,189,248,${0.16 + c.meter * 0.3})`, s)
    for (const g of this.guards) this.drawCone(g.x, g.y, g.facing, GUARD_FOV, this.guardRange(g), 22, this.guardConeColor(g), s)
    for (const c of this.cams) this.drawCam(c, s)
    for (const g of this.guards) this.drawGuard(g, s)
    this.drawPlayer(s)
    this.drawLighting(s, cx, cy)

    for (const sm of this.smokes) {
      const a = Math.min(1, sm.life / 1.5) * 0.75
      for (let k = 0; k < 6; k++) {
        const ang = this.t * 0.4 + (k * TAU) / 6
        ctx.fillStyle = `rgba(203,213,225,${a * 0.5})`
        ctx.beginPath()
        ctx.arc((sm.x + Math.cos(ang) * sm.r * 0.45) * s, (sm.y + Math.sin(ang) * sm.r * 0.45) * s, sm.r * 0.6 * s, 0, TAU)
        ctx.fill()
      }
    }

    for (const pt of this.particles) {
      const a = clamp(pt.life / pt.max, 0, 1)
      if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color
        ctx.globalAlpha = a
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(pt.x * s, pt.y * s, pt.size * (1 - a) * s + 2, 0, TAU)
        ctx.stroke()
      } else {
        ctx.globalAlpha = pt.kind === 'smoke' ? a * 0.4 : a
        ctx.fillStyle = pt.color
        ctx.beginPath()
        ctx.arc(pt.x * s, pt.y * s, pt.size * s * (pt.kind === 'smoke' ? 1 : a + 0.3), 0, TAU)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const t of this.texts) {
      ctx.globalAlpha = clamp(t.life * 2, 0, 1)
      ctx.font = `${t.text.length <= 1 ? 28 : 17}px ${this.fontDisplay}`
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'
      ctx.strokeText(t.text, t.x * s, t.y * s)
      ctx.fillStyle = t.color
      ctx.fillText(t.text, t.x * s, t.y * s)
    }
    ctx.globalAlpha = 1
    ctx.restore()

    if (this.vignette) {
      ctx.fillStyle = this.vignette
      ctx.fillRect(0, 0, w, h)
    }
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(239,68,68,${this.flash * 0.35})`
      ctx.fillRect(0, 0, w, h)
    }
    if (this.security >= 5 && this.state === 'play') {
      ctx.fillStyle = Math.sin(this.t * 8) > 0 ? 'rgba(239,68,68,0.12)' : 'rgba(59,130,246,0.12)'
      ctx.fillRect(0, 0, w, h)
    }

    this.drawExitArrow(s)
    this.drawHud()
    if (this.crack) this.drawCrack()
    else this.drawPrompt()
    this.drawBanner()
    if (this.state === 'over') this.drawOver()
    if (this.state === 'paused') {
      ctx.fillStyle = 'rgba(5,8,15,0.6)'
      ctx.fillRect(0, 0, w, h)
    }
  }

  private guardRange(g: Guard) {
    const fog = this.o.eventId === 'fog' ? 0.75 : 1
    return (g.state === 'chase' ? 7.5 : 4.4 + 0.3 * (this.security - 1)) * (1 + 0.3 * this.greed) * fog
  }

  private guardConeColor(g: Guard) {
    if (g.state === 'chase') return 'rgba(248,113,113,0.34)'
    if (g.state === 'patrol' || g.state === 'return') return `rgba(254,243,199,${0.13 + g.sus * 0.25})`
    return 'rgba(251,191,36,0.3)'
  }

  private conePath(c: CanvasRenderingContext2D, x: number, y: number, facing: number, fov: number, range: number, rays: number, s: number) {
    c.beginPath()
    c.moveTo(x * s, y * s)
    for (let i = 0; i <= rays; i++) {
      const a = facing - fov / 2 + (fov * i) / rays
      const d = this.rayDist(x, y, a, range)
      c.lineTo((x + Math.cos(a) * d) * s, (y + Math.sin(a) * d) * s)
    }
    c.closePath()
  }

  private drawCone(x: number, y: number, facing: number, fov: number, range: number, rays: number, color: string | null, s: number) {
    if (!color) return
    const ctx = this.ctx
    const grad = ctx.createRadialGradient(x * s, y * s, s * 0.2, x * s, y * s, range * s)
    grad.addColorStop(0, color)
    grad.addColorStop(0.7, color.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.55})`))
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    this.conePath(ctx, x, y, facing, fov, range, rays, s)
    ctx.fill()
  }

  private drawLighting(s: number, cx: number, cy: number) {
    const l = this.lctx
    if (!l) return
    const lw = this.light.width
    const lh = this.light.height
    l.globalCompositeOperation = 'source-over'
    l.setTransform(1, 0, 0, 1, 0, 0)
    l.clearRect(0, 0, lw, lh)
    const darkness = this.o.eventId === 'blackout' ? 0.7 : this.o.eventId === 'fog' ? 0.62 : 0.54
    l.fillStyle = `rgba(2,5,14,${darkness})`
    l.fillRect(0, 0, lw, lh)
    l.setTransform(LIGHT_RES, 0, 0, LIGHT_RES, -cx * LIGHT_RES, -cy * LIGHT_RES)
    l.globalCompositeOperation = 'destination-out'
    const hole = (x: number, y: number, r: number, a: number) => {
      const gr = l.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, `rgba(0,0,0,${a})`)
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      l.fillStyle = gr
      l.beginPath()
      l.arc(x, y, r, 0, TAU)
      l.fill()
    }
    const p = this.player
    hole(p.x * s, p.y * s, s * (this.o.eventId === 'blackout' ? 2.6 : 3.4), 1)
    hole(this.exitCenter.x * s, this.exitCenter.y * s, s * 2.6, 0.85)
    if (this.vanCenter) hole(this.vanCenter.x * s, this.vanCenter.y * s, s * 2.4, 0.8)
    for (const lz of this.lasers) hole(lz.x * s, lz.y * s, s * 1.1, 0.45)
    for (let lx = 3; lx < this.W - 1; lx += 6) hole(lx * s, (this.H - 1.6) * s, s * 2.2, 0.55)
    for (const it of this.loot) {
      if (it.taken) continue
      const tier = RARITY_ORDER.indexOf(it.rarity)
      hole(it.x * s, it.y * s, s * (0.8 + tier * 0.18), 0.55 + tier * 0.08)
    }
    for (const v of this.vaults) if (v.revealed && !v.cracked) hole(v.x * s, v.y * s, s * 1.5, 0.7)
    for (const d of this.decoys) hole(d.x * s, d.y * s, s * 1.2, 0.7)
    for (const g of this.guards) {
      const range = this.guardRange(g)
      const gr = l.createRadialGradient(g.x * s, g.y * s, 0, g.x * s, g.y * s, range * s)
      gr.addColorStop(0, 'rgba(0,0,0,0.95)')
      gr.addColorStop(0.75, 'rgba(0,0,0,0.6)')
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      l.fillStyle = gr
      this.conePath(l, g.x, g.y, g.facing, GUARD_FOV, range, 22, s)
      l.fill()
      hole(g.x * s, g.y * s, s * 0.9, 0.6)
    }
    for (const c of this.cams) {
      if (c.disabled > 0) continue
      const gr = l.createRadialGradient(c.x * s, c.y * s, 0, c.x * s, c.y * s, 4.4 * s)
      gr.addColorStop(0, 'rgba(0,0,0,0.7)')
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      l.fillStyle = gr
      this.conePath(l, c.x, c.y, c.angle, CAM_FOV, 4.4, 14, s)
      l.fill()
    }
    l.globalCompositeOperation = 'source-over'
    const ctx = this.ctx
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(this.light, 0, 0, this.view.w * this.view.dpr, this.view.h * this.view.dpr)
    ctx.restore()
  }

  private gem(x: number, y: number, r: number, color: string) {
    const ctx = this.ctx
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.beginPath()
    ctx.ellipse(x, y + r * 1.35, r * 0.75, r * 0.25, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y - r)
    ctx.lineTo(x + r * 0.85, y - r * 0.2)
    ctx.lineTo(x, y + r)
    ctx.lineTo(x - r * 0.85, y - r * 0.2)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.fillStyle = 'rgba(0,0,0,0.22)'
    ctx.beginPath()
    ctx.moveTo(x, y - r * 0.2)
    ctx.lineTo(x + r * 0.85, y - r * 0.2)
    ctx.lineTo(x, y + r)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.beginPath()
    ctx.moveTo(x, y - r)
    ctx.lineTo(x + r * 0.4, y - r * 0.2)
    ctx.lineTo(x - r * 0.4, y - r * 0.2)
    ctx.closePath()
    ctx.fill()
  }

  private sparkle(x: number, y: number, r: number, a: number) {
    const ctx = this.ctx
    ctx.fillStyle = `rgba(255,255,255,${a})`
    ctx.beginPath()
    ctx.moveTo(x, y - r)
    ctx.quadraticCurveTo(x, y, x + r, y)
    ctx.quadraticCurveTo(x, y, x, y + r)
    ctx.quadraticCurveTo(x, y, x - r, y)
    ctx.quadraticCurveTo(x, y, x, y - r)
    ctx.fill()
  }

  private drawLoot(s: number) {
    const ctx = this.ctx
    for (const l of this.loot) {
      if (l.taken) continue
      const tier = RARITY_ORDER.indexOf(l.rarity)
      const bob = Math.sin(this.t * 3 + l.x * 2) * 0.06
      const x = l.x * s
      const y = (l.y + bob) * s
      const color = l.rarity === 'mythic' ? `hsl(${(this.t * 120) % 360} 90% 70%)` : RARITY[l.rarity].color
      if (tier >= 1 || l.jackpot) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, s * (0.45 + tier * 0.08))
        glow.addColorStop(0, `${l.jackpot ? '#fbbf24' : RARITY[l.rarity].color}88`)
        glow.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(x, y, s * (0.45 + tier * 0.08), 0, TAU)
        ctx.fill()
      }
      if (l.jackpot) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(this.t)
        ctx.strokeStyle = 'rgba(251,191,36,0.8)'
        ctx.lineWidth = 2
        for (let k = 0; k < 8; k++) {
          ctx.rotate(TAU / 8)
          ctx.beginPath()
          ctx.moveTo(s * 0.3, 0)
          ctx.lineTo(s * 0.55, 0)
          ctx.stroke()
        }
        ctx.restore()
      }
      const r = s * (0.18 + tier * 0.025)
      this.gem(x, y, r, color)
      const tw = Math.sin(this.t * 2.2 + l.x * 7.3 + l.y * 3.1)
      if (tw > 0.75) this.sparkle(x + r * 0.7, y - r * 0.8, r * 0.7 * ((tw - 0.75) / 0.25), 0.9)
    }
  }

  private drawVaults(s: number) {
    const ctx = this.ctx
    const pal = this.o.loc.palette
    for (const v of this.vaults) {
      const x = (v.x - 0.45) * s
      const y = (v.y - 0.45) * s
      const size = 0.9 * s
      if (!v.revealed) {
        this.paintWall(ctx, (v.x - 0.5) * s, (v.y - 0.5) * s, s, true, { n: true, w: true, e: true })
        if (Math.sin(this.t * 1.7 + v.x) > 0.93) this.sparkle(x + size * 0.7, y + size * 0.3, s * 0.12, 0.85)
        continue
      }
      const vx = v.x * s
      const vy = v.y * s
      ctx.fillStyle = 'rgba(0,0,0,0.45)'
      ctx.beginPath()
      ctx.roundRect(x + s * 0.06, y + s * 0.1, size, size, s * 0.12)
      ctx.fill()
      const metal = ctx.createLinearGradient(x, y, x + size, y + size)
      metal.addColorStop(0, v.hidden ? '#e11d48' : '#9ca3af')
      metal.addColorStop(0.5, v.hidden ? '#9f1239' : '#4b5563')
      metal.addColorStop(1, v.hidden ? '#4c0519' : '#1f2937')
      ctx.fillStyle = metal
      ctx.beginPath()
      ctx.roundRect(x, y, size, size, s * 0.12)
      ctx.fill()
      ctx.strokeStyle = v.hidden ? '#fda4af' : '#d1d5db'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      for (const [bx, by] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) {
        ctx.beginPath()
        ctx.arc(x + size * bx, y + size * by, s * 0.035, 0, TAU)
        ctx.fill()
      }
      if (v.cracked) {
        ctx.fillStyle = '#05070c'
        ctx.beginPath()
        ctx.roundRect(x + size * 0.14, y + size * 0.14, size * 0.72, size * 0.72, s * 0.06)
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'
        ctx.stroke()
        continue
      }
      const dial = ctx.createRadialGradient(vx - size * 0.08, vy - size * 0.08, 0, vx, vy, size * 0.3)
      dial.addColorStop(0, '#475569')
      dial.addColorStop(1, '#0f172a')
      ctx.fillStyle = dial
      ctx.beginPath()
      ctx.arc(vx, vy, size * 0.28, 0, TAU)
      ctx.fill()
      ctx.strokeStyle = v.jammed ? '#f87171' : pal.accent
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(vx, vy, size * 0.28, 0, TAU)
      ctx.stroke()
      for (let k = 0; k < 4; k++) {
        const a = this.t * 0.8 + (k * TAU) / 4
        ctx.beginPath()
        ctx.moveTo(vx, vy)
        ctx.lineTo(vx + Math.cos(a) * size * 0.24, vy + Math.sin(a) * size * 0.24)
        ctx.stroke()
      }
      ctx.fillStyle = v.jammed ? '#f87171' : pal.accent
      ctx.beginPath()
      ctx.arc(vx, vy, size * 0.07, 0, TAU)
      ctx.fill()
      if (!v.jammed) {
        ctx.globalAlpha = 0.5 + Math.sin(this.t * 3) * 0.3
        ctx.strokeStyle = pal.accent
        ctx.strokeRect(x - 3, y - 3, size + 6, size + 6)
        ctx.globalAlpha = 1
      }
    }
  }

  private drawCam(c: Cam, s: number) {
    const ctx = this.ctx
    ctx.save()
    ctx.translate(c.x * s, c.y * s)
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.2, 0, TAU)
    ctx.fill()
    ctx.rotate(c.angle)
    ctx.fillStyle = c.disabled > 0 ? '#475569' : '#e2e8f0'
    ctx.fillRect(-s * 0.08, -s * 0.11, s * 0.34, s * 0.22)
    const on = c.disabled <= 0 && Math.sin(this.t * 6) > 0
    ctx.fillStyle = c.disabled > 0 ? '#22d3ee' : c.cooldown > 0 || c.meter > 0.3 ? '#ef4444' : on ? '#ef4444' : '#7f1d1d'
    ctx.beginPath()
    ctx.arc(s * 0.22, 0, s * 0.05, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  private drawGuard(g: Guard, s: number) {
    const ctx = this.ctx
    const x = g.x * s
    const y = g.y * s
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.beginPath()
    ctx.ellipse(x + 2, y + 4, s * 0.34, s * 0.3, 0, 0, TAU)
    ctx.fill()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(g.facing)
    const walk = g.state === 'search' ? 0 : Math.sin(this.t * 9 + g.phase) * s * 0.06
    ctx.fillStyle = '#0b1220'
    ctx.beginPath()
    ctx.ellipse(s * 0.1 + walk, -s * 0.15, s * 0.09, s * 0.07, 0, 0, TAU)
    ctx.ellipse(s * 0.1 - walk, s * 0.15, s * 0.09, s * 0.07, 0, 0, TAU)
    ctx.fill()
    const uni = ctx.createRadialGradient(-s * 0.08, -s * 0.1, 0, 0, 0, s * 0.38)
    uni.addColorStop(0, '#3b5bdb')
    uni.addColorStop(1, '#172554')
    ctx.fillStyle = uni
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 0.27, s * 0.34, 0, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath()
    ctx.arc(s * 0.05, -s * 0.2, s * 0.04, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#1f2937'
    ctx.beginPath()
    ctx.roundRect(s * 0.16, s * 0.13, s * 0.2, s * 0.08, 2)
    ctx.fill()
    const tip = ctx.createRadialGradient(s * 0.37, s * 0.17, 0, s * 0.37, s * 0.17, s * 0.14)
    tip.addColorStop(0, g.state === 'chase' ? 'rgba(254,202,202,1)' : 'rgba(254,249,195,1)')
    tip.addColorStop(1, 'rgba(254,249,195,0)')
    ctx.fillStyle = tip
    ctx.beginPath()
    ctx.arc(s * 0.37, s * 0.17, s * 0.14, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#d6a77a'
    ctx.beginPath()
    ctx.arc(s * 0.03, 0, s * 0.16, 0, TAU)
    ctx.fill()
    const cap = ctx.createLinearGradient(-s * 0.16, 0, s * 0.16, 0)
    cap.addColorStop(0, '#020617')
    cap.addColorStop(1, '#1e293b')
    ctx.fillStyle = cap
    ctx.beginPath()
    ctx.arc(-s * 0.01, 0, s * 0.165, Math.PI * 0.5, Math.PI * 1.5)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(-s * 0.02, -s * 0.165, s * 0.12, s * 0.33, s * 0.04)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.ellipse(s * 0.13, 0, s * 0.06, s * 0.15, 0, -Math.PI / 2, Math.PI / 2)
    ctx.fill()
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(-s * 0.08, -s * 0.03, s * 0.05, s * 0.06)
    ctx.restore()
    if (g.state !== 'patrol' && g.state !== 'return') {
      const icon = g.state === 'chase' ? '!' : '?'
      ctx.font = `${Math.round(s * 0.55)}px ${this.fontDisplay}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'
      ctx.strokeText(icon, x, y - s * 0.62)
      ctx.fillStyle = g.state === 'chase' ? '#f87171' : '#fde047'
      ctx.fillText(icon, x, y - s * 0.62)
    } else if (g.sus > 0.05) {
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(x, y - s * 0.6, s * 0.14, -Math.PI / 2, -Math.PI / 2 + TAU * g.sus)
      ctx.stroke()
    }
  }

  private drawPlayer(s: number) {
    const ctx = this.ctx
    const p = this.player
    const o = this.o.outfit
    const x = p.x * s
    const y = p.y * s
    if (this.boost > 0) {
      ctx.fillStyle = 'rgba(52,211,153,0.25)'
      ctx.beginPath()
      ctx.arc(x, y, s * 0.55, 0, TAU)
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.beginPath()
    ctx.ellipse(x + 2, y + 4, s * 0.34, s * 0.3, 0, 0, TAU)
    ctx.fill()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(p.facing)
    const bag = s * (0.14 + 0.2 * this.greed)
    if (this.carried > 0) {
      const sack = ctx.createRadialGradient(-s * 0.34, -bag * 0.3, 0, -s * 0.3, 0, bag)
      sack.addColorStop(0, '#d6a24a')
      sack.addColorStop(1, '#7c4a0a')
      ctx.fillStyle = sack
      ctx.beginPath()
      ctx.arc(-s * 0.3, 0, bag, 0, TAU)
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = '#5b3507'
      ctx.fillRect(-s * 0.3 + bag * 0.75, -s * 0.04, s * 0.06, s * 0.08)
      ctx.fillStyle = '#fde047'
      ctx.font = `${Math.round(bag * 1.2)}px ${this.fontDisplay}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.save()
      ctx.translate(-s * 0.3, 0)
      ctx.rotate(-p.facing)
      ctx.fillText('€', 0, 1)
      ctx.restore()
    }
    const swing = p.moving ? Math.sin(p.step * 5) * s * 0.08 : 0
    ctx.fillStyle = o.accent
    ctx.beginPath()
    ctx.arc(s * 0.12, -s * 0.24 + swing, s * 0.08, 0, TAU)
    ctx.arc(s * 0.12, s * 0.24 - swing, s * 0.08, 0, TAU)
    ctx.fill()
    ctx.fillStyle = o.body
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 0.26, s * 0.33, 0, 0, TAU)
    ctx.fill()
    const sheen = ctx.createRadialGradient(-s * 0.06, -s * 0.12, 0, 0, 0, s * 0.36)
    sheen.addColorStop(0, 'rgba(255,255,255,0.28)')
    sheen.addColorStop(0.6, 'rgba(255,255,255,0)')
    sheen.addColorStop(1, 'rgba(0,0,0,0.35)')
    ctx.fillStyle = sheen
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = o.head
    ctx.beginPath()
    ctx.arc(s * 0.02, 0, s * 0.17, 0, TAU)
    ctx.fill()
    const headShade = ctx.createRadialGradient(s * 0.06, -s * 0.06, 0, s * 0.02, 0, s * 0.18)
    headShade.addColorStop(0, 'rgba(255,255,255,0.2)')
    headShade.addColorStop(1, 'rgba(0,0,0,0.25)')
    ctx.fillStyle = headShade
    ctx.fill()
    this.drawAccessory(o, s)
    ctx.restore()
  }

  private drawAccessory(o: Outfit, s: number) {
    const ctx = this.ctx
    ctx.fillStyle = o.accent
    switch (o.accessory) {
      case 'beanie':
        ctx.beginPath()
        ctx.arc(-s * 0.01, 0, s * 0.17, Math.PI * 0.55, Math.PI * 1.45)
        ctx.fill()
        ctx.fillRect(-s * 0.04, -s * 0.15, s * 0.05, s * 0.3)
        break
      case 'cap':
        ctx.beginPath()
        ctx.arc(0, 0, s * 0.17, Math.PI * 0.5, Math.PI * 1.5)
        ctx.fill()
        ctx.fillRect(0, -s * 0.13, s * 0.2, s * 0.26)
        break
      case 'mask':
        ctx.fillRect(s * 0.05, -s * 0.16, s * 0.1, s * 0.32)
        break
      case 'hood':
        ctx.fillStyle = o.body
        ctx.beginPath()
        ctx.arc(0, 0, s * 0.2, Math.PI * 0.35, Math.PI * 1.65)
        ctx.fill()
        ctx.fillStyle = o.accent
        ctx.fillRect(s * 0.08, -s * 0.12, s * 0.05, s * 0.24)
        break
      case 'headphones':
        ctx.fillRect(-s * 0.04, -s * 0.24, s * 0.08, s * 0.1)
        ctx.fillRect(-s * 0.04, s * 0.14, s * 0.08, s * 0.1)
        ctx.fillRect(-s * 0.02, -s * 0.18, s * 0.04, s * 0.36)
        break
      case 'tophat':
        ctx.beginPath()
        ctx.arc(0, 0, s * 0.2, 0, TAU)
        ctx.fill()
        ctx.fillStyle = '#ef4444'
        ctx.beginPath()
        ctx.arc(0, 0, s * 0.13, 0, TAU)
        ctx.fill()
        ctx.fillStyle = o.accent
        ctx.beginPath()
        ctx.arc(0, 0, s * 0.1, 0, TAU)
        ctx.fill()
        break
      case 'ears':
        ctx.beginPath()
        ctx.moveTo(-s * 0.05, -s * 0.1)
        ctx.lineTo(-s * 0.2, -s * 0.24)
        ctx.lineTo(s * 0.02, -s * 0.2)
        ctx.moveTo(-s * 0.05, s * 0.1)
        ctx.lineTo(-s * 0.2, s * 0.24)
        ctx.lineTo(s * 0.02, s * 0.2)
        ctx.fill()
        break
      case 'crown':
        ctx.fillStyle = '#fde047'
        for (let k = 0; k < 5; k++) {
          const a = (k * TAU) / 5
          ctx.beginPath()
          ctx.moveTo(Math.cos(a) * s * 0.08, Math.sin(a) * s * 0.08)
          ctx.lineTo(Math.cos(a + 0.35) * s * 0.2, Math.sin(a + 0.35) * s * 0.2)
          ctx.lineTo(Math.cos(a - 0.35) * s * 0.2, Math.sin(a - 0.35) * s * 0.2)
          ctx.fill()
        }
        break
    }
  }

  /** The single thing the player should do right now, recomputed every frame. */
  private objective(): { text: string; color: string; target: V | null; progress: number | null } {
    const p = this.player
    const goal = this.o.loc.goal
    const nearest = (list: V[]) => {
      let best: V | null = null
      let bd = Infinity
      for (const v of list) {
        const d = dist(v, p)
        if (d < bd) {
          bd = d
          best = v
        }
      }
      return best
    }
    if (this.timeLeft < 30 || this.security >= 5) {
      return { text: 'Ren nu naar de vluchtauto!', color: '#f87171', target: this.exitCenter, progress: null }
    }
    const jackpot = this.o.jackpot ? this.loot.find((l) => l.jackpot && !l.taken) : undefined
    if (jackpot) return { text: 'Zoek de gouden buit met de ster', color: '#fbbf24', target: jackpot, progress: null }
    if (this.vans.length && this.carried > this.stashed && this.greed >= 0.6) {
      return { text: 'Tas vol: laad in bij het busje', color: '#fbbf24', target: nearest(this.vans), progress: null }
    }
    if (this.carried >= goal) {
      return { text: 'Doel gehaald! Ga naar de vluchtauto', color: '#34d399', target: this.exitCenter, progress: 1 }
    }
    const open: V[] = [...this.loot.filter((l) => !l.taken), ...this.vaults.filter((v) => v.revealed && !v.cracked && !v.jammed)]
    const next = nearest(open)
    if (!next) return { text: 'Alles gepakt. Ga naar de vluchtauto', color: '#34d399', target: this.exitCenter, progress: this.carried / goal }
    return { text: `Pak buit: ${formatMoney(this.carried)} van ${formatMoney(goal)}`, color: '#ffffff', target: next, progress: this.carried / goal }
  }

  private drawExitArrow(s: number) {
    const ctx = this.ctx
    const { w, h, cx, cy } = this.view
    const obj = this.state === 'play' ? this.objective() : null
    const target = obj?.target ?? this.exitCenter
    const toExit = target === this.exitCenter
    const color = obj ? (toExit && obj.color === '#ffffff' ? '#34d399' : obj.color) : '#34d399'
    const ex = target.x * s - cx
    const ey = target.y * s - cy
    const top = 128
    const bottom = h - (this.o.touch ? 200 : 60)
    const inside = ex > 20 && ex < w - 20 && ey > top && ey < bottom
    ctx.fillStyle = color
    if (inside) {
      if (toExit && this.carried <= 0) return
      if (this.target) return
      const b = Math.sin(this.t * 5) * 5
      ctx.beginPath()
      ctx.moveTo(ex, ey - s * 0.8 + b)
      ctx.lineTo(ex - 10, ey - s * 0.8 - 14 + b)
      ctx.lineTo(ex + 10, ey - s * 0.8 - 14 + b)
      ctx.fill()
      return
    }
    const ax = clamp(ex, 28, w - 28)
    const ay = clamp(ey, top + 10, bottom - 10)
    const ang = Math.atan2(ey - ay, ex - ax)
    ctx.save()
    ctx.translate(ax, ay)
    ctx.fillStyle = 'rgba(8,12,22,0.85)'
    ctx.beginPath()
    ctx.arc(0, 0, 20, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.rotate(ang)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(14, 0)
    ctx.lineTo(-6, -9)
    ctx.lineTo(-6, 9)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  private pill(x: number, y: number, w: number, h: number, fill: string) {
    const ctx = this.ctx
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, h / 2)
    ctx.fill()
  }

  private drawHud() {
    const ctx = this.ctx
    const { w } = this.view
    const x = 10
    const y = 10
    const pw = w - 20 - 54
    const ph = 66
    ctx.fillStyle = 'rgba(8,12,22,0.82)'
    ctx.beginPath()
    ctx.roundRect(x, y, pw, ph, 14)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    const low = this.timeLeft < 30
    ctx.font = `24px ${this.fontDisplay}`
    ctx.fillStyle = low ? (Math.sin(this.t * 8) > 0 ? '#f87171' : '#fecaca') : '#ffffff'
    ctx.fillText(formatTime(this.timeLeft), x + 12, y + 23)
    ctx.fillStyle = '#fbbf24'
    ctx.fillText(formatMoney(this.carried), x + 72, y + 23)

    const pipW = 11
    const px = x + pw - 12 - 5 * (pipW + 4)
    for (let i = 0; i < 5; i++) {
      const on = i < this.security
      ctx.fillStyle = on ? (i >= 4 ? '#ef4444' : i >= 2 ? '#f59e0b' : '#38bdf8') : 'rgba(255,255,255,0.15)'
      ctx.beginPath()
      ctx.roundRect(px + i * (pipW + 4), y + 15, pipW, 16, 3)
      ctx.fill()
    }
    ctx.font = `600 10px ${this.fontSans}`
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.textAlign = 'right'
    ctx.fillText('ALARM', px - 6, y + 23)

    ctx.textAlign = 'left'
    ctx.fillText('HEBZUCHT', x + 12, y + 49)
    const bx = x + 74
    const bw = pw - 74 - 70
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    ctx.beginPath()
    ctx.roundRect(bx, y + 44, bw, 10, 5)
    ctx.fill()
    const gc = this.greed < 0.5 ? '#34d399' : this.greed < 0.8 ? '#fbbf24' : '#f87171'
    ctx.fillStyle = gc
    ctx.beginPath()
    ctx.roundRect(bx, y + 44, Math.max(10, bw * this.greed), 10, 5)
    ctx.fill()

    ctx.textAlign = 'right'
    ctx.font = `18px ${this.fontDisplay}`
    ctx.fillStyle = this.combo > 1 ? '#c084fc' : 'rgba(255,255,255,0.35)'
    ctx.fillText(`KOMBO x${this.comboMult().toFixed(1)}`, x + pw - 12, y + 49)
    if (this.comboTimer > 0 && this.combo > 1) {
      ctx.fillStyle = '#c084fc'
      ctx.fillRect(x + pw - 62, y + 60, (50 * this.comboTimer) / 4.5, 2)
    }

    let below = y + ph + 6
    if (this.state === 'play' || this.state === 'paused') {
      const obj = this.objective()
      const oh = 32
      ctx.fillStyle = 'rgba(8,12,22,0.88)'
      ctx.beginPath()
      ctx.roundRect(x, below, w - 20, oh, 10)
      ctx.fill()
      ctx.strokeStyle = obj.color
      ctx.globalAlpha = 0.55
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.globalAlpha = 1
      if (obj.progress !== null) {
        ctx.fillStyle = obj.progress >= 1 ? '#34d399' : '#fbbf24'
        ctx.fillRect(x + 10, below + oh - 5, (w - 40) * clamp(obj.progress, 0, 1), 2)
      }
      ctx.fillStyle = obj.color
      ctx.beginPath()
      ctx.arc(x + 16, below + oh / 2 - 1, 4, 0, TAU)
      ctx.fill()
      ctx.font = `700 14px ${this.fontSans}`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(obj.text, x + 28, below + oh / 2 - 1, w - 20 - 40)
      below += oh + 6
    }

    if (this.o.eventId !== 'none' && this.elapsed < 8) {
      // event chip below the objective while the run warms up
      const label = { blackout: 'STROOMSTORING', double: 'DUBBELE DIENST', goldrush: 'GOUDKOORTS', fog: 'NACHTMIST', none: '' }[this.o.eventId]
      ctx.font = `700 11px ${this.fontSans}`
      const tw = ctx.measureText(label).width + 20
      this.pill(x, below, tw, 22, 'rgba(192,132,252,0.9)')
      ctx.fillStyle = '#1e1b4b'
      ctx.textAlign = 'center'
      ctx.fillText(label, x + tw / 2, below + 11)
    }
  }

  private drawPrompt() {
    const t = this.target
    if (!t || this.state !== 'play') return
    const ctx = this.ctx
    const { w, h } = this.view
    let label: string
    let color = '#ffffff'
    if (t.kind === 'exit') {
      label = this.carried > 0 ? `Ontsnap met ${formatMoney(this.carried)}` : 'Ontsnap zonder buit'
      color = '#34d399'
    } else if (t.kind === 'stash') {
      label = `Laad ${formatMoney(this.carried - this.stashed)} in het busje`
      color = '#fbbf24'
    } else if (t.kind === 'loot') {
      label = `Pak ${this.o.loc.items[t.ref.rarity]}`
      color = t.ref.jackpot ? '#fbbf24' : RARITY[t.ref.rarity].color
    } else {
      label = t.ref.hidden ? 'Kraak de geheime kluis' : 'Kraak de kluis'
      color = this.o.loc.palette.accent
    }
    const text = this.o.touch ? label : `[E]  ${label}`
    ctx.font = `700 15px ${this.fontSans}`
    const tw = Math.min(w - 40, ctx.measureText(text).width + 32)
    // Touch controls stack up to ~240px from the bottom; keep the prompt clear of them.
    const y = this.o.touch ? h - 300 : h - 112
    this.pill(w / 2 - tw / 2, y, tw, 40, 'rgba(8,12,22,0.9)')
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(w / 2 - tw / 2, y, tw, 40, 20)
    ctx.stroke()
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, w / 2, y + 21, w - 56)
  }

  private drawCrack() {
    const c = this.crack!
    const ctx = this.ctx
    const { w, h } = this.view
    const cx = w / 2
    const cy = h * 0.46
    const r = Math.min(w, h) * 0.24
    ctx.fillStyle = 'rgba(5,8,15,0.55)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#111827'
    ctx.beginPath()
    ctx.arc(cx, cy, r + 18, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = '#374151'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, TAU)
    ctx.stroke()
    ctx.strokeStyle = c.flash > 0 ? '#ffffff' : '#34d399'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.arc(cx, cy, r, c.target - c.width / 2, c.target + c.width / 2)
    ctx.stroke()
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(c.angle) * (r + 6), cy + Math.sin(c.angle) * (r + 6))
    ctx.stroke()
    ctx.lineCap = 'butt'
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath()
    ctx.arc(cx, cy, 8, 0, TAU)
    ctx.fill()
    const dots = c.need
    for (let i = 0; i < dots; i++) {
      ctx.fillStyle = i < c.locked ? '#34d399' : 'rgba(255,255,255,0.2)'
      ctx.beginPath()
      ctx.arc(cx - ((dots - 1) * 18) / 2 + i * 18, cy + r + 42, 6, 0, TAU)
      ctx.fill()
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffffff'
    ctx.font = `22px ${this.fontDisplay}`
    ctx.fillText('KLUIS KRAKEN', cx, cy - r - 44)
    ctx.font = `600 14px ${this.fontSans}`
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    ctx.fillText(this.o.touch ? 'Tik op KRAAK als de wijzer in het groen staat' : 'Druk op E als de wijzer in het groen staat', cx, cy - r - 20, w - 32)
    ctx.fillText(`Missers: ${c.v.misses} van 3`, cx, cy + r + 66)
  }

  private drawBanner() {
    const b = this.banner
    if (!b) return
    const ctx = this.ctx
    const { w, h } = this.view
    const a = clamp(b.t / 0.4, 0, 1) * clamp((2.6 - b.t) / 0.2, 0, 1)
    const y = h * 0.25
    ctx.globalAlpha = a
    ctx.fillStyle = 'rgba(8,12,22,0.75)'
    ctx.fillRect(0, y - 34, w, 74)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `32px ${this.fontDisplay}`
    ctx.fillStyle = b.color
    ctx.fillText(b.title, w / 2, y - 6, w - 24)
    ctx.font = `600 14px ${this.fontSans}`
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.fillText(b.sub, w / 2, y + 22, w - 24)
    ctx.globalAlpha = 1
  }

  private drawOver() {
    const ctx = this.ctx
    const { w, h } = this.view
    const a = clamp((1.8 - this.overT) / 0.4, 0, 1)
    ctx.fillStyle = `rgba(5,8,15,${0.65 * a})`
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = a
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `56px ${this.fontDisplay}`
    ctx.fillStyle = this.overWin ? '#34d399' : '#f87171'
    ctx.fillText(this.overWin ? 'ONTSNAPT!' : 'GEPAKT!', w / 2, h * 0.42)
    ctx.font = `600 16px ${this.fontSans}`
    ctx.fillStyle = '#ffffff'
    ctx.fillText(this.overWin ? `${formatMoney(this.carried)} veiliggesteld` : this.overReason, w / 2, h * 0.42 + 44, w - 32)
    ctx.globalAlpha = 1
  }
}
