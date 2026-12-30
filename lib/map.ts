import { sql } from '@/lib/db'
import type { MapLocation } from '@/lib/map-shared'

export async function getMapLocations(): Promise<MapLocation[]> {
  const rows = await sql`
    SELECT id, category, title, description, lat, lng
    FROM gg_map_locations
    ORDER BY id
  `
  return rows as MapLocation[]
}

export async function addMapLocation(input: Omit<MapLocation, 'id'>) {
  await sql`
    INSERT INTO gg_map_locations (category, title, description, lat, lng)
    VALUES (${input.category}, ${input.title}, ${input.description}, ${input.lat}, ${input.lng})
  `
}

export async function deleteMapLocation(id: number) {
  await sql`DELETE FROM gg_map_locations WHERE id = ${id}`
}
