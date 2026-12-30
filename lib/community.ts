import { sql } from '@/lib/db'

export const FREE_POSITION = 12
export const FREE_TEXT = 'Vrij vak: stream gestart'

export type ChallengeKind = 'challenge' | 'opdracht'
export type ChallengeStatus = 'pending' | 'approved' | 'rejected' | 'done'

export type Challenge = {
  id: number
  viewerName: string
  text: string
  kind: ChallengeKind
  status: ChallengeStatus
  votes: number
  createdAt: string
  doneAt: string | null
  onCard: boolean
}

export type Cell = {
  position: number
  text: string
  byName: string | null
  challengeId: number | null
  done: boolean
}

export type Card = {
  id: number
  title: string
  rewardText: string | null
  rewardBy: string | null
  bingoAt: string | null
  cells: (Cell | null)[]
  lines: number[][]
}

export type CommunityState = {
  card: Card | null
  challenges: Challenge[]
  opdrachten: Challenge[]
  done: Challenge[]
  stats: { submitted: number; approved: number; done: number; viewers: number }
}

export const BINGO_LINES: number[][] = [
  ...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c)),
  ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
]

export function completedLines(cells: (Cell | null)[]) {
  return BINGO_LINES.filter((line) => line.every((p) => cells[p]?.done))
}

type Row = Record<string, unknown>

function toChallenge(r: Row): Challenge {
  return {
    id: r.id as number,
    viewerName: r.viewer_name as string,
    text: r.text as string,
    kind: r.kind as ChallengeKind,
    status: r.status as ChallengeStatus,
    votes: r.votes as number,
    createdAt: new Date(r.created_at as string).toISOString(),
    doneAt: r.done_at ? new Date(r.done_at as string).toISOString() : null,
    onCard: Boolean(r.on_card),
  }
}

export async function getActiveCard(): Promise<Card | null> {
  const cards = await sql.query('SELECT * FROM gg_cards WHERE active ORDER BY id DESC LIMIT 1')
  const card = cards[0]
  if (!card) return null
  const rows = await sql.query('SELECT * FROM gg_cells WHERE card_id = $1', [card.id])
  const cells: (Cell | null)[] = Array.from({ length: 25 }, () => null)
  for (const r of rows) {
    cells[r.position as number] = {
      position: r.position as number,
      text: r.text as string,
      byName: (r.by_name as string) ?? null,
      challengeId: (r.challenge_id as number) ?? null,
      done: r.done as boolean,
    }
  }
  return {
    id: card.id as number,
    title: card.title as string,
    rewardText: (card.reward_text as string) ?? null,
    rewardBy: (card.reward_by as string) ?? null,
    bingoAt: card.bingo_at ? new Date(card.bingo_at as string).toISOString() : null,
    cells,
    lines: completedLines(cells),
  }
}

const CHALLENGE_SELECT = `
  SELECT c.*, EXISTS (
    SELECT 1 FROM gg_cells x JOIN gg_cards k ON k.id = x.card_id AND k.active WHERE x.challenge_id = c.id
  ) AS on_card
  FROM gg_challenges c`

export async function getPublicState(): Promise<CommunityState> {
  const [card, done, stats] = await Promise.all([
    getActiveCard(),
    sql.query(`${CHALLENGE_SELECT} WHERE c.status = 'done' ORDER BY c.done_at DESC NULLS LAST LIMIT 12`),
    sql.query(`SELECT
      count(*)::int AS submitted,
      count(*) FILTER (WHERE status IN ('approved','done'))::int AS approved,
      count(*) FILTER (WHERE status = 'done')::int AS done,
      count(DISTINCT lower(viewer_name))::int AS viewers
      FROM gg_challenges`),
  ])
  return {
    card: card && { ...card, rewardText: card.bingoAt ? card.rewardText : card.rewardText ? 'verborgen' : null },
    challenges: [],
    opdrachten: [],
    done: done.map(toChallenge),
    stats: stats[0] as CommunityState['stats'],
  }
}

