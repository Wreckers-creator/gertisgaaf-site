import { randomBytes } from 'node:crypto'
import { sha256 } from '@/lib/auth'
import { sql } from '@/lib/db'
import { BELL_PERK, GAME_SECONDS } from '@/lib/bell'
import { isWeeklyGame, type GameId } from '@/lib/games'
import { canSaveLevel } from '@/lib/crush'

export const gameSeconds = (bonus: boolean) => GAME_SECONDS + (bonus ? BELL_PERK.extraSeconds : 0)
const MAX_STARTS_PER_10_MIN = 40

const BOBCAT_MAX_SCORE = 200
const BOBCAT_MAX_POINTS_PER_SECOND = 6
const STACK_MAX_SCORE = 500
const STACK_MIN_SECONDS_PER_LAYER = 0.25
const CRUSH_MIN_SECONDS = 4

export type GameScore = { name: string; score: number; createdAt: string }

// Weekly games only count scores from the current week (Monday 00:00 Amsterdam time). Old rows are kept for last week's champion.
const WEEK_START_SQL = `(date_trunc('week', now() AT TIME ZONE 'Europe/Amsterdam') AT TIME ZONE 'Europe/Amsterdam')`
const periodFilter = (game: GameId) => (isWeeklyGame(game) ? ` AND created_at >= ${WEEK_START_SQL}` : '')

export async function getLeaderboard(game: GameId, limit = 10): Promise<GameScore[]> {
  const rows = await sql.query(
    `SELECT name, score, created_at FROM (
       SELECT DISTINCT ON (coalesce(sub_id::text, lower(name))) name, score, created_at
       FROM gg_game_scores
       WHERE game = $1${periodFilter(game)}
       ORDER BY coalesce(sub_id::text, lower(name)), score DESC, created_at ASC
     ) best
     ORDER BY score DESC, created_at ASC
     LIMIT $2`,
    [game, limit],
  )
  return rows.map((r) => ({ name: r.name as string, score: r.score as number, createdAt: new Date(r.created_at as string).toISOString() }))
}

async function claimGameName(subId: number, name: string) {
  // A name belongs to one number: reject names used by another number or by older unlinked scores.
  try {
    const rows = await sql.query(
      `UPDATE gg_notify_subs SET game_name = $2
       WHERE id = $1 AND game_name IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM gg_game_scores
           WHERE lower(name) = lower($2) AND (sub_id IS NULL OR sub_id <> $1)
         )
       RETURNING game_name`,
      [subId, name],
    )
    if (rows[0]) return rows[0].game_name as string
  } catch (e) {
    if ((e as { code?: string }).code !== '23505') throw e
  }
  const current = await sql.query('SELECT game_name FROM gg_notify_subs WHERE id = $1', [subId])
  return (current[0]?.game_name as string | null) ?? null
}

export async function startRun(ipHash: string, subId: number, game: GameId) {
  const recent = await sql.query(
    `SELECT count(*)::int AS n FROM gg_game_runs WHERE ip_hash = $1 AND started_at > now() - interval '10 minutes'`,
    [ipHash],
  )
  if ((recent[0]?.n ?? 0) >= MAX_STARTS_PER_10_MIN) return null
  const token = randomBytes(24).toString('base64url')
  await sql.query('INSERT INTO gg_game_runs (token_hash, ip_hash, sub_id, game) VALUES ($1, $2, $3, $4)', [sha256(token), ipHash, subId, game])
  await sql.query(`DELETE FROM gg_game_runs WHERE started_at < now() - interval '1 day'`)
  return token
}

export async function getPlayerBest(subId: number, game: GameId) {
  const rows = await sql.query(
    `SELECT coalesce(max(score), 0)::int AS best FROM gg_game_scores WHERE game = $1 AND sub_id = $2${periodFilter(game)}`,
    [game, subId],
  )
  return (rows[0]?.best ?? 0) as number
}

function isPlausible(game: GameId, score: number, elapsed: number, bonus: boolean, previousBest: number) {
  if (game === 'crush') return canSaveLevel(score, previousBest) && elapsed >= CRUSH_MIN_SECONDS
  if (game === 'stack') return score <= Math.min(STACK_MAX_SCORE, Math.floor(elapsed / STACK_MIN_SECONDS_PER_LAYER))
  const seconds = gameSeconds(bonus)
  return elapsed >= seconds - 1 && score <= Math.min(BOBCAT_MAX_SCORE, seconds * BOBCAT_MAX_POINTS_PER_SECOND)
}

export async function finishRun(input: {
  game: GameId
  token: string
  name?: string
  score: number
  ipHash: string
  sub: { id: number; gameName: string | null }
}) {
  let name = input.sub.gameName
  if (!name) {
    if (!input.name) return { ok: false as const, reason: 'name-missing' as const }
    name = await claimGameName(input.sub.id, input.name)
    if (!name) return { ok: false as const, reason: 'name-taken' as const }
  }

  // Claim the run atomically so a token can only ever be used for one score, by the number and game that started it.
  const claimed = await sql.query(
    `UPDATE gg_game_runs SET finished_at = now()
     WHERE token_hash = $1 AND ip_hash = $2 AND sub_id = $3 AND game = $4 AND finished_at IS NULL
       AND started_at > now() - interval '15 minutes'
     RETURNING extract(epoch FROM (now() - started_at))::float AS elapsed, bonus`,
    [sha256(input.token), input.ipHash, input.sub.id, input.game],
  )
  const elapsed = claimed[0]?.elapsed as number | undefined
  if (elapsed === undefined) return { ok: false as const, reason: 'expired' as const }
  const previousBest = input.game === 'crush' ? await getPlayerBest(input.sub.id, 'crush') : 0
  if (!isPlausible(input.game, input.score, elapsed, claimed[0]?.bonus === true, previousBest)) return { ok: false as const, reason: 'invalid' as const }

  await sql.query('INSERT INTO gg_game_scores (name, score, ip_hash, sub_id, game) VALUES ($1, $2, $3, $4, $5)', [
    name,
    input.score,
    input.ipHash,
    input.sub.id,
    input.game,
  ])
  const rank = await sql.query(
    `SELECT count(*)::int + 1 AS rank FROM (
       SELECT coalesce(sub_id::text, lower(name)) AS k, max(score) AS best FROM gg_game_scores
       WHERE game = $3${periodFilter(input.game)}
       GROUP BY coalesce(sub_id::text, lower(name))
     ) b WHERE b.best > $1 AND b.k <> $2`,
    [input.score, String(input.sub.id), input.game],
  )
  return { ok: true as const, rank: rank[0]?.rank as number, name }
}

export async function getAdminScores() {
  const rows = await sql.query('SELECT id, name, score, game, created_at FROM gg_game_scores ORDER BY game, score DESC, created_at ASC LIMIT 100')
  const total = await sql.query('SELECT count(*)::int AS n FROM gg_game_scores')
  return {
    total: (total[0]?.n ?? 0) as number,
    scores: rows.map((r) => ({
      id: r.id as number,
      name: r.name as string,
      score: r.score as number,
      game: r.game as GameId,
      createdAt: new Date(r.created_at as string).toISOString(),
    })),
  }
}

export async function deleteScore(id: number) {
  await sql.query('DELETE FROM gg_game_scores WHERE id = $1', [id])
}

export async function resetScores() {
  await sql.query('DELETE FROM gg_game_scores')
}
