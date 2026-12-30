// Spoor A — GTADB tileset voor de Leonida-kaart (30-12-2026)
// Voorkeur van Luuk: de GTADB 'day' in-game-stijl tileset, omdat die het
// dichtst bij de echte in-game kaartlook zit. Terugval: YANIS V18
// (handgetekende stijl). Beide CC BY 4.0 — zie ATTRIBUTIE hieronder.
//
// EERLIJKE STATUS (30-12-2026): de tiles zijn nog NIET gehost en de
// resolutie/structuur van de day-set is nog NIET meetbaar geverifieerd
// in dit project. Er is geen tileset in het v0-project aanwezig en de
// v0-editor kan geen (duizenden) tile-bestanden uploaden. Daarom is
// TILE_BASE_URL hieronder bewust leeg: TILES_ACTIEF is dan false en de
// kaart valt terug op de bestaande leonida.webp (1024x1024). Zodra de
// tiles op GitHub Pages staan, hoeft alleen TILE_BASE_URL ingevuld te
// worden — de kaart schakelt dan automatisch over op tiles. Hotlinken
// naar GTADB is NIET toegestaan; de tiles moeten zelf gehost worden.

export const TILESET_VOORKEUR = 'day' as const
export const TILESET_TERUGVAL = 'yanis-v18' as const

// Vul dit in zodra de GitHub Pages-repo bestaat, bijvoorbeeld:
// 'https://<github-user>.github.io/<repo>'
// Laat leeg om de tiles uit te laten staan (terugval op leonida.webp).
export const TILE_BASE_URL = 'https://wreckers-creator.github.io/gertisgaaf-kaart-tiles'

export const TILES_ACTIEF = true

// Versiepad per implementatieplan, template-volgorde {z}/{y}/{x} zoals het
// plan voorschrijft. Tiles zijn 256x256 WebP (plan 03 rekende ook een
// 512-variant; bronnen-documentatie zegt 256, zoom 0-5).
export function tileUrl(z: number, y: number, x: number, set: string = TILESET_VOORKEUR) {
  return `${TILE_BASE_URL}/${z}/${y}/${x}.webp`
}

export const TILE_URL_TEMPLATE = `${TILE_BASE_URL}/{z}/{y}/{x}.webp`
export const TILE_URL_TEMPLATE_TERUGVAL = `${TILE_BASE_URL}/{z}/{y}/{x}.webp`

export const TILE_SIZE = 256
export const TILE_MIN_ZOOM = 0
export const TILE_MAX_NATIVE_ZOOM = 6
// Boven maxNativeZoom zoomt Leaflet alleen digitaal door (overzoom).
export const TILE_MAX_ZOOM = 6
// Pins staan op een 0-1000 raster (plan). Bestaande locaties staan op het
// oude 0-1024 raster; omrekening: nieuw = oud / 1024 * 1000.
export const KAART_RASTER = 1000
const OUD_RASTER = 1024

export function van1024Naar1000(waarde: number) {
  return (waarde / OUD_RASTER) * KAART_RASTER
}

// Leaflet-y-as: bestaande code gebruikt lat = KAART_SIZE - y.
// Behoud die conventie; alleen het raster verandert van 1024 naar 1000.
export function positieNaarLatLng(x1000: number, y1000: number): [number, number] {
  return [KAART_RASTER - y1000, x1000]
}

// Attributie — exact zichtbaar op /kaart zodra de tiles actief zijn, en
// ook als zichtbare creditregel onder de kaart.
export const ATTRIBUTIE =
  'GTA VI Map Tiles (CC BY 4.0) \u2014 GTADB.ORG and contributors \u2014 https://map.gtadb.org'
export const ATTRIBUTIE_WIJZIGING =
  'Tiles opnieuw gesneden naar WebP en geherprojecteerd op ons 0\u20131000-raster.'
export const DISCLAIMER =
  'Unofficial fan site, not affiliated with Rockstar Games.'

// Zekerheid per positie (plan):
// B = pinbaar, ALTIJD tonen als 'Positie: ongeveer (schatting)', nooit als zeker.
// C = gebiedsmarker (geen exacte pin).
// D = geen pin, alleen in de catalogus. D-items worden NOOIT gepind.
// A = 0 (geen enkele positie is als zeker beoordeeld).
export type Zekerheid = 'B' | 'C' | 'D'

export const POSITIE_TELLING = {
  // Batch 2 (30-12-2026): alle 814 echte items beoordeeld.
  totaal: 814,
  B: 310,
  C: 306,
  D: 198,
  // Batch 1 ter referentie: B 71, C 36, D 9.
  batch1: { B: 71, C: 36, D: 9 },
} as const

export const ZEKERHEID_LABEL: Record<Zekerheid, string> = {
  B: 'Positie: ongeveer (schatting)',
  C: 'Gebiedsmarker: ongeveer dit gebied',
  D: 'Alleen in catalogus — geen positie op de kaart',
}

// Voegt de tilelaag toe aan een bestaande Leaflet-kaart (CRS.Simple).
// Wordt alleen aangeroepen als TILES_ACTIEF true is; anders gebeurt er
// niets en blijft de bestaande leonida.webp-laag de kaart tonen.
// L = de Leaflet-namespace (import * as L from 'leaflet').
export function voegTilesToe(L: any, map: any) {
  if (!TILES_ACTIEF) return null
;(map.getPane('gtadb-tiles') || map.createPane('gtadb-tiles')).style.zIndex = '450'
  const laag = L.tileLayer(TILE_URL_TEMPLATE, {
    tileSize: TILE_SIZE,
    pane: 'gtadb-tiles',
    minZoom: TILE_MIN_ZOOM,
    minNativeZoom: 0,
    maxNativeZoom: TILE_MAX_NATIVE_ZOOM,
    maxZoom: TILE_MAX_ZOOM,
    bounds: L.latLngBounds([0, 0], [1024, 1024]),
    attribution: `${ATTRIBUTIE}. ${ATTRIBUTIE_WIJZIGING} ${DISCLAIMER}`,
    // Ontbrekende tiles blijven doorzichtig (oceaan).
    errorTileUrl:
      'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  })
  // GTADB-projectie (geverifieerd tegen de broncode van GTADB zelf):
  // kolom = Leaflet-x; rij = Leaflet-y + 4 * 2^z (Leaflet telt y negatief
  // vanaf lat=1024 in CRS.Simple; GTADB telt rijen vanaf de bovenkant
  // van het 1024-raster). Controle: Vice City-pin -> tegel z6 (122,131)
  // toont aantoonbaar downtown Vice City op straatniveau.
  laag.getTileUrl = (c: any) => tileUrl(c.z, c.y + 4 * 2 ** c.z, c.x)
 laag.addTo(map)
  return laag
}