export async function getAdminState() {
  const [card, all, rejected] = await Promise.all([
    getActiveCard(),
    sql.query(`${CHALLENGE_SELECT} WHERE c.status <> 'rejected' ORDER BY (c.status = 'pending') DESC, c.votes DESC, c.id DESC LIMIT 300`),
    sql.query(`${CHALLENGE_SELECT} WHERE c.status = 'rejected' ORDER BY c.id DESC LIMIT 30`),
  ])
  return { card, challenges: [...all, ...rejected].map(toChallenge) }
}

export async function submitChallenge(input: { name: string; text: string; kind: ChallengeKind; ipHash: string }) {
  const recent = await sql.query(
    `SELECT
      count(*) FILTER (WHERE created_at > now() - interval '10 minutes')::int AS short,
      count(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS day
     FROM gg_challenges WHERE ip_hash = $1`,
    [input.ipHash],
  )
  if (recent[0].short >= 3 || recent[0].day >= 15) return { ok: false as const, reason: 'rate' }
  const dup = await sql.query(
    `SELECT 1 FROM gg_challenges WHERE lower(text) = lower($1) AND status <> 'rejected' LIMIT 1`,
    [input.text],
  )
  if (dup.length) return { ok: false as const, reason: 'duplicate' }
  await sql.query('INSERT INTO gg_challenges (viewer_name, text, kind, ip_hash) VALUES ($1, $2, $3, $4)', [
    input.name,
    input.text,
    input.kind,
    input.ipHash,
  ])
  return { ok: true as const }
}

export async function voteChallenge(id: number, voterHash: string) {
  const target = await sql.query(`SELECT 1 FROM gg_challenges WHERE id = $1 AND status = 'approved'`, [id])
  if (!target.length) return { ok: false as const, reason: 'not_found' }
  const inserted = await sql.query(
    'INSERT INTO gg_votes (challenge_id, voter_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING 1',
    [id, voterHash],
  )
  if (!inserted.length) return { ok: false as const, reason: 'already' }
  await sql.query('UPDATE gg_challenges SET votes = votes + 1 WHERE id = $1', [id])
  return { ok: true as const }
}

async function requireCardId() {
  const card = await sql.query('SELECT id FROM gg_cards WHERE active ORDER BY id DESC LIMIT 1')
  if (!card[0]) throw new Error('Maak eerst een bingokaart')
  return card[0].id as number
}

async function syncBingo(cardId: number) {
  const card = await getActiveCard()
  if (!card || card.id !== cardId) return
  if (card.lines.length > 0 && !card.bingoAt) {
    await sql.query('UPDATE gg_cards SET bingo_at = now() WHERE id = $1', [cardId])
  } else if (card.lines.length === 0 && card.bingoAt) {
    await sql.query('UPDATE gg_cards SET bingo_at = NULL WHERE id = $1', [cardId])
  }
}

export type AdminAction =
  | { action: 'moderate'; id: number; status: 'approved' | 'rejected' }
  | { action: 'edit'; id: number; text: string }
  | { action: 'newCard'; title: string }
  | { action: 'place'; position: number; challengeId?: number; text?: string }
  | { action: 'clearCell'; position: number }
  | { action: 'toggle'; position: number }
  | { action: 'autofill' }
  | { action: 'setReward'; challengeId?: number; text?: string }
  | { action: 'approveAll' }
  | { action: 'approvePlace'; id: number }
  | { action: 'approveReward'; id: number }
  | { action: 'markDone'; id: number; done: boolean }
  | { action: 'create'; text: string; kind: ChallengeKind; approved: boolean }

async function firstEmptyPosition(cardId: number) {
  const taken = await sql.query('SELECT position FROM gg_cells WHERE card_id = $1', [cardId])
  const used = new Set(taken.map((r) => r.position as number))
  const free = Array.from({ length: 25 }, (_, i) => i).find((i) => !used.has(i))
  if (free === undefined) throw new Error('De kaart is vol. Maak eerst een vak leeg.')
  return free
}

