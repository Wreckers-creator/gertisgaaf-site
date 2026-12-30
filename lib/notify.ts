import { randomBytes, randomInt } from 'node:crypto'
import { sha256 } from './auth'
import { sql } from './db'
import { getLiveStatus, LIVE_URLS, type LiveStatus, type Platform } from './live'
import { automaticSendingAllowed, platformsToNotify, trustworthy, type RecentLive } from './notify-rules'
import { SITE_URL } from './site'

export type Channel = 'sms' | 'email'

const CODE_TTL_MINUTES = 10
const MAX_CODE_ATTEMPTS = 5
const CODE_COOLDOWN_SECONDS = 60
const MAX_CODES_PER_CONTACT_PER_DAY = 3
const MAX_CODES_PER_IP_PER_DAY = 5
// Hard ceiling on verification SMS per day so a spam attack can never drain the credit.
const MAX_SMS_CODES_PER_DAY = 150
// Twitch/YouTube can briefly drop and come back; don't treat that as a new stream.
const RENOTIFY_AFTER_MINUTES = 90
// How long after going live we keep (re)trying to reach subscribers who haven't been notified yet.
const DELIVERY_WINDOW_MINUTES = 20
const SEND_CONCURRENCY = 5

const PLATFORM_LABEL: Record<Platform, string> = {
  twitch: 'Twitch',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
}

export function notifyConfig() {
  return {
    sms: Boolean(process.env.CHEAPCONNECT_API_KEY),
    email: Boolean(process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL_FROM),
  }
}

export class NotifyError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}

export function normalizeContact(channel: Channel, raw: string): string {
  if (channel === 'email') {
    const email = raw.trim().toLowerCase()
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) {
      throw new NotifyError('Vul een geldig e-mailadres in.')
    }
    return email
  }
  let digits = raw.replace(/[\s().-]/g, '')
  if (digits.startsWith('+')) digits = digits.slice(1)
  else if (digits.startsWith('00')) digits = digits.slice(2)
  else if (/^06\d{8}$/.test(digits)) digits = `31${digits.slice(1)}`
  else if (/^04\d{8}$/.test(digits)) digits = `32${digits.slice(1)}`
  // Only Dutch and Belgian mobile numbers: blocks costly international SMS fraud.
  if (!/^(316\d{8}|324\d{8})$/.test(digits)) {
    throw new NotifyError('Vul een Nederlands (06) of Belgisch (04) mobiel nummer in.')
  }
  return digits
}

export function maskContact(channel: Channel, contact: string) {
  if (channel === 'email') {
    const [name, domain] = contact.split('@')
    return `${name.slice(0, 2)}***@${domain}`
  }
  return `+${contact.slice(0, 3)} *** ${contact.slice(-3)}`
}

const DEFAULT_SENDER = 'GertisGaaf'

// A misconfigured sender (e.g. the API key pasted twice) must never be shown to recipients.
function smsSender() {
  const raw = (process.env.CHEAPCONNECT_SENDER ?? '').trim().replace(/^\+/, '')
  const apiKey = process.env.CHEAPCONNECT_API_KEY ?? ''
  const isName = /^[A-Za-z0-9 ]{1,11}$/.test(raw) && /[A-Za-z]/.test(raw)
  const isNumber = /^\d{6,15}$/.test(raw)
  if (raw && raw !== apiKey && (isName || isNumber)) return raw
  return DEFAULT_SENDER
}

async function sendSms(to: string, message: string) {
  const apiKey = process.env.CHEAPCONNECT_API_KEY
  if (!apiKey) throw new Error('SMS is niet ingesteld')
  const sender = smsSender()
  const res = await fetch('https://account.cheapconnect.net/API/v1/sms/SendSMS', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ apikey: apiKey, from: sender, to, msg: message }),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  })
  const body = await res.text().catch(() => '')
  if (!res.ok) throw new Error(`CheapConnect ${res.status}: ${body.slice(0, 200)}`)
  // CheapConnect answers HTTP 200 even on failure, with {"error":"..."} in the body.
  let parsed: unknown = null
  try {
    parsed = JSON.parse(body)
  } catch {}
  if (parsed && typeof parsed === 'object' && 'error' in parsed && (parsed as { error: unknown }).error) {
    throw new Error(`CheapConnect: ${String((parsed as { error: unknown }).error).slice(0, 200)}`)
  }
}

const SMS_WATCH_LINKS = [
  ['YT', LIVE_URLS.youtube],
  ['Twitch', LIVE_URLS.twitch],
  ['TikTok', LIVE_URLS.tiktok],
] as const

