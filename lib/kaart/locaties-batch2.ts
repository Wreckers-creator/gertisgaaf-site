// Batch 2 (30-12-2026): 509 items uit de dataset (B = pin, C = gebiedsmarker).
// Coordinaten op het 0-1000 raster van de dataset; omgerekend naar het 0-1024 raster van de kaart.
// Elke rij: [naam, x, y, zekerheid, categoriecode, statuscode, bron, omschrijving]
// Categorie: LM Landmarks en natuur, RF Rare finds en loot, GE Geheimen en easter eggs, MY Mysteries,
// DI Dieren en legendarisch, VO Voertuigen en garages, WI Winkels en diensten, CO Collectibles en cards,
// ET Eten, drinken en uitgaan, VE Verhaalplekken en safehouses, AC Activiteiten en minigames, MI Missies en questlines
// Status: IG In game gerapporteerd, IO In game gerapporteerd onopgelost, OB Officieel bevestigd,
// OK Officieel bevestigd (kaartlabel via gids), TR Trailer/beeld, MB Bevestigd (meerdere bronnen),
// GT Gerucht/theorie, GO Gerucht/onopgelost, GR Gerucht, LK Leak, LG Leak/gerucht
import type { CategorieId, Invoer, StatusId } from './locaties'

const RASTER_DATASET = 1000
const RASTER_KAART = 1024

const CATEGORIE_NAAR_IDS: Record<string, CategorieId[]> = {
  LM: ['landmarks'],
  RF: ['geheimen'],
  GE: ['geheimen'],
  MY: ['geheimen'],
  DI: ['landmarks'],
  VO: ['voertuigen'],
  WI: ['winkels'],
  CO: ['geheimen'],
  ET: ['uitgaan'],
  VE: ['verhaal'],
  AC: ['activiteiten'],
  MI: ['verhaal'],
}

const STATUS_TEKST: Record<string, string> = {
  IG: 'Bevestigd',
  IO: 'Bevestigd',
  OB: 'Officieel bevestigd',
  OK: 'Officieel bevestigd (kaartlabel via gids)',
  TR: 'Bevestigd op beeld',
  MB: 'Bevestigd (meerdere bronnen)',
  GT: 'Gerucht/theorie',
  GO: 'Gerucht/onopgelost',
  GR: 'Gerucht',
  LK: 'Leak',
  LG: 'Leak/gerucht',
}

function batch2Status(code: string): { status: StatusId[]; statusTekst: string } {
  const statusTekst = STATUS_TEKST[code] ?? 'Bevestigd'
  if (code === 'TR') return { status: ['beeld'], statusTekst }
  if (code === 'GT' || code === 'GO' || code === 'GR' || code === 'LK' || code === 'LG') return { status: ['gerucht'], statusTekst }
  return { status: ['bevestigd'], statusTekst }
}

const REGIO_SLEUTELS: [string, string][] = [
  ['port gellhorn', 'Port Gellhorn'],
  ['gellhorn', 'Port Gellhorn'],
  ['key lento', 'Key Lento'],
  ['ocean beach', 'Vice Beach'],
  ['vice beach', 'Vice Beach'],
  ['washington beach', 'Vice Beach'],
  ['starfish island', 'Starfish Island'],
  ['vespucci island', 'Vespucci Island'],
  ['catalan key', 'Vice Beach'],
  ['gloriana key', 'Vice Beach'],
  ['little cuba', 'Vice City'],
  ['la perle', 'Vice City'],
  ['balsero', 'Vice City'],
  ['salton', 'Vice City'],
  ['rockridge', 'Vice City'],
  ['stockyard', 'Vice City'],
  ['crosstown', 'Vice City'],
  ['tequesta', 'Vice City'],
  ['bayside', 'Vice City'],
  ['downtown', 'Vice City'],
  ['vice city', 'Vice City'],
  ['hamlet', 'Hamlet'],
  ['ambrosia', 'Ambrosia'],
  ['capri', 'Capri'],
  ['mount kalaga', 'Mount Kalaga'],
  ['kalaga', 'Mount Kalaga'],
  ['lummox', 'Lummox'],
  ['lake tallaloko', 'Lake Tallaloko'],
  ['tallaloko', 'Lake Tallaloko'],
  ['lake leonida', 'Lake Leonida'],
  ['grassrivers', 'Grassrivers'],
  ['pelican valley', 'Pelican Valley'],
  ['watson bay', 'Watson Bay'],
  ['grayson', 'Grayson'],
  ['moreau', 'Moreau'],
  ['emerald springs', 'Emerald Springs'],
  ['belville', 'Belville'],
  ['leonard', 'Leonard County'],
  ['kelly', 'Kelly County'],
  ['millport', 'Millport'],
  ['bonanza', 'Bonanza'],
  ['manifest canyon', 'Manifest Canyon'],
  ['big pine', 'Big Pine'],
  ['bobcat key', 'Bobcat Key'],
  ['frogswater', 'Frogswater'],
  ['mariana', 'Mariana'],
  ['waning sands', 'Waning Sands'],
  ['draper', 'Port Gellhorn'],
  ['belpoint', 'Belpoint Island'],
  ['featherstone', 'Featherstone Islands'],
  ['hyde', 'Hyde Island'],
  ['southwind', 'Leonida Keys'],
  ['maroon key', 'Leonida Keys'],
  ['shoeless keys', 'Leonida Keys'],
  ['permit keys', 'Leonida Keys'],
  ['keys', 'Leonida Keys'],
]

