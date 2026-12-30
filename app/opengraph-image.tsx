import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const alt = 'GertisGaaf Community – Jullie bepalen de chaos'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

async function dataUrl(file: string, mime: string) {
  const buf = await readFile(join(process.cwd(), 'public', 'images', file))
  return `data:${mime};base64,${buf.toString('base64')}`
}

export default async function OpengraphImage() {
  const [hero, avatar, logo] = await Promise.all([
    dataUrl('vice-city-hero.jpg', 'image/jpeg'),
    dataUrl('gert-avatar.jpg', 'image/jpeg'),
    dataUrl('gertisgaaf-logo.png', 'image/png'),
  ])

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#070b18' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hero} alt="" width={1200} height={630} style={{ position: 'absolute', inset: 0, objectFit: 'cover', opacity: 0.55 }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            background: 'linear-gradient(90deg, rgba(7,11,24,0.95) 0%, rgba(7,11,24,0.6) 60%, rgba(7,11,24,0.2) 100%)',
          }}
        />
        <div style={{ position: 'relative', display: 'flex', width: '100%', alignItems: 'center', padding: '0 72px', gap: 56 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 28 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" width={520} height={180} style={{ objectFit: 'contain', objectPosition: 'left' }} />
            <div style={{ display: 'flex', fontSize: 64, fontWeight: 800, color: '#ffffff', lineHeight: 1.05, letterSpacing: -1 }}>
              Jullie bepalen de chaos
            </div>
            <div style={{ display: 'flex', fontSize: 30, color: '#a9b4d0', lineHeight: 1.35 }}>
              Challenges, live polls, stream-bingo en minigames.
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatar}
            alt=""
            width={340}
            height={340}
            style={{ borderRadius: 9999, border: '10px solid #00aaff', objectFit: 'cover' }}
          />
        </div>
      </div>
    ),
    size,
  )
}