export async function runAdminAction(a: AdminAction) {
  switch (a.action) {
    case 'approveAll': {
      await sql.query(`UPDATE gg_challenges SET status = 'approved' WHERE status = 'pending'`)
      return
    }
    case 'approvePlace': {
      const cardId = await requireCardId()
      const c = await sql.query(`SELECT kind, status FROM gg_challenges WHERE id = $1`, [a.id])
      if (!c[0] || c[0].kind !== 'challenge') throw new Error('Alleen challenges kunnen op de kaart')
      if (c[0].status === 'done') throw new Error('Deze challenge is al gehaald')
      const onCard = await sql.query('SELECT 1 FROM gg_cells WHERE card_id = $1 AND challenge_id = $2', [cardId, a.id])
      if (onCard.length) throw new Error('Staat al op de kaart')
      const position = await firstEmptyPosition(cardId)
      await sql.query(`UPDATE gg_challenges SET status = 'approved' WHERE id = $1`, [a.id])
      return runAdminAction({ action: 'place', position, challengeId: a.id })
    }
    case 'approveReward': {
      const c = await sql.query(`SELECT kind FROM gg_challenges WHERE id = $1 AND status <> 'done'`, [a.id])
      if (!c[0] || c[0].kind !== 'opdracht') throw new Error('Alleen bingo-opdrachten')
      await sql.query(`UPDATE gg_challenges SET status = 'approved' WHERE id = $1`, [a.id])
      return runAdminAction({ action: 'setReward', challengeId: a.id })
    }
    case 'markDone': {
      const cell = await sql.query(
        `SELECT x.position, x.done FROM gg_cells x JOIN gg_cards k ON k.id = x.card_id AND k.active WHERE x.challenge_id = $1`,
        [a.id],
      )
      if (cell[0]) {
        if (Boolean(cell[0].done) !== a.done) await runAdminAction({ action: 'toggle', position: cell[0].position as number })
        return
      }
      await sql.query(
        a.done
          ? `UPDATE gg_challenges SET status = 'done', done_at = now() WHERE id = $1 AND status IN ('approved','pending')`
          : `UPDATE gg_challenges SET status = 'approved', done_at = NULL WHERE id = $1 AND status = 'done'`,
        [a.id],
      )
      return
    }
    case 'create': {
      await sql.query('INSERT INTO gg_challenges (viewer_name, text, kind, status, ip_hash) VALUES ($1, $2, $3, $4, $5)', [
        'GertisGaaf',
        a.text,
        a.kind,
        a.approved ? 'approved' : 'pending',
        'studio',
      ])
      return
    }
    case 'moderate': {
      await sql.query(`UPDATE gg_challenges SET status = $2 WHERE id = $1 AND status <> 'done'`, [a.id, a.status])
      if (a.status === 'rejected') await sql.query('DELETE FROM gg_cells WHERE challenge_id = $1 AND NOT done', [a.id])
      return
    }
    case 'edit': {
      await sql.query('UPDATE gg_challenges SET text = $2 WHERE id = $1', [a.id, a.text])
      await sql.query('UPDATE gg_cells SET text = $2 WHERE challenge_id = $1', [a.id, a.text])
      return
    }
    case 'newCard': {
      await sql.query('UPDATE gg_cards SET active = false WHERE active')
      const created = await sql.query('INSERT INTO gg_cards (title) VALUES ($1) RETURNING id', [a.title])
      await sql.query(
        'INSERT INTO gg_cells (card_id, position, text, done, done_at) VALUES ($1, $2, $3, true, now())',
        [created[0].id, FREE_POSITION, FREE_TEXT],
      )
      return
    }
    case 'place': {
      const cardId = await requireCardId()
      let text = a.text ?? ''
      let byName: string | null = null
      let challengeId: number | null = null
      if (a.challengeId) {
        const c = await sql.query(`SELECT * FROM gg_challenges WHERE id = $1 AND status = 'approved' AND kind = 'challenge'`, [a.challengeId])
        if (!c[0]) throw new Error('Deze challenge is niet goedgekeurd')
        text = c[0].text as string
        byName = c[0].viewer_name as string
        challengeId = c[0].id as number
        await sql.query('DELETE FROM gg_cells WHERE card_id = $1 AND challenge_id = $2', [cardId, challengeId])
      }
      if (!text) throw new Error('Geen tekst')
      await sql.query(
        `INSERT INTO gg_cells (card_id, position, text, by_name, challenge_id, done) VALUES ($1, $2, $3, $4, $5, false)
         ON CONFLICT (card_id, position) DO UPDATE SET text = EXCLUDED.text, by_name = EXCLUDED.by_name,
           challenge_id = EXCLUDED.challenge_id, done = false, done_at = NULL`,
        [cardId, a.position, text, byName, challengeId],
      )
      await syncBingo(cardId)
      return
    }
    case 'clearCell': {
      const cardId = await requireCardId()
      const cell = await sql.query('SELECT challenge_id, done FROM gg_cells WHERE card_id = $1 AND position = $2', [cardId, a.position])
      if (cell[0]?.done && cell[0].challenge_id) {
        await sql.query(`UPDATE gg_challenges SET status = 'approved', done_at = NULL WHERE id = $1`, [cell[0].challenge_id])
      }
      await sql.query('DELETE FROM gg_cells WHERE card_id = $1 AND position = $2', [cardId, a.position])
      await syncBingo(cardId)
      return
    }
    case 'toggle': {
      const cardId = await requireCardId()
      const updated = await sql.query(
        `UPDATE gg_cells SET done = NOT done, done_at = CASE WHEN done THEN NULL ELSE now() END
         WHERE card_id = $1 AND position = $2 RETURNING done, challenge_id`,
        [cardId, a.position],
      )
      const cell = updated[0]
      if (cell?.challenge_id) {
        await sql.query(
          cell.done
            ? `UPDATE gg_challenges SET status = 'done', done_at = now() WHERE id = $1`
            : `UPDATE gg_challenges SET status = 'approved', done_at = NULL WHERE id = $1`,
          [cell.challenge_id],
        )
      }
      await syncBingo(cardId)
      return
    }
    case 'autofill': {
      const cardId = await requireCardId()
      const taken = await sql.query('SELECT position FROM gg_cells WHERE card_id = $1', [cardId])
      const used = new Set(taken.map((r) => r.position as number))
      const free = Array.from({ length: 25 }, (_, i) => i).filter((i) => !used.has(i))
      if (!free.length) return
      const picks = await sql.query(
        `SELECT * FROM gg_challenges c WHERE status = 'approved' AND kind = 'challenge'
         AND NOT EXISTS (SELECT 1 FROM gg_cells x WHERE x.card_id = $1 AND x.challenge_id = c.id)
         ORDER BY votes DESC, id ASC LIMIT $2`,
        [cardId, free.length],
      )
      for (const [i, c] of picks.entries()) {
        await sql.query(
          'INSERT INTO gg_cells (card_id, position, text, by_name, challenge_id) VALUES ($1, $2, $3, $4, $5)',
          [cardId, free[i], c.text, c.viewer_name, c.id],
        )
      }
      return
    }
    case 'setReward': {
      const cardId = await requireCardId()
      if (a.challengeId) {
        const c = await sql.query(`SELECT * FROM gg_challenges WHERE id = $1 AND status = 'approved' AND kind = 'opdracht'`, [a.challengeId])
        if (!c[0]) throw new Error('Deze opdracht is niet goedgekeurd')
        await sql.query('UPDATE gg_cards SET reward_text = $2, reward_by = $3 WHERE id = $1', [cardId, c[0].text, c[0].viewer_name])
      } else {
        await sql.query('UPDATE gg_cards SET reward_text = $2, reward_by = NULL WHERE id = $1', [cardId, a.text || null])
      }
      return
    }
  }
}