function batch2Regio(naam: string, omschrijving: string): string {
  const tekst = `${naam} ${omschrijving}`.toLowerCase()
  for (const [sleutel, regio] of REGIO_SLEUTELS) {
    if (tekst.includes(sleutel)) return regio
  }
  return 'Leonida'
}

export type Batch2Rij = [string, number, number, 'B' | 'C', string, string, string, string]

export function batch2NaarInvoer(rij: Batch2Rij): Invoer {
  const [naam, x, y, zekerheid, catCode, statusCode, bron, omschrijving] = rij
  const { status, statusTekst } = batch2Status(statusCode)
  return {
    naam,
    categorieen: CATEGORIE_NAAR_IDS[catCode] ?? ['landmarks'],
    regio: batch2Regio(naam, omschrijving),
    beschrijving: omschrijving,
    status,
    statusTekst,
    bron,
    zekerheid,
    x: Math.round((x / RASTER_DATASET) * RASTER_KAART),
    y: Math.round((y / RASTER_DATASET) * RASTER_KAART),
  }
}

const BATCH2: Batch2Rij[] = [
  ["Sahara Arena", 485, 534, "C", "LM", "TR", "[T] Trailer 1; [G]", "Arena aan de lagune in Downtown."],
  ["Admiral Causeway", 477, 555, "B", "LM", "TR", "[T] Extended Look", "Zuidelijke causeway tussen Downtown en Ocean Beach."],
  ["Rialto Causeway", 519, 499, "B", "LM", "TR", "[T] Extended Look", "Tol-causeway via de Rialto Islands naar Vice Beach."],
  ["Rivo Bridge", 488, 534, "B", "LM", "TR", "[T] Extended Look", "Brug waar de causeway het vasteland bij Bayside raakt."],
  ["Vice City-lagune", 522, 496, "B", "LM", "TR", "[T] Extended Look", "Water tussen vasteland en Vice Beach, met haven en villa-eilanden."],
  ["Evergreen Mall", 493, 378, "B", "LM", "TR", "[T] Trailer 1-bord", "Winkelcentrum bij Waning Sands."],
  ["Mile Zero Air Station", 283, 706, "C", "LM", "IG", "[G] kaartlabel in gidsen", "Luchtstation aan het einde van de Keys-keten."],
  ["South Point Airfield", 379, 648, "B", "LM", "IG", "[G] gidsen", "Klein vliegveld zuid van Hamlet; geheim lab volgens gidsen."],
  ["Sundown Private Airfield", 474, 364, "C", "LM", "IG", "[G] gidsen", "Privevliegveld in Leonard County; start van Pilot Pete-questline."],
  ["T.H. Power Station / Reactor 2", 442, 600, "B", "LM", "IG", "[G] gidsen", "Energiecentrale oost van Hamlet; eindpunt van het portaal-mysterie volgens gidsen."],
  ["Bluegrass Antenna Mast", 404, 578, "C", "LM", "IG", "[G] meerdere gidsen", "Zeer hoge radiomast; nest met eieren bovenop en base jump."],
  ["St. Lucia Lighthouse", 538, 365, "C", "LM", "IG", "[G] gidsen", "Vuurtoren op Little Hardin Island; spookschip-verhaal 's nachts."],
  ["Mount Kalaga-top / steencirkel", 418, 246, "C", "LM", "IG", "[G] gidsen", "Top met steencirkel; ook base jump en meditatieplek volgens gidsen."],
  ["Richard Barebone State Park", 493, 325, "C", "LM", "IG", "[G] gidsen", "Staatspark in Leonard County."],
  ["Lake Tallaloko", 447, 283, "C", "LM", "IG", "[G] gidsen", "Meer in Lummox County; hut en opgraving aan de oevers volgens gidsen."],
  ["Cottonmouth Lake", 393, 649, "B", "LM", "IG", "[G] gidsen", "Moerasmeer zuid van Hamlet; Skunk Ape-gebied."],
  ["Wetman Bay", 372, 640, "B", "LM", "IG", "[G] gidsen", "Baai noordwest van Key Lento met vissershutten en eilanden."],
  ["Kalaga Reservoir / Dawson Dam", 418, 246, "C", "LM", "IG", "[G] gidsen", "Stuwmeer en dam in het noorden."],
  ["MacAlister Gold Mine", 391, 267, "B", "LM", "IG", "[G] gidsen", "Mijn bij Bonanza aan de noordkust."],
  ["Vice City-bord", 411, 509, "B", "LM", "TR", "[T] Trailer 1", "Groot stadsbord bij het vliegveld, iconisch in de trailer."],
  ["Kalaga Lookout", 383, 294, "B", "LM", "IG", "gtaboom.com WAiNK Lummox", "Uitzichtpunt bovenop Mount Kalaga; WAiNK-landmark. Westkant/top Mount Kalaga National Park."],
  ["Grayson Cairns", 361, 283, "B", "LM", "IG", "gtaboom.com WAiNK", "Gestapelde stenen torentjes; WAiNK-landmark. Westkant Mount Kalaga."],
  ["Imperial Spanish Ruins", 354, 285, "B", "LM", "IG", "gtaboom.com WAiNK", "Gebroken stenen toren; WAiNK-curiosity. Zuidwest Mount Kalaga."],
  ["Lovers Lookout", 352, 282, "B", "LM", "IG", "gta6mapinfo.com", "Houten boog aan klifrand. Zuidwestrand Mount Kalaga."],
  ["Lawton Co. Paper Mill", 377, 251, "B", "LM", "IG", "gtavimaps.com", "Ruine papierfabriek met waterrad aan rivier; WAiNK. Zuid-Moreau."],
  ["Fossilized Prints", 405, 284, "B", "LM", "IG", "gtavimaps.com", "Gefossiliseerde afdrukken bij rivier; WAiNK-scan. Zuidoost van Moreau."],
  ["Jutting Cliff", 442, 297, "B", "LM", "IG", "gta6wiki.eu", "Uitstekende klif; meditatiespot. Noord van Kalaga Reservoir."],
  ["Pelican Valley Observation Tower", 369, 616, "B", "LM", "IG", "gamespot.com WAiNK", "Uitkijktoren over mangroven; WAiNK. Oost-Grassrivers."],
  ["Belpoint Lighthouse", 248, 523, "B", "LM", "IG", "gamespot.com WAiNK", "Metalen vuurtoren; boot nodig. Zuidpunt Belpoint Island."],
  ["Hoffman Observatory", 236, 422, "B", "LM", "IG", "gamespot.com WAiNK", "Verlaten sterrenwacht. Heuvel westelijk North Kelly County."],
  ["Old Goliath", 390, 358, "B", "LM", "IG", "gta6.tours", "Reuzenbanyanboom; WAiNK-landmark. Noordwest-Ambrosia."],
  ["Smooth Sand (sandbar)", 267, 476, "B", "LM", "IG", "gta6wiki.eu", "Zandbank in zee; meditatiespot. Voor westkust Capri."],
  ["Red Rocks (Manifest Canyon)", 343, 310, "C", "LM", "IG", "gta6wiki.eu", "Rode canyonwanden; meditatiespot. Manifest Canyon."],
  ["Waterfall (Lake Tallaloko)", 439, 282, "C", "LM", "IG", "gta6wiki.eu", "Waterval; meditatiespot. Noordwest Lake Tallaloko."],
  ["Sky Ride (Emerald Springs)", 366, 437, "C", "LM", "IG", "gtavimaps.com", "Oude kabelbaan; WAiNK-scan. Emerald Springs."],
  ["Fleeca Field", 502, 480, "B", "LM", "OK", "vice-atlas.com", "Stadion in west-Rockridge met wit uitschuifbaar dak."],
  ["Stone Hills", 368, 309, "B", "LM", "IG", "glorydays.gg", "Westelijk bergmassief Mount Kalaga National Park."],
  ["Switchback Point", 419, 310, "B", "LM", "IG", "glorydays.gg", "Oostelijk massief park met offroad-resort en brandwachttoren."],
  ["One Stracathro Tower", 429, 598, "C", "LM", "IG", "glorydays.gg", "Hoogste gebouw van Leonida in Tequesta."],
  ["Dock Ring", 481, 547, "B", "LM", "IG", "glorydays.gg", "Reuzenrad aan pier bij V-Rock Cafe, Downtown."],
  ["Downtown Periscope", 485, 534, "C", "LM", "IG", "glorydays.gg", "Uitkijkconstructie waterfrontpark Downtown."],
  ["IAA's Friends of Freedom (monument/park)", 484, 544, "B", "LM", "IG", "glorydays.gg", "Gedenkpark Downtown; start presidentenbunker-spoor."],
  ["Vice City Arts Center", 485, 543, "B", "LM", "IG", "glorydays.gg", "Cultuurgebouw naast Sahara Arena, Catalan Boulevard."],
  ["Hummingbird Park", 521, 495, "C", "LM", "IG", "glorydays.gg", "Park in Ocean Beach met stadion en tenniscentrum."],
  ["Catalan Bay", 518, 504, "B", "LM", "OK", "vice-atlas.com", "Lagune/baai tussen vasteland en Vice Beach."],
  ["Three Toe Lake", 382, 511, "B", "LM", "OK", "vice-atlas.com", "Meer west van VCIA bij Vice City-bord."],
  ["Peregrine Bay", 465, 620, "B", "LM", "OK", "vice-atlas.com", "Baai zuid van Hamlet."],
  ["Breakwater Quarry", 361, 536, "B", "LM", "OK", "vice-atlas.com", "Steengroeve West Vice-Dale, noord van Big Pine."],
  ["Sahara Network Data Center", 368, 554, "B", "LM", "OK", "vice-atlas.com", "Datacenter westrand Vice-Dale, zuid van vliegveld."],
  ["Courtland Park (tennisstadion)", 501, 550, "C", "LM", "OK", "vice-atlas.com", "Achtkantig tennisstadion op Catalan Key; WAiNK."],
  ["Aqua Stadium", 603, 451, "B", "LM", "IG", "glorydays.gg", "Verlaten tribune zuidkant Gloriana Key."],
  ["Gullet Marsh", 384, 618, "B", "LM", "OK", "vice-atlas.com", "Moeras Grassrivers zuid van Watson Bay."],
  ["Tola Bay", 317, 554, "B", "LM", "OK", "vice-atlas.com", "Baai westkust tussen Big Pine en Henry J Edwards Airport."],
  ["Tortoise Lake", 302, 489, "B", "LM", "OK", "vice-atlas.com", "Meer landinwaarts van Capri."],
  ["Leonida Bay", 321, 647, "B", "LM", "OK", "vice-atlas.com", "Baai tussen zuidwestkust en Leonida Keys."],
  ["Pelican River", 370, 609, "C", "LM", "OK", "vice-atlas.com", "Rivier door Grassrivers langs Pelican Valley."],
  ["Bobcat Bight", 290, 536, "B", "LM", "OK", "vice-atlas.com", "Inham westkust noord van Bobcat Key."],
  ["Capri Sound", 260, 482, "B", "LM", "OK", "vice-atlas.com", "Water voor Capri."],
  ["Henry J Edwards Airport", 298, 556, "B", "LM", "OK", "vice-atlas.com", "Klein vliegveld bij Bobcat Key."],
  ["Paradise RV Park", 375, 593, "B", "LM", "IG", "glorydays.gg", "Naturisten-RV-park oostkant Watson Bay."],
  ["Sandbars", 225, 410, "C", "LM", "OK", "vice-atlas.com", "Zandbankeilanden voor westkust met hovercraftwrak."],
  ["Crude Islands", 241, 432, "C", "LM", "OK", "vice-atlas.com", "Kleine eilanden in Golf zuid van Sandbars."],
  ["Burial Creek", 323, 458, "B", "LM", "OK", "vice-atlas.com", "Kreek zuid van Gellhorn, Kelly County."],
  ["Father Scrumpy's Red Apple Orchard", 347, 313, "B", "LM", "OK", "vice-atlas.com", "Appelboomgaard bij Manifest Canyon; schuur WAiNK."],
  ["Howe Dairy (Big Udder)", 363, 443, "B", "LM", "OK", "vice-atlas.com", "Melkveebedrijf met koeienprint-silo; noordwest Emerald Springs."],
  ["Tucker's Citrus Farms", 370, 414, "B", "LM", "OK", "vice-atlas.com", "Citrusboomgaarden noord Emerald Springs."],
  ["Wild Hog Airfield", 271, 402, "B", "LM", "OK", "vice-atlas.com", "Kustvliegveld west van Port Gellhorn."],
  ["Wild Hog Point", 267, 402, "B", "LM", "OK", "vice-atlas.com", "Kaap west Port Gellhorn met radarbasis."],
  ["Borrachero Sound", 249, 413, "B", "LM", "OK", "vice-atlas.com", "Water tussen Wild Hog Point en Sandbars."],
  ["Draper Bay", 272, 367, "B", "LM", "OK", "vice-atlas.com", "Baai tussen Draper Island en Port Gellhorn."],
  ["Emerald River", 366, 437, "C", "LM", "OK", "vice-atlas.com", "Rivier langs Emerald Springs."],
  ["Chateau Cellerica", 452, 399, "B", "LM", "OK", "vice-atlas.com", "Landgoed noord van Belville."],
  ["Mount Hailes Country Club", 467, 334, "B", "LM", "OK", "vice-atlas.com", "18-holes golfclub noord-Leonard County."],
  ["Tallaloko Lakeside Resort", 439, 282, "C", "LM", "OK", "vice-atlas.com", "Resort aan Lake Tallaloko."],
  ["Millport Basin", 494, 293, "B", "LM", "OK", "vice-atlas.com", "Waterbekken voor Millport, oostkust Lummox."],
  ["Moreau River", 418, 246, "C", "LM", "OK", "vice-atlas.com", "Rivier noordwaarts langs Moreau."],
  ["Okchiloha Bay", 363, 238, "B", "LM", "OK", "vice-atlas.com", "Baai noordpunt bij Featherstone Islands."],
  ["Partridge Bay", 438, 229, "B", "LM", "OK", "vice-atlas.com", "Baai noordkust bij Hyde en Frampton Islands."],
  ["San Malo Bay", 316, 293, "B", "LM", "IG", "glorydays.gg", "Baai westkust Lummox voor Grayson."],
  ["Ambrosia Rodeo Association", 411, 357, "B", "LM", "OK", "vice-atlas.com", "Rodeoterrein noord van Ambrosia."],
  ["Gulf of Leonida / Atlantic Ocean / Leonida Straits", 378, 476, "C", "LM", "OK", "vice-atlas.com", "Kaartlabels zeeen rondom Leonida."],
  ["Nehrling River", 333, 511, "B", "LM", "OK", "vice-atlas.com", "Rivier west van Breakwater Quarry."],
  ["Hamlet Correctional Institution", 413, 586, "B", "LM", "OK", "vice-atlas.com", "Gevangenis in Hamlet."],
  ["Leonida State Prison", 344, 449, "B", "LM", "OK", "vice-atlas.com", "Staatsgevangenis Kelly County."],
  ["Badger R&D Tower", 443, 626, "C", "LM", "IG", "glorydays.gg", "Betonnen toren op Key Lento; WAiNK."],
]

export const BATCH2_INVOER: Invoer[] = BATCH2.map(batch2NaarInvoer)