function liveSmsText(message?: string) {
  const links = SMS_WATCH_LINKS.map(([label, url]) => `${label}: ${url}`).join('\n')
  return `GertisGaaf is LIVE!\n${message ? `${message}\n` : ''}${links}`
}

export const MANUAL_MESSAGE_MAX = 100

/** Trims a hand-written note to one short line without control characters. */
export function cleanManualMessage(raw: unknown): string {
  if (raw === undefined || raw === null) return ''
  if (typeof raw !== 'string') throw new NotifyError('Ongeldig berichtje.', 400)
  const text = raw.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (text.length > MANUAL_MESSAGE_MAX) {
    throw new NotifyError(`Je berichtje mag maximaal ${MANUAL_MESSAGE_MAX} tekens zijn.`, 400)
  }
  return text
}

async function sendEmail(to: string, subject: string, text: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.NOTIFY_EMAIL_FROM
  if (!apiKey || !from) throw new Error('E-mail is niet ingesteld')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, text, html }),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Resend ${res.status}: ${body.slice(0, 200)}`)
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function siteUrl() {
  return SITE_URL
}

function codeHash(subId: number, code: string) {
  return sha256(`gg-notify:${subId}:${code}`)
}

export async function startSubscription(channel: Channel, rawContact: string, ipHash: string) {
  if (!notifyConfig()[channel]) {
    throw new NotifyError('Meldingen staan nog niet aan.', 503)
  }
  const contact = normalizeContact(channel, rawContact)

  const [limits] = (await sql`
    SELECT
      count(*) FILTER (WHERE contact = ${contact} AND created_at > now() - interval '1 day')::int AS contact_day,
      count(*) FILTER (WHERE contact = ${contact} AND created_at > now() - make_interval(secs => ${CODE_COOLDOWN_SECONDS}))::int AS contact_recent,
      count(*) FILTER (WHERE ip_hash = ${ipHash} AND created_at > now() - interval '1 day')::int AS ip_day,
      count(*) FILTER (WHERE channel = 'sms' AND created_at > now() - interval '1 day')::int AS sms_day
    FROM gg_notify_code_log
    WHERE created_at > now() - interval '1 day'
  `) as { contact_day: number; contact_recent: number; ip_day: number; sms_day: number }[]

  if (limits.contact_recent > 0) throw new NotifyError('Wacht even een minuutje voor je een nieuwe code vraagt.', 429)
  if (limits.contact_day >= MAX_CODES_PER_CONTACT_PER_DAY || limits.ip_day >= MAX_CODES_PER_IP_PER_DAY) {
    throw new NotifyError('Te veel codes aangevraagd. Probeer het morgen opnieuw.', 429)
  }
  if (channel === 'sms' && limits.sms_day >= MAX_SMS_CODES_PER_DAY) {
    throw new NotifyError('Aanmelden is vandaag even vol. Probeer het morgen of kies e-mail.', 429)
  }

  const existing = (await sql`
    SELECT id, verified FROM gg_notify_subs WHERE channel = ${channel} AND contact = ${contact}
  `) as { id: number; verified: boolean }[]
  // Already-verified contacts still get a code, so they can unlock the bell bonus on a new device.

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  const [sub] = existing[0]
    ? existing
    : ((await sql`
        INSERT INTO gg_notify_subs (channel, contact, unsubscribe_token)
        VALUES (${channel}, ${contact}, ${randomBytes(9).toString('base64url')})
        ON CONFLICT (channel, contact) DO UPDATE SET channel = EXCLUDED.channel
        RETURNING id, verified
      `) as { id: number; verified: boolean }[])

  await sql`
    UPDATE gg_notify_subs
    SET code_hash = ${codeHash(sub.id, code)},
        code_expires_at = now() + make_interval(mins => ${CODE_TTL_MINUTES}),
        code_attempts = 0
    WHERE id = ${sub.id}
  `
  await sql`INSERT INTO gg_notify_code_log (channel, contact, ip_hash) VALUES (${channel}, ${contact}, ${ipHash})`

  try {
    if (channel === 'sms') {
      await sendSms(contact, `Je GertisGaaf code is ${code}. Geldig ${CODE_TTL_MINUTES} minuten.`)
    } else {
      await sendEmail(
        contact,
        `Je code: ${code}`,
        `Je GertisGaaf code is ${code}. Hij is ${CODE_TTL_MINUTES} minuten geldig.`,
        `<p>Je GertisGaaf code is</p><p style="font-size:32px;font-weight:700;letter-spacing:6px">${code}</p><p>Hij is ${CODE_TTL_MINUTES} minuten geldig.</p>`,
      )
    }
  } catch (e) {
    console.error('[notify] code versturen mislukt:', e instanceof Error ? e.message : e)
    throw new NotifyError('Versturen lukte niet. Controleer je gegevens en probeer het opnieuw.', 502)
  }
  return { status: 'sent' as const, masked: maskContact(channel, contact) }
}

async function checkCode(channel: Channel, contact: string, code: string) {
  if (!/^\d{6}$/.test(code)) throw new NotifyError('De code bestaat uit 6 cijfers.')
  const [sub] = (await sql`
    UPDATE gg_notify_subs SET code_attempts = code_attempts + 1
    WHERE channel = ${channel} AND contact = ${contact}
      AND code_hash IS NOT NULL AND code_expires_at > now() AND code_attempts < ${MAX_CODE_ATTEMPTS}
    RETURNING id, code_hash
  `) as { id: number; code_hash: string }[]
  if (!sub) throw new NotifyError('Deze code is verlopen. Vraag een nieuwe aan.', 410)
  if (sub.code_hash !== codeHash(sub.id, code)) throw new NotifyError('Die code klopt niet.')
  return sub
}

export async function unsubscribeWithCode(channel: Channel, rawContact: string, code: string) {
  const contact = normalizeContact(channel, rawContact)
  const sub = await checkCode(channel, contact, code)
  await sql`DELETE FROM gg_notify_subs WHERE id = ${sub.id}`
}

export async function verifySubscription(channel: Channel, rawContact: string, code: string) {
  const contact = normalizeContact(channel, rawContact)
  const sub = await checkCode(channel, contact, code)

  await sql`
    UPDATE gg_notify_subs
    SET verified = true, verified_at = COALESCE(verified_at, now()), code_hash = NULL, code_expires_at = NULL
    WHERE id = ${sub.id}
  `
  return { masked: maskContact(channel, contact), subId: sub.id }
}

export async function unsubscribe(token: string) {
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(token)) return false
  const rows = await sql`DELETE FROM gg_notify_subs WHERE unsubscribe_token = ${token} RETURNING id`
  return rows.length > 0
}

export async function subscriberCounts() {
  const [row] = (await sql`
    SELECT
      count(*) FILTER (WHERE verified AND channel = 'sms')::int AS sms,
      count(*) FILTER (WHERE verified AND channel = 'email')::int AS email
    FROM gg_notify_subs
  `) as { sms: number; email: number }[]
  const [last] = (await sql`
    SELECT platforms, sms_sent, email_sent, failed, created_at FROM gg_notify_runs ORDER BY id DESC LIMIT 1
  `) as { platforms: string; sms_sent: number; email_sent: number; failed: number; created_at: string }[]
  return { ...row, lastRun: last ?? null, config: notifyConfig() }
}

/**
 * Records the current live state and returns the platforms that went live recently.
 * Stays non-empty for the whole delivery window, so a run that crashed or partly failed
 * is picked up again by the next cron tick instead of being lost.
 */
async function detectRecentlyLive(status: LiveStatus): Promise<RecentLive[]> {
  for (const p of status.platforms) {
    if (!trustworthy(p)) continue
    // First time we ever see a platform we only record it, so a deploy never triggers a blast.
    await sql`
      INSERT INTO gg_live_state (platform, live, changed_at) VALUES (${p.platform}, ${p.live}, now())
      ON CONFLICT (platform) DO UPDATE SET
        live = EXCLUDED.live,
        changed_at = now(),
        went_live_at = CASE WHEN EXCLUDED.live AND NOT gg_live_state.live THEN now() ELSE gg_live_state.went_live_at END
      WHERE gg_live_state.live IS DISTINCT FROM EXCLUDED.live
    `
  }
  const rows = (await sql`
    SELECT platform, went_live_at FROM gg_live_state
    WHERE live AND went_live_at > now() - make_interval(mins => ${DELIVERY_WINDOW_MINUTES})
    ORDER BY went_live_at
  `) as { platform: Platform; went_live_at: string }[]
  return rows.map((r) => ({ platform: r.platform, wentLiveAt: Date.parse(r.went_live_at) }))
}

async function runPool<T>(items: T[], worker: (item: T) => Promise<void>) {
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(SEND_CONCURRENCY, items.length) }, async () => {
      while (i < items.length) await worker(items[i++])
    }),
  )
}

const MANUAL_PERSON_COOLDOWN_SECONDS = 60
const MANUAL_BROADCAST_COOLDOWN_MINUTES = 10
// Hard ceiling on hand-sent messages per day so a misclick can never drain the SMS credit.
const MAX_MANUAL_PER_DAY = 300

type SendTarget = { id: number; channel: Channel; contact: string; unsubscribe_token: string }

async function sendManualMessage(s: SendTarget, message: string) {
  const base = siteUrl()
  if (s.channel === 'sms') {
    await sendSms(s.contact, liveSmsText(message))
    return
  }
  const stopUrl = `${base}/stop/${s.unsubscribe_token}`
  await sendEmail(
    s.contact,
    message ? `GertisGaaf is nu LIVE: ${message}` : 'GertisGaaf is nu LIVE',
    `De stream is begonnen.${message ? `\n\n${message}` : ''}\n\nKijk mee: ${base}\n\nGeen meldingen meer? ${stopUrl}`,
    `<h1 style="font-family:sans-serif">GertisGaaf is nu LIVE</h1>
