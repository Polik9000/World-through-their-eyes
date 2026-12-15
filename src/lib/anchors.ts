// Local anchors for the figure-observer: for each collective perspective, the places (existing atlas features) where its people
// themselves lived or whose state ruled, and in which years. The figure's perspective is chosen from these, never from who merely
// wrote about the place. They are NOT borders: each anchor is a coarse, openly approximate home area with a stated basis, and
// `sphere` marks areas of rule or settlement that are only part of what the feature draws. Nothing here is drawn on the map.
export type AnchorKind = 'home' | 'sphere'
export interface Anchor {
  perspectiveId: string
  kind: AnchorKind
  /** Existing feature ids (data/features.json); a figure inside any of them, or within NEAR_KM of a point among them, is "there". */
  featureIds: string[]
  /** Optional small circles for places that have no feature of their own (a named place, centre point, radius). */
  places?: { name: string; lon: number; lat: number; radiusKm: number }[]
  from: number
  to: number
  /** Scholarly basis of the approximation (reference work), in English; shown to the person as a source line. */
  basis: string
}
const AB = 'Talbert (ed.), Barrington Atlas of the Greek and Roman World (2000)'
export const ANCHORS: Anchor[] = [
  { perspectiveId: 'greek', kind: 'home', featureIds: ['greece'], from: -800, to: -30, basis: 'Hansen & Nielsen (eds.), An Inventory of Archaic and Classical Poleis (2004)' },
  { perspectiveId: 'greek', kind: 'sphere', featureIds: ['anatolia', 'italy'], from: -750, to: -30, basis: 'Greek colonies on the coasts of Asia Minor and southern Italy only; ' + AB },
  { perspectiveId: 'rome', kind: 'home', featureIds: ['rome'], from: -509, to: 476, basis: 'Rome and its immediate surroundings; ' + AB },
  { perspectiveId: 'rome', kind: 'home', featureIds: ['italy'], from: -270, to: 476, basis: 'The Italian peninsula after the conquest completed c. 270 BC; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['iberia'], from: -206, to: 476, basis: 'Roman provinces of Hispania; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['gaul'], from: -51, to: 476, basis: 'Roman Gaul after Caesar; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['greece'], from: -146, to: 476, basis: 'Roman Achaea and Macedonia; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['anatolia'], from: -133, to: 476, basis: 'Roman Asia and later Anatolian provinces; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['levant'], from: -64, to: 476, basis: 'Roman Syria and Judaea; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['egypt'], from: -30, to: 476, basis: 'Roman Egypt; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['maghreb', 'libya'], from: -146, to: 476, basis: 'Roman Africa and Cyrenaica, coastal provinces mainly; ' + AB },
  { perspectiveId: 'rome', kind: 'sphere', featureIds: ['britain'], from: 43, to: 410, basis: 'Roman Britain; ' + AB },
  { perspectiveId: 'han-china', kind: 'home', featureIds: ['han-core'], from: -202, to: 220, basis: 'Loewe, Cambridge History of China vol. 1 (1986); Tan Qixiang, Zhongguo lishi ditu ji (1982)' },
  { perspectiveId: 'han-china', kind: 'sphere', featureIds: ['tarim-basin'], from: -60, to: 107, basis: 'Protectorate of the Western Regions, Han shu 96; Hulsewé & Loewe, China in Central Asia (1979)' },
  { perspectiveId: 'abbasid', kind: 'home', featureIds: ['mesopotamia', 'baghdad'], from: 750, to: 1258, basis: 'Kennedy, The Prophet and the Age of the Caliphates (2004)' },
  { perspectiveId: 'abbasid', kind: 'sphere', featureIds: ['persia', 'levant', 'egypt', 'arabia', 'oxus-region'], from: 750, to: 945, basis: 'Provinces under direct caliphal rule before the Buyid takeover of 945; Kennedy (2004)' },
  { perspectiveId: 'latin-europe', kind: 'home', featureIds: ['italy', 'gaul', 'britain', 'germania', 'ireland'], from: 500, to: 1600, basis: 'Latin Christendom, Cambridge Medieval History; McCormick, Origins of the European Economy (2001)' },
  { perspectiveId: 'latin-europe', kind: 'sphere', featureIds: ['iberia'], from: 500, to: 1600, basis: 'Visigothic and later northern Christian kingdoms only; most of the peninsula was Islamic from 711 until the 13th-15th centuries' },
  { perspectiveId: 'norse', kind: 'home', featureIds: ['scandinavia'], from: 793, to: 1450, basis: 'Sawyer (ed.), The Oxford Illustrated History of the Vikings (1997)' },
  { perspectiveId: 'norse', kind: 'home', featureIds: ['iceland'], from: 874, to: 1450, basis: 'Landnámabók; Sawyer (1997)' },
  { perspectiveId: 'norse', kind: 'home', featureIds: ['greenland'], from: 985, to: 1450, basis: 'Grænlendinga saga; Sawyer (1997)' },
  { perspectiveId: 'egypt-old-kingdom', kind: 'home', featureIds: ['egypt', 'elephantine'], from: -2686, to: -2181, basis: 'Shaw (ed.), The Oxford History of Ancient Egypt (2000)' },
  { perspectiveId: 'egypt-new-kingdom', kind: 'home', featureIds: ['egypt', 'thebes-egypt'], from: -1550, to: -1070, basis: 'Shaw (ed.), The Oxford History of Ancient Egypt (2000)' },
  { perspectiveId: 'egypt-new-kingdom', kind: 'sphere', featureIds: ['nubia-sudan', 'levant'], from: -1500, to: -1200, basis: 'Egyptian rule in Nubia and Canaan (approximate); Shaw (2000)' },
  { perspectiveId: 'assyria', kind: 'home', featureIds: ['assur', 'mesopotamia'], from: -1114, to: -609, basis: 'Grayson, Assyrian Rulers of the Early First Millennium BC (1991-96)' },
  { perspectiveId: 'assyria', kind: 'sphere', featureIds: ['levant'], from: -740, to: -609, basis: 'Assyrian provinces in the west after Tiglath-pileser III; Grayson (1991-96)' },
  { perspectiveId: 'mexica', kind: 'home', featureIds: ['tenochtitlan', 'tlatelolco'], from: 1325, to: 1521, basis: 'Smith, The Aztecs (3rd ed., 2012)' },
  { perspectiveId: 'inca', kind: 'home', featureIds: ['cusco'], from: 1438, to: 1572, basis: 'D\'Altroy, The Incas (2nd ed., 2014)' },
  { perspectiveId: 'inca', kind: 'sphere', featureIds: ['quito', 'tumbes', 'cajamarca'], from: 1470, to: 1532, basis: 'D\'Altroy, The Incas (2014)' },
  { perspectiveId: 'song-maritime-china', kind: 'home', featureIds: ['hangzhou', 'yangzhou', 'quanzhou', 'chengdu'], from: 960, to: 1279, basis: 'Twitchett & Smith (eds.), Cambridge History of China vol. 5 part 1 (2009)' },
  { perspectiveId: 'song-maritime-china', kind: 'home', featureIds: [], places: [{ name: 'Kaifeng', lon: 114.35, lat: 34.8, radiusKm: 200 }], from: 960, to: 1127, basis: 'Northern Song capital, Cambridge History of China vol. 5 part 1 (2009)' },
  { perspectiveId: 'society-islands-navigators', kind: 'home', featureIds: ['matavai-bay-tahiti', 'raiatea', 'huahine', 'maupiti', 'tupai'], from: 1769, to: 1770, basis: 'Salmond, Aphrodite\'s Island (2009)' },
]
export const anchorsFor = (perspectiveId: string, year: number) => ANCHORS.filter((a) => a.perspectiveId === perspectiveId && year >= a.from && year <= a.to)
