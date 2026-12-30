// Catalogusdata voor /kaart.
// Eerlijke eerste batch uit de dataset kaart-data.json (gta6-kaart-29dec).
// De dataset telt 822 items (814 publiek). Hiervan staan er 238 live in deze catalogus (44 basis incl. 4 D-items + 194 D-items zonder pin):
// alle 12 items uit "Gebieden & counties" en 32 van de 74 items uit
// "Plaatsen & wijken". De overige 770 items zijn nog niet overgenomen.
// Alle items hebben x: null en y: null en positieTeVerifieren: true:
// er worden dus geen pins op de kaart verzonnen. Foto's staan er niet
// bij, omdat er geen echte beelden voor deze items in het project zijn.

export type CatalogusItem = {
  id: string;
  naam: string;
  categorie: string;
  status: string;
  bron: string;
  omschrijving: string;
  x: null;
  y: null;
  positieTeVerifieren: true;
};

// Totaal aantal items in de dataset: 822, waarvan 814 publiek (822 = 814 publiek + 8 interne CORRECTIE-rijen).
import { CATALOGUS_D_ITEMS } from './catalogus-d'; export const DATASET_TOTAAL = 822; export const DATASET_PUBLIEK = 814;

// Categorieen met aantallen uit de volledige dataset (dataset-rapport). Dit zijn
// datasettotalen, geen live aantallen: alleen de categorieen hieronder
// met live items staan echt in CATALOGUS_ITEMS.
export const DATASET_CATEGORIEEN: { naam: string; aantal: number }[] = [
  { naam: "Landmarks & natuur", aantal: 121 },
  { naam: "Rare finds & loot", aantal: 94 },
  { naam: "Winkels & diensten", aantal: 78 },
  { naam: "Voertuigen & garages", aantal: 77 },
  { naam: "Geheimen & easter eggs", aantal: 75 },
  { naam: "Plaatsen & wijken", aantal: 74 },
  { naam: "Mysteries", aantal: 57 },
  { naam: "Dieren & legendarisch", aantal: 55 },
  { naam: "Collectibles & cards", aantal: 52 },
  { naam: "Activiteiten & minigames", aantal: 44 },
  { naam: "Missies & questlines", aantal: 33 },
  { naam: "Eten/drinken & uitgaan", aantal: 16 },
  { naam: "Geruchten/leaks & fan-concepts", aantal: 15 },
  { naam: "Gebieden & counties", aantal: 12 },
  { naam: "Verhaalplekken & safehouses", aantal: 8 },
];

