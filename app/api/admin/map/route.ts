import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { addMapLocation, deleteMapLocation, getMapLocations } from '@/lib/map'
import { CATEGORY_IDS, MAP_SIZE } from '@/lib/map-shared'

export const dynamic = 'force-dynamic'

const coord = z.number().finite().min(0).max(MAP_SIZE)

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('add'),
    category: z.enum(CATEGORY_IDS as [string, ...string[]]),
    title: z.string().trim().min(1).max(60),
    description: z.string().trim().max(280),
    lat: coord,
    lng: coord,
  }),
  z.object({ action: z.literal('delete'), id: z.number().int().positive() }),
])

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return Response.json({ error: 'Log eerst in' }, { status: 401 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Vul een naam in en kies een plek' }, { status: 400 })
  const a = parsed.data
  if (a.action === 'add') {
    await addMapLocation({ category: a.category, title: a.title, description: a.description, lat: a.lat, lng: a.lng })
  } else {
    await deleteMapLocation(a.id)
  }
  return Response.json(await getMapLocations())
}
