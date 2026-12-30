import { getSettings } from '@/lib/push'
import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-dynamic'

const STREAM_DURATION_MS = 3 * 60 * 60 * 1000

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

const icsText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

export async function GET() {
  const { nextStream } = await getSettings()
  if (!nextStream) {
    return new Response('Er staat nog geen stream gepland.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  const start = new Date(nextStream.at)
  const end = new Date(start.getTime() + STREAM_DURATION_MS)
  const summary = nextStream.title ? `GertisGaaf live: ${nextStream.title}` : 'GertisGaaf live'

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GertisGaaf//Community//NL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:stream-${start.getTime()}@gertisgaaf`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(summary)}`,
    `DESCRIPTION:${icsText(`Kijk mee en doe mee op ${SITE_URL}`)}`,
    `URL:${SITE_URL}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText('GertisGaaf gaat over 15 minuten live')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')

  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="gertisgaaf-stream.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
