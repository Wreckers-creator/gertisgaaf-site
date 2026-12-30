import { getGoatOfWeek } from '@/lib/goat-of-week'
import { GoatOfWeekCard } from './goat-of-week-card'

export async function GoatOfWeek() {
  const goat = await getGoatOfWeek()
  return <GoatOfWeekCard initial={goat} />
}
