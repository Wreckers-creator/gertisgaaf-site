'use client'

import { useCallback, useEffect, useState } from 'react'
import { CATEGORIEEN, type CategorieId } from '@/lib/kaart/locaties'

// Fix 30-12-2026: standaard stonden alleen 'gebieden' aan, waardoor de kaart
// maar 6 van de 44 locaties toonde. Standaard staan nu ALLE categorieen aan,
// zodat alle locaties met een positie zichtbaar en filterbaar zijn.
// De sleutel is v3, zodat een oude v2-keuze (alleen gebieden) uit localStorage
// deze standaard niet meer kan overschrijven.
const FILTER_KEY = 'gg-kaart-filters-v4'
const FOUND_KEY = 'gg-kaart-gevonden-v2'

export const STANDAARD_FILTERS: CategorieId[] = []

const GELDIGE = new Set<string>(CATEGORIEEN.map((c) => c.id))

function lees<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function schrijf(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

export function useFilters() {
  const [actief, setActiefState] = useState<Set<CategorieId>>(() => new Set(STANDAARD_FILTERS))
  useEffect(() => {
    const opgeslagen = lees<string[]>(FILTER_KEY)
    if (Array.isArray(opgeslagen)) {
      const gefilterd = opgeslagen.filter((id): id is CategorieId => GELDIGE.has(id))
      // Een lege opgeslagen keuze valt terug op alle categorieen, zodat de
      // lijst nooit onbedoeld leeg is bij een eerste bezoek.
      if (gefilterd.length > 0) setActiefState(new Set(gefilterd))
    }
  }, [])
  const setActief = useCallback((next: Set<CategorieId>) => {
    setActiefState(next)
    schrijf(FILTER_KEY, [...next])
  }, [])
  return { actief, setActief }
}

export function useGevonden() {
  const [gevonden, setGevonden] = useState<Set<string>>(() => new Set())
  useEffect(() => {
    const opgeslagen = lees<string[]>(FOUND_KEY)
    if (Array.isArray(opgeslagen)) setGevonden(new Set(opgeslagen))
  }, [])
  const toggle = useCallback((slug: string) => {
    setGevonden((prev) => {
      const next = new Set(prev)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      schrijf(FOUND_KEY, [...next])
      return next
    })
  }, [])
  return { gevonden, toggle }
}
