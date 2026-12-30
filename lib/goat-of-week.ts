import 'server-only'

export type GoatOfWeek = {
  name: string
  amount: string
  fromLastWeek: boolean
}

type TipeeeEvent = {
  type?: string
  created_at?: string
  parameters?: { username?: string; amount?: number | string; currency?: string }
}

function formatAmount(amount: number, currency = 'EUR') {
  try {
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `€${amount}`
  }
}

const API_URL = 'https://api.tipeeestream.com/v1.0/events.json'
const PAGE_SIZE = 100
const MAX_PAGES = 5
const TIME_ZONE = 'Europe/Amsterdam'

const amsterdamDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function toAmsterdamDay(date: Date) {
  return amsterdamDate.format(date)
}

function shiftDay(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function weekBounds(now = new Date()) {
  const today = toAmsterdamDay(now)
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay()
  const thisWeek = shiftDay(today, -((weekday + 6) % 7))
  return { thisWeek, lastWeek: shiftDay(thisWeek, -7) }
}

async function fetchDonations(apiKey: string, startDay: string) {
  const events: TipeeeEvent[] = []
  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(API_URL)
    url.searchParams.set('apiKey', apiKey)
    url.searchParams.append('type[]', 'donation')
    url.searchParams.set('start', startDay)
    url.searchParams.set('limit', String(PAGE_SIZE))
    url.searchParams.set('offset', String(page * PAGE_SIZE))

    const res = await fetch(url, { next: { revalidate: 5 } })
    if (!res.ok) throw new Error(`TipeeeStream responded ${res.status}`)
    const body = await res.json()
    const items: TipeeeEvent[] = body?.datas?.items ?? []
    events.push(...items)
    if (items.length < PAGE_SIZE) break
  }
  return events
}

function topDonor(events: TipeeeEvent[]) {
  let best: { name: string; amount: number; at: number; currency?: string } | null = null
  for (const event of events) {
    const name = event.parameters?.username?.trim()
    const amount = Number(event.parameters?.amount)
    if (!name || !Number.isFinite(amount) || amount <= 0) continue
    const at = new Date(event.created_at ?? 0).getTime()
    if (!best || amount > best.amount || (amount === best.amount && at < best.at)) best = { name, amount, at, currency: event.parameters?.currency }
  }
  return best ? { name: best.name, amount: formatAmount(best.amount, best.currency) } : null
}

// Whoever made this week's single highest donation is shown live (earliest wins a tie). Until someone donates this week, last
// week's winner stays on the card. Weeks start Monday 00:00 Amsterdam time.
export async function getGoatOfWeek(): Promise<GoatOfWeek | null> {
  const apiKey = process.env.TIPEEESTREAM_API_KEY
  if (!apiKey) return null

  const { thisWeek, lastWeek } = weekBounds()
  let events: TipeeeEvent[]
  try {
    events = await fetchDonations(apiKey, lastWeek)
  } catch (error) {
    console.error('Geitje van de week ophalen mislukt:', error)
    return null
  }

  const byWeek = { last: [] as TipeeeEvent[], current: [] as TipeeeEvent[] }
  for (const event of events) {
    if (event.type && event.type !== 'donation') continue
    if (!event.created_at) continue
    const day = toAmsterdamDay(new Date(event.created_at))
    if (day >= thisWeek) byWeek.current.push(event)
    else if (day >= lastWeek) byWeek.last.push(event)
  }

  const current = topDonor(byWeek.current)
  if (current) return { ...current, fromLastWeek: false }
  const last = topDonor(byWeek.last)
  return last ? { ...last, fromLastWeek: true } : null
}
