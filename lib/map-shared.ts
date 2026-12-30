import {
  Banknote,
  Camera,
  Car,
  CircleHelp,
  Crosshair,
  Flag,
  Gamepad2,
  Gem,
  House,
  Landmark,
  MapPin,
  Package,
  PawPrint,
  PenTool,
  Plane,
  Rocket,
  Sailboat,
  Scissors,
  Shirt,
  Store,
  Utensils,
  Vault,
  Warehouse,
  Wine,
  type LucideIcon,
} from 'lucide-react'

export const MAP_SIZE = 1024

export type MapTone = 'primary' | 'accent' | 'gold' | 'teal' | 'online'

export type MapCategory = { id: string; label: string; icon: LucideIcon }
export type MapGroup = { id: string; label: string; tone: MapTone; categories: MapCategory[] }

export const MAP_GROUPS: MapGroup[] = [
  {
    id: 'plaatsen',
    label: 'Plaatsen',
    tone: 'primary',
    categories: [{ id: 'gebieden', label: 'Gebieden', icon: MapPin }],
  },
  {
    id: 'persoonlijk',
    label: 'Persoonlijk',
    tone: 'online',
    categories: [
      { id: 'garages', label: 'Garages', icon: Warehouse },
      { id: 'safehouses', label: 'Safehouses', icon: House },
    ],
  },
  {
    id: 'geld',
    label: 'Overvallen & geld',
    tone: 'gold',
    categories: [
      { id: 'geldautomaten', label: 'Geldautomaten', icon: Banknote },
      { id: 'banken', label: 'Banken', icon: Landmark },
      { id: 'helers', label: 'Helers', icon: Store },
      { id: 'kluizen', label: 'Kluizen', icon: Vault },
      { id: 'juweliers', label: 'Juweliers', icon: Gem },
    ],
  },
  {
    id: 'activiteiten',
    label: 'Activiteiten',
    tone: 'accent',
    categories: [
      { id: 'arcades', label: 'Arcades', icon: Gamepad2 },
      { id: 'races', label: 'Races', icon: Flag },
      { id: 'stunts', label: 'Stuntsprongen', icon: Rocket },
      { id: 'mysteries', label: 'Mysteries', icon: CircleHelp },
    ],
  },
  {
    id: 'winkels',
    label: 'Winkels',
    tone: 'teal',
    categories: [
      { id: 'kleding', label: 'Kleding', icon: Shirt },
      { id: 'wapens', label: 'Wapens', icon: Crosshair },
      { id: 'kappers', label: 'Kappers', icon: Scissors },
      { id: 'tattoo', label: 'Tattooshops', icon: PenTool },
      { id: 'eten', label: 'Eten', icon: Utensils },
      { id: 'bars', label: 'Bars & clubs', icon: Wine },
    ],
  },
  {
    id: 'vervoer',
    label: 'Vervoer',
    tone: 'primary',
    categories: [
      { id: 'voertuigen', label: 'Voertuigen', icon: Car },
      { id: 'boten', label: 'Boten', icon: Sailboat },
      { id: 'vliegvelden', label: 'Vliegvelden', icon: Plane },
    ],
  },
  {
    id: 'verzamelen',
    label: 'Verzamelen',
    tone: 'gold',
    categories: [
      { id: 'verzamelobjecten', label: 'Verzamelobjecten', icon: Package },
      { id: 'dieren', label: 'Dieren', icon: PawPrint },
      { id: 'fotospots', label: 'Fotospots', icon: Camera },
    ],
  },
]

export const CATEGORY_IDS = MAP_GROUPS.flatMap((g) => g.categories.map((c) => c.id))

export const CATEGORY_INFO = Object.fromEntries(
  MAP_GROUPS.flatMap((g) => g.categories.map((c) => [c.id, { ...c, tone: g.tone, group: g.id }])),
) as Record<string, MapCategory & { tone: MapTone; group: string }>

export type MapLocation = {
  id: number
  category: string
  title: string
  description: string
  lat: number
  lng: number
}
