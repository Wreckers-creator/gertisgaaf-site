import { LEVEL_COUNT } from '@/lib/crush'

export type World = {
  index: number
  name: string
  image: string
  color: string
  first: number
  last: number
}

// Worlds 1-10 use their theme tokens; later worlds get a color from their hue.
const THEMES: { name: string; hue?: number }[] = [
  { name: 'Bobcatbos' },
  { name: 'Pixelwoestijn' },
  { name: 'IJsgrot' },
  { name: 'Neonstad' },
  { name: 'Snoepzee' },
  { name: 'Lavaberg' },
  { name: 'Wolkenrijk' },
  { name: 'Ruimtestation' },
  { name: 'Spookslot' },
  { name: 'Gouden Top' },
  { name: 'Kaasland', hue: 90 },
  { name: 'Tulpenvelden', hue: 10 },
  { name: 'Paddenstoelenbos', hue: 300 },
  { name: 'Piratenbaai', hue: 200 },
  { name: 'Dinodal', hue: 130 },
  { name: 'Robotfabriek', hue: 50 },
  { name: 'Jungletempel', hue: 150 },
  { name: 'Koraalrif', hue: 190 },
  { name: 'Kermis', hue: 340 },
  { name: 'Zweefeilanden', hue: 280 },
  { name: 'Zandkastelen', hue: 80 },
  { name: 'Noorderlicht', hue: 165 },
  { name: 'Bamboetuin', hue: 140 },
  { name: 'Kristalmijn', hue: 320 },
  { name: 'Stoomtrein', hue: 30 },
  { name: 'Honingraat', hue: 85 },
  { name: 'Koekjesbakkerij', hue: 60 },
  { name: 'Vulkaaneiland', hue: 25 },
  { name: 'Wintersdorp', hue: 230 },
  { name: 'Arcadehal', hue: 330 },
  { name: 'Grachtenstad', hue: 45 },
  { name: 'Drakennest', hue: 20 },
  { name: 'Piramides', hue: 75 },
  { name: 'Kikkermoeras', hue: 120 },
  { name: 'Speelgoedkamer', hue: 0 },
  { name: 'Ballonfestival', hue: 15 },
  { name: 'Zeppelinhaven', hue: 55 },
  { name: 'Herfstbos', hue: 40 },
  { name: 'Maanbasis', hue: 250 },
  { name: 'Sterrenwacht', hue: 270 },
  { name: 'Circus', hue: 5 },
  { name: 'Glazen Kas', hue: 155 },
  { name: 'Watervallen', hue: 205 },
  { name: 'Ridderburcht', hue: 260 },
  { name: 'Disco', hue: 310 },
  { name: 'Safari', hue: 70 },
  { name: 'Toverbibliotheek', hue: 290 },
  { name: 'Klokkentoren', hue: 65 },
  { name: 'Zwart Gat', hue: 295 },
  { name: 'Gouden Paleis', hue: 88 },
]

export const WORLD_SIZE = LEVEL_COUNT / THEMES.length

export const WORLDS: World[] = THEMES.map(({ name, hue }, i) => ({
  index: i + 1,
  name,
  image: `/images/crush/world-${i + 1}.webp`,
  color: hue === undefined ? `var(--world-${i + 1})` : `oklch(0.8 0.15 ${hue})`,
  first: i * WORLD_SIZE + 1,
  last: (i + 1) * WORLD_SIZE,
}))

export function worldOf(level: number): World {
  const i = Math.min(WORLDS.length - 1, Math.max(0, Math.floor((level - 1) / WORLD_SIZE)))
  return WORLDS[i]
}

export const isWorldEnd = (level: number) => level % WORLD_SIZE === 0
