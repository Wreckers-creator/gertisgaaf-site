import { sql } from '@/lib/db'

export type PlayerOfWeek = {
  name: string
  score: number
  fromLastWeek: boolean
}

// The champion is last week's Stack It #1, so the name and target stay fixed for the whole week.
// If nobody played last week, the current week's leader is shown instead. Weeks start Monday 00:00 Amsterdam time.
export async function getPlayerOfWeek(): Promise<PlayerOfWeek | null> {
  const rows = await sql.query(
    `WITH bounds AS (
       SELECT (date_trunc('week', now() AT TIME ZONE 'Europe/Amsterdam') AT TIME ZONE 'Europe/Amsterdam') AS this_week
     ),
     candidates AS (
       SELECT s.name, s.score, s.created_at, (s.created_at < b.this_week) AS last_week
       FROM gg_game_scores s, bounds b
       WHERE s.game = 'stack'
         AND s.created_at >= b.this_week - interval '7 days'
     )
     SELECT name, score, last_week
     FROM candidates
     ORDER BY last_week DESC, score DESC, created_at ASC
     LIMIT 1`,
  )
  const row = rows[0]
  if (!row) return null
  return { name: row.name as string, score: Number(row.score), fromLastWeek: Boolean(row.last_week) }
}
