import type { Metadata } from 'next'

// Canonieke productie-URL. Bewust vastgezet zodat sitemap, robots en
// metadata nooit naar een preview-domein verwijzen.
export const SITE_URL = 'https://gertisgaaf.nl'

export const SITE_NAME = 'GertisGaaf'
export const SITE_TAGLINE = 'Officiële site van de stream-community'
export const SITE_DESCRIPTION =
  'GertisGaaf is de community van Gert: doe live mee aan challenges, stem in polls, speel bingo en games, klim in de ranglijst en bekijk de GTA 6 kaart.'

export const SAME_AS = [
  'https://www.twitch.tv/gertisgaaftv',
  'https://www.youtube.com/@gertisgaaf',
  'https://www.tiktok.com/@gertisgaaf',
  'https://www.instagram.com/gertisgaaf.yt',
]

export const INDEXED_PAGES: {
  path: string
  priority: number
  changeFrequency: 'hourly' | 'daily' | 'weekly' | 'monthly'
}[] = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/kaart', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/meedoen', priority: 0.9, changeFrequency: 'daily' },
  { path: '/stemmen', priority: 0.8, changeFrequency: 'hourly' },
  { path: '/bingo', priority: 0.8, changeFrequency: 'hourly' },
  { path: '/spelen', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/spelen/stack-it', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/spelen/gaaf-crush', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/spelen/heist', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/ranglijst', priority: 0.8, changeFrequency: 'hourly' },
  { path: '/ranglijst/eregalerij', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/volgen', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/volgen/doneren', priority: 0.6, changeFrequency: 'monthly' },
]

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const fullTitle = `${title} – ${SITE_NAME}`
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: `${SITE_URL}${path}`,
      siteName: SITE_NAME,
      locale: 'nl_NL',
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description },
  }
}