${message ? `<p style="font-family:sans-serif;font-size:18px">${escapeHtml(message)}</p>\n` : ''}<p><a href="${escapeHtml(base)}" style="display:inline-block;background:#00aeff;color:#020617;padding:14px 22px;border-radius:10px;font-weight:700;font-family:sans-serif;text-decoration:none">Kijk mee</a></p>
<p style="font-family:sans-serif;font-size:12px;color:#64748b"><a href="${escapeHtml(stopUrl)}">Afmelden</a></p>`,
  )
}

async function manualLimits(subId: number | null) {
  const [row] = (await sql`
    SELECT
      coalesce(sum(sent + failed) FILTER (WHERE created_at > now() - interval '1 day'), 0)::int AS day_total,
      count(*) FILTER (WHERE broadcast AND created_at > now() - make_interval(mins => ${MANUAL_BROADCAST_COOLDOWN_MINUTES}))::int AS recent_broadcast,
      count(*) FILTER (WHERE sub_id = ${subId} AND created_at > now() - make_interval(secs => ${MANUAL_PERSON_COOLDOWN_SECONDS}))::int AS recent_person
    FROM gg_notify_manual_log
    WHERE created_at > now() - interval '1 day'
  `) as { day_total: number; recent_broadcast: number; recent_person: number }[]
  return row
}

export async function sendManualToOne(subId: number, message = '') {
  const [sub] = (await sql`
    SELECT id, channel, contact, unsubscribe_token FROM gg_notify_subs WHERE id = ${subId} AND verified
  `) as SendTarget[]
  if (!sub) throw new NotifyError('Deze persoon staat niet (meer) op de lijst.', 404)
  if (!notifyConfig()[sub.channel]) throw new NotifyError('Dit kanaal staat nog niet aan.', 503)

  const limits = await manualLimits(sub.id)
  if (limits.recent_person > 0) throw new NotifyError('Je hebt deze persoon net al een melding gestuurd. Wacht een minuutje.', 429)
  if (limits.day_total + 1 > MAX_MANUAL_PER_DAY) throw new NotifyError('Daglimiet voor handmatige meldingen bereikt.', 429)

  // Log before sending so a double click can't slip past the cooldown.
  const [log] = (await sql`
    INSERT INTO gg_notify_manual_log (sub_id, broadcast) VALUES (${sub.id}, false) RETURNING id
  `) as { id: number }[]
  try {
    await sendManualMessage(sub, message)
    await sql`UPDATE gg_notify_manual_log SET sent = 1 WHERE id = ${log.id}`
  } catch (e) {
    await sql`UPDATE gg_notify_manual_log SET failed = 1 WHERE id = ${log.id}`
    console.error('[notify] handmatige melding mislukt:', e instanceof Error ? e.message : e)
    throw new NotifyError('Versturen lukte niet. Probeer het later opnieuw.', 502)
  }
  return { sent: 1, failed: 0 }
}

export async function sendManualToAll(message = '') {
  const config = notifyConfig()
  const channels = [config.sms ? 'sms' : '', config.email ? 'email' : ''].filter(Boolean)
  if (channels.length === 0) throw new NotifyError('Meldingen staan nog niet aan.', 503)

  const subs = (await sql`
    SELECT id, channel, contact, unsubscribe_token FROM gg_notify_subs
    WHERE verified AND channel = ANY(${channels})
  `) as SendTarget[]
  if (subs.length === 0) throw new NotifyError('Er staat nog niemand op de lijst.')

  const limits = await manualLimits(null)
  if (limits.recent_broadcast > 0) {
    throw new NotifyError(`Je hebt net al iedereen een melding gestuurd. Wacht ${MANUAL_BROADCAST_COOLDOWN_MINUTES} minuten.`, 429)
  }
  if (limits.day_total + subs.length > MAX_MANUAL_PER_DAY) {
    throw new NotifyError('Daglimiet voor handmatige meldingen bereikt.', 429)
  }

  const [log] = (await sql`
    INSERT INTO gg_notify_manual_log (sub_id, broadcast) VALUES (NULL, true) RETURNING id
  `) as { id: number }[]

  let sent = 0
  let failed = 0
  await runPool(subs, async (s) => {
    try {
      await sendManualMessage(s, message)
      sent++
    } catch (e) {
      failed++
      console.error(`[notify] handmatige ${s.channel} melding mislukt:`, e instanceof Error ? e.message : e)
    }
  })
  await sql`UPDATE gg_notify_manual_log SET sent = ${sent}, failed = ${failed} WHERE id = ${log.id}`
  return { sent, failed }
}

export async function runLiveNotifier() {
  if (!automaticSendingAllowed()) return { sent: false as const, reason: 'alleen de echte site stuurt meldingen' }
  const status = await getLiveStatus()
  const recent = await detectRecentlyLive(status)
  const wentLive = platformsToNotify(status, recent, Date.now())
  if (wentLive.length === 0) return { sent: false as const, reason: 'geen bevestigde nieuwe stream' }

  const main = status.platforms.find((p) => p.platform === wentLive[0])!
  const label = wentLive.map((p) => PLATFORM_LABEL[p]).join(' + ')
  const config = notifyConfig()
  const channels = [config.sms ? 'sms' : '', config.email ? 'email' : ''].filter(Boolean)
  if (channels.length === 0) return { sent: false as const, reason: 'geen kanaal ingesteld' }

  // Claim first, then send: a subscriber is marked before any message goes out, so overlapping
  // runs can never text the same person twice. The cooldown also covers a stream that briefly
  // drops and comes back.
  const subs = (await sql`
    UPDATE gg_notify_subs SET
      last_notified_at = now(),
      last_notified_on = (now() AT TIME ZONE 'Europe/Amsterdam')::date
    WHERE verified
      AND channel = ANY(${channels})
      AND (last_notified_at IS NULL OR last_notified_at < now() - make_interval(mins => ${RENOTIFY_AFTER_MINUTES}))
    RETURNING id, channel, contact, unsubscribe_token
  `) as { id: number; channel: Channel; contact: string; unsubscribe_token: string }[]
  if (subs.length === 0) return { sent: false as const, reason: 'iedereen al gemeld' }

  let smsSent = 0
  let emailSent = 0
  let failed = 0
  const base = siteUrl()

  await runPool(subs, async (s) => {
    const stopUrl = `${base}/stop/${s.unsubscribe_token}`
    try {
      if (s.channel === 'sms') {
        await sendSms(s.contact, liveSmsText())
        smsSent++
      } else {
        const title = main.title ? `“${main.title}”` : 'De stream is begonnen.'
        await sendEmail(
          s.contact,
          `GertisGaaf is nu LIVE op ${label}`,
          `${title}\n\nKijk nu: ${main.url}\n\nGeen meldingen meer? ${stopUrl}`,
          `<h1 style="font-family:sans-serif">GertisGaaf is nu LIVE op ${escapeHtml(label)}</h1>
<p style="font-family:sans-serif">${escapeHtml(title)}</p>
<p><a href="${escapeHtml(main.url)}" style="display:inline-block;background:#00aeff;color:#020617;padding:14px 22px;border-radius:10px;font-weight:700;font-family:sans-serif;text-decoration:none">Kijk nu mee</a></p>
<p style="font-family:sans-serif;font-size:12px;color:#64748b"><a href="${escapeHtml(stopUrl)}">Afmelden</a></p>`,
        )
        emailSent++
      }
    } catch (e) {
      failed++
      console.error(`[notify] ${s.channel} melding mislukt:`, e instanceof Error ? e.message : e)
      // Release the claim so the next cron tick retries this person within the delivery window.
      await sql`UPDATE gg_notify_subs SET last_notified_at = NULL WHERE id = ${s.id}`.catch(() => {})
    }
  })

  await sql`
    INSERT INTO gg_notify_runs (platforms, sms_sent, email_sent, failed)
    VALUES (${wentLive.join(',')}, ${smsSent}, ${emailSent}, ${failed})
  `
  return { sent: true as const, platforms: wentLive, smsSent, emailSent, failed }
}