const CATALOGUS_BASIS: CatalogusItem[] = [
  { id: "leonida", naam: "Leonida", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] officiële site", omschrijving: "De staat waar alles gebeurt; Florida als inspiratie.", x: null, y: null, positieTeVerifieren: true },
  { id: "vice-city", naam: "Vice City", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Grote stad aan de zuidoostkust: stranden, torens, haven, nachtleven.", x: null, y: null, positieTeVerifieren: true },
  { id: "leonida-keys", naam: "Leonida Keys", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Eilandketen met bruggen, boten en smokkelwater.", x: null, y: null, positieTeVerifieren: true },
  { id: "grassrivers", naam: "Grassrivers", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Moeras met mangroven, alligators en airboats.", x: null, y: null, positieTeVerifieren: true },
  { id: "port-gellhorn", naam: "Port Gellhorn", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Vergane kustplaats met goedkope motels en lege stripmalls.", x: null, y: null, positieTeVerifieren: true },
  { id: "ambrosia", naam: "Ambrosia", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Industriestad rond een suikerraffinaderij; county-grens Kelly/Leonard betwist in gidsen.", x: null, y: null, positieTeVerifieren: true },
  { id: "mount-kalaga-national-park", naam: "Mount Kalaga National Park", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Wild noorden aan de staatsgrens: bos, bergen, jagen en vissen.", x: null, y: null, positieTeVerifieren: true },
  { id: "vice-dale-county", naam: "Vice-Dale County", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] officiële kaartposter via [G]", omschrijving: "Zuidoosten met Vice City, Vice Beach, vliegveld en Hamlet.", x: null, y: null, positieTeVerifieren: true },
  { id: "mariana-county", naam: "Mariana County", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] kaartposter via [G]", omschrijving: "Zuiden/zuidwesten: Grassrivers, Watson Bay en de Keys.", x: null, y: null, positieTeVerifieren: true },
  { id: "kelly-county", naam: "Kelly County", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] kaartposter via [G]", omschrijving: "Westen aan de Golfkust: Port Gellhorn en omgeving.", x: null, y: null, positieTeVerifieren: true },
  { id: "leonard-county", naam: "Leonard County", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] kaartposter via [G]", omschrijving: "Noordoosten rond Lake Leonida, Belville en Waning Sands.", x: null, y: null, positieTeVerifieren: true },
  { id: "lummox-county", naam: "Lummox County", categorie: "Gebieden & counties", status: "Officieel bevestigd", bron: "[R] kaartposter via [G]", omschrijving: "Bebost noorden met Mount Kalaga, Grayson en Bonanza.", x: null, y: null, positieTeVerifieren: true },
  { id: "ocean-beach", naam: "Ocean Beach", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Pastelkleurige art-decohotels aan wit zand; het ansichtkaartbeeld.", x: null, y: null, positieTeVerifieren: true },
  { id: "washington-beach", naam: "Washington Beach", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Ultimate Edition", omschrijving: "Strandwijk waar de Squalo-speedboot aangemeerd ligt.", x: null, y: null, positieTeVerifieren: true },
  { id: "vice-beach", naam: "Vice Beach", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] screenshots, politievoertuigen", omschrijving: "Barrière-eiland tegenover Downtown, met Ocean/Washington Beach.", x: null, y: null, positieTeVerifieren: true },
  { id: "little-cuba", naam: "Little Cuba", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Only in Leonida", omschrijving: "Levendige wijk, bekend om Cubaanse bakkerijen.", x: null, y: null, positieTeVerifieren: true },
  { id: "downtown-vice-city", naam: "Downtown Vice City", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] snelwegborden", omschrijving: "Wolkenkrabberkern aan de lagune.", x: null, y: null, positieTeVerifieren: true },
  { id: "southside-vice-city", naam: "Southside Vice City", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Ultimate Edition", omschrijving: "Gebied van de PTT Youngin$-bende.", x: null, y: null, positieTeVerifieren: true },
  { id: "stockyard", naam: "Stockyard", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Ultimate Edition", omschrijving: "Wijk met streetwear en tattooshop.", x: null, y: null, positieTeVerifieren: true },
  { id: "peacock-bay", naam: "Peacock Bay", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] snelwegbord; [G] in game", omschrijving: "Zuidelijke wijk; gidsen plaatsen er o.a. het stadhuis en een missiestart.", x: null, y: null, positieTeVerifieren: true },
  { id: "bayside", naam: "Bayside", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] An Extended Look", omschrijving: "Hoogbouwwijk noord van Downtown; tijdelijk appartement van Jason en Lucia.", x: null, y: null, positieTeVerifieren: true },
  { id: "crosstown", naam: "Crosstown", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] borden/trailer", omschrijving: "Werkwijk bij het snelwegknooppunt; Jack of Hearts en Rideout Customs in de buurt volgens gidsen.", x: null, y: null, positieTeVerifieren: true },
  { id: "la-perle", naam: "La Perle", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] Trailer 2; [G]", omschrijving: "Wijk met muurschilderingen; veel gang-activiteit volgens gidsen.", x: null, y: null, positieTeVerifieren: true },
  { id: "tequesta", naam: "Tequesta", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] beelden; [G] kaartlabel", omschrijving: "Financiële hoogbouwwijk zuid van Downtown.", x: null, y: null, positieTeVerifieren: true },
  { id: "tequesta-retreat", naam: "Tequesta Retreat", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] gidsen", omschrijving: "Klein eiland met luxe woontorens, via brug verbonden met Tequesta.", x: null, y: null, positieTeVerifieren: true },
  { id: "balsero", naam: "Balsero", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] kaartlabel in gidsen", omschrijving: "Wijk in Vice City; o.a. schietbaan en poolbar volgens gidsen.", x: null, y: null, positieTeVerifieren: true },
  { id: "rockridge", naam: "Rockridge", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] kaartlabel in gidsen", omschrijving: "Wijk in Vice City, grenzend aan La Perle.", x: null, y: null, positieTeVerifieren: true },
  { id: "salton", naam: "Salton", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] kaartlabel in gidsen", omschrijving: "Zuidelijk deel van Vice City; straatrace- en opslagplekken volgens gidsen.", x: null, y: null, positieTeVerifieren: true },
  { id: "decor-district", naam: "Decor District", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] kaartlabel in gidsen", omschrijving: "Winkel-/designwijk in Vice City.", x: null, y: null, positieTeVerifieren: true },
  { id: "hamlet", naam: "Hamlet", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] Trailer 1-tekst; [G]", omschrijving: "Voorstadje aan de zuidpunt van het vasteland, bij de gevangenis.", x: null, y: null, positieTeVerifieren: true },
  { id: "key-lento", naam: "Key Lento", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] beelden; [G]", omschrijving: "Dichtstbevolkte eiland van de Keys; Jason en Brian's werf zitten hier.", x: null, y: null, positieTeVerifieren: true }, { id: "saras-unisex-salon", naam: "Sara's Unisex Salon", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Rockstar Ultimate Edition", omschrijving: "Kapsalon voor Jason en Lucia. Het kapsel van Jason of Lucia aanpassen.", x: null, y: null, positieTeVerifieren: true },
  { id: "ricardo-tires", naam: "Ricardo Tires", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] Rockstar screenshot", omschrijving: "Banden- en autoservice. Het bord is te zien in screenshots.", x: null, y: null, positieTeVerifieren: true },
  { id: "the-vercetti-estate", naam: "The Vercetti Estate", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Rockstar Ultimate Edition", omschrijving: "Genoemd als herkomst van de revolvers uit de Ultimate Edition. Niet bevestigd dat het om het huis van Tommy gaat.", x: null, y: null, positieTeVerifieren: true },
  { id: "the-rusty-anchor", naam: "The Rusty Anchor", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] Rockstar screenshot", omschrijving: "Bar met een liveband.", x: null, y: null, positieTeVerifieren: true },
  { id: "southwind", naam: "Southwind", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] officiële kaartlabel via gidsen", omschrijving: "Plaats aan het westelijke einde van de Keys-keten.", x: null, y: null, positieTeVerifieren: true },
  { id: "watson-bay", naam: "Watson Bay", categorie: "Plaatsen & wijken", status: "Officieel bevestigd", bron: "[R] Ultimate Edition", omschrijving: "Kustplaats aan de Grassrivers-rand met de Paradise Garage.", x: null, y: null, positieTeVerifieren: true },
  { id: "capri", naam: "Capri", categorie: "Plaatsen & wijken", status: "Trailer/beeld", bron: "[T] snelwegbord; [G]", omschrijving: "Welvarende kuststad aan de westkust; county-aanduiding verschilt per gids.", x: null, y: null, positieTeVerifieren: true },
  { id: "pelican-valley", naam: "Pelican Valley", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] gidsen", omschrijving: "Moerasgebied in de Grassrivers met kampen en verborgen plekken.", x: null, y: null, positieTeVerifieren: true },
  { id: "big-pine", naam: "Big Pine", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] kaartlabel in gidsen", omschrijving: "Bos-/moerasgebied bij de Grassrivers.", x: null, y: null, positieTeVerifieren: true },
  { id: "frogswater", naam: "Frogswater", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] gidsen", omschrijving: "Plaats in Kelly County; Thrillbilly Mud Club en minigolf in de buurt.", x: null, y: null, positieTeVerifieren: true },
  { id: "emerald-springs", naam: "Emerald Springs", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] gidsen", omschrijving: "Natuurgebied/plaats oost van Port Gellhorn met dierenpark en grotduiken.", x: null, y: null, positieTeVerifieren: true },
  { id: "buckskin-swamp", naam: "Buckskin Swamp", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] gidsen", omschrijving: "Moeras in Kelly County; minigolf en legendarische alligator volgens gidsen.", x: null, y: null, positieTeVerifieren: true },
  { id: "draper-island", naam: "Draper Island", categorie: "Plaatsen & wijken", status: "In game gerapporteerd", bron: "[G] kaartlabel in gidsen", omschrijving: "Eiland bij Port Gellhorn, via brug verbonden.", x: null, y: null, positieTeVerifieren: true },
  
];

export const CATALOGUS_ITEMS: CatalogusItem[] = [...CATALOGUS_BASIS, ...CATALOGUS_D_ITEMS]; // Aantallen per categorie, berekend uit de live items (nooit hardcoden).
export function catalogusAantallenPerCategorie(): { naam: string; aantal: number }[] {
  const telling = new Map<string, number>();
  for (const item of CATALOGUS_ITEMS) {
    telling.set(item.categorie, (telling.get(item.categorie) ?? 0) + 1);
  }
  return [...telling.entries()]
    .map(([naam, aantal]) => ({ naam, aantal }))
    .sort((a, b) => b.aantal - a.aantal);
}
