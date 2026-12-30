export const ANNOUNCEMENT_LINKS = [
  { href: '', label: 'Geen knop' },
  { href: '/stemmen', label: 'Stemmen' },
  { href: '/meedoen', label: 'Meedoen' },
  { href: '/bingo', label: 'Bingo' },
  { href: '/spelen', label: 'Spelen' },
  { href: '/volgen', label: 'Volgen' },
] as const

export type AnnouncementLink = (typeof ANNOUNCEMENT_LINKS)[number]['href']

export type Announcement = { text: string; link: AnnouncementLink; updatedAt: string }

export type NextStream = { at: string; title: string }

export type PublicSettings = {
  ideasOpen: boolean
  announcement: Announcement | null
  nextStream: NextStream | null
}

export const NEXT_STREAM_VISIBLE_AFTER_START_MS = 5 * 60 * 60 * 1000

export type PublicQuestion = {
  id: number
  question: string
  featured: { name: string; text: string } | null
  answered: boolean
}

export type Answer = { id: number; name: string; text: string; createdAt: string }

export type AdminQuestion = {
  id: number
  question: string
  status: 'open' | 'closed'
  createdAt: string
  featuredAnswerId: number | null
  total: number
  answers: Answer[]
}
