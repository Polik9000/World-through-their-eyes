/**
 * The real data exactly as the app loads them, places to stand in, and one question: what could a person there know about a region?
 * Used by the tests of the knowledge model (knowledge-history, knowledge-properties, knowledge-explain).
 */
// @ts-expect-error node builtin without types in the app tsconfig
import { readFileSync } from 'node:fs'
import { geoCentroid } from 'd3-geo'
import horizons from '../../data/settlement/modern-horizons.json'
import { figureAt } from '../../src/lib/figure'
import { withKnowledgeSources } from '../../src/lib/knowledge/model'
import type { AccessScenario, Evidence, LocalCtx, Observer } from '../../src/lib/local'
import { buildIndex, type ResolvedFeature } from '../../src/lib/resolve'
import type { RoleId } from '../../src/lib/roles'
import { inAnyRing, isLandOrIsle, type Area, type Land, type Pos, type Ring, type Settlement } from '../../src/lib/settlement'
import type { Atlas } from '../../src/lib/types'

const read = (name: string) => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'))
export const atlas: Atlas = read('atlas')
export const S: Settlement = withKnowledgeSources(read('settlement'))
export const land: Land = read('land')
export const geometry: GeoJSON.FeatureCollection = read('geometry')
export const ctx: LocalCtx = { index: buildIndex(atlas), S, geometry }

export const PLACES = {
  Rome: { lon: 12.5, lat: 41.9 }, Athens: { lon: 23.73, lat: 37.98 }, Constantinople: { lon: 28.9, lat: 41.05 }, Alexandria: { lon: 29.9, lat: 31.2 }, Cairo: { lon: 31.24, lat: 30.04 }, Thebes: { lon: 32.64, lat: 25.7 },
  Tyre: { lon: 35.25, lat: 33.25 }, Babylon: { lon: 44.42, lat: 32.54 }, Baghdad: { lon: 44.4, lat: 33.3 }, Carthage: { lon: 9.9, lat: 36.6 }, London: { lon: -0.12, lat: 51.51 }, Paris: { lon: 2.35, lat: 48.86 }, Seville: { lon: -5.99, lat: 37.4 },
  Bergen: { lon: 5.32, lat: 60.39 }, Trondheim: { lon: 10.4, lat: 63.42 }, Iceland: { lon: -21.2, lat: 64.1 }, Greenland: { lon: -45.5, lat: 60.98 }, Moscow: { lon: 37.6, lat: 55.75 }, Kyiv: { lon: 30.5, lat: 50.45 },
  Luoyang: { lon: 112.45, lat: 34.62 }, Beijing: { lon: 116.4, lat: 39.9 }, Hangzhou: { lon: 120.15, lat: 30.25 }, Seoul: { lon: 126.98, lat: 37.56 }, Kyoto: { lon: 135.75, lat: 35 }, Sendai: { lon: 140.88, lat: 38.26 },
  Samarkand: { lon: 66.97, lat: 39.65 }, Kabul: { lon: 69.2, lat: 34.5 }, Delhi: { lon: 77.2, lat: 28.6 }, Calicut: { lon: 75.78, lat: 11.25 }, Malacca: { lon: 102.26, lat: 2.24 }, Manila: { lon: 121, lat: 14.6 },
  Kilwa: { lon: 39.3, lat: -8.95 }, 'Great Zimbabwe': { lon: 30.93, lat: -20.27 }, Timbuktu: { lon: -3, lat: 16.77 }, Kongo: { lon: 14.25, lat: -6.27 }, Adulis: { lon: 39.66, lat: 15.26 }, 'Addis Ababa': { lon: 38.75, lat: 9.03 },
  'Cape Town': { lon: 18.5, lat: -33.9 }, Cusco: { lon: -71.97, lat: -13.52 }, Quito: { lon: -78.5, lat: -0.2 }, Tenochtitlan: { lon: -99.13, lat: 19.43 }, Merida: { lon: -89.6, lat: 20.97 }, Cahokia: { lon: -90.06, lat: 38.65 },
  'Chaco Canyon': { lon: -107.96, lat: 36.06 }, Philadelphia: { lon: -75.4, lat: 40 }, Mandan: { lon: -101.4, lat: 47.3 }, Hispaniola: { lon: -72.2, lat: 19.65 }, Salvador: { lon: -38.5, lat: -12.95 }, Manaus: { lon: -60, lat: -3.1 },
  Patagonia: { lon: -71, lat: -51.5 }, Hawaii: { lon: -155.5, lat: 19.6 }, Tahiti: { lon: -149.4, lat: -17.65 }, Samoa: { lon: -171.8, lat: -13.8 }, Aotearoa: { lon: 175.8, lat: -38.5 }, 'Arnhem Land': { lon: 136, lat: -12.6 },
  Sydney: { lon: 151.1, lat: -33.85 }, Tasmania: { lon: 146.6, lat: -42 }, 'Western Alaska': { lon: -160, lat: 61 },
} satisfies Record<string, Pos>
export type Place = keyof typeof PLACES

const context = { baseline: ctx, restricted: { ...ctx, access: 'restricted' as const }, connected: { ...ctx, access: 'connected' as const } }
export const ctxWith = (access: AccessScenario): LocalCtx => context[access]
export const observe = (pos: Pos, year: number, role: RoleId = 'commoner', evidence: Evidence = 'reconstruction', access: AccessScenario = 'baseline', lang = 'en'): Observer | null =>
  figureAt(context[access], land, pos, year, role, evidence, lang, null, false).observer

/** One place to stand in every region: the point nearest to its middle where people of the region lived around 1900. */
export const SPOTS: ReadonlyMap<string, Pos> = new Map(S.areas.map(a => [a.id, spotIn(a)]))
function spotIn(a: Area): Pos {
  const [w, s, e, n] = a.bbox, steps = Array.from({ length: 11 }, (_, i) => (i + 1) / 12), off = (p: Pos) => Math.hypot(p.lon - (w + e) / 2, p.lat - (s + n) / 2)
  const inside = steps.flatMap(x => steps.map(y => ({ lon: w + (e - w) * x, lat: s + (n - s) * y }))).filter(p => inAnyRing([a.polygon], p) && isLandOrIsle(S, land, p))
  const spots = [...inside.sort((p, q) => off(p) - off(q) || p.lon - q.lon || p.lat - q.lat), ...S.islands.filter(i => i.areaId === a.id).map(({ lon, lat }) => ({ lon, lat }))]
  const spot = spots.find(p => observe(p, 1900)?.homeAreas.includes(a.id))
  if (!spot) throw new Error(`Nobody lives in ${a.id}`)
  return spot
}

/** A region of the reconstruction, a continent (horizon-…) or a named place of the atlas. */
export const featureOf = (target: string) => (target.startsWith('horizon-') || S.areas.some(a => a.id === target) ? 'area-' + target : target)
export const strength = (f?: ResolvedFeature) => (!f ? 'no' : f.status !== 'reconstructed' ? 'documented' : `${f.tier} ${f.primary.claim.recon?.ring ?? ''}`.trim())
/** The model's answer about one region or place: "documented", "probable network", "hypothetical memory", "no". */
export const answer = (o: Observer | null, target: string) => (o ? strength(o.resolution.features.get(featureOf(target))) : 'nobody lives here')

const idOf = (f: GeoJSON.Feature) => String(f.id ?? f.properties?.id)
const shapes = new Map(geometry.features.map(f => [idOf(f), f]))
const middleOf = (f: GeoJSON.Feature): Pos => { const [lon, lat] = geoCentroid(f); return { lon, lat } }
const middle = new Map<string, Pos>(S.areas.map(a => [a.id, { lon: (a.bbox[0] + a.bbox[2]) / 2, lat: (a.bbox[1] + a.bbox[3]) / 2 }]))
const outlines = (g: GeoJSON.Geometry): Ring[] => (g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : [])
const regions = new Map<string, string[]>()
/** Regions a feature tells something about. Rome lies in Italy, "India" covers the middle of three regions. */
export function regionsOf(featureId: string): string[] {
  if (featureId.startsWith('area-')) return [featureId.slice(5)]
  let list = regions.get(featureId)
  if (!list) {
    const shape = shapes.get(featureId)
    list = !shape || /ocean/.test(featureId) ? [] : S.areas.filter(a => inAnyRing([a.polygon], middleOf(shape)) || inAnyRing(outlines(shape.geometry), middle.get(a.id)!)).map(a => a.id)
    regions.set(featureId, list)
  }
  return list
}
/** Everything a person has about these regions, from any source: an estimate, a record or a named place inside them. Empty means that they know nothing. */
export function anythingAbout(o: Observer | null, targets: string[]): string[] {
  const wanted = new Set(targets)
  return o ? [...o.resolution.features].filter(([id]) => regionsOf(id).some(r => wanted.has(r))).map(([id, f]) => `${id}: ${strength(f)}`) : ['nobody lives here']
}

const continent = (id: string) => [...horizons.find(h => h.id === 'horizon-' + id)!.areas, 'horizon-' + id]
export const EUROPE = continent('europe'), AFRICA = continent('africa'), ASIA = continent('asia'), OCEANIA = continent('oceania')
/** Without Greenland, which the Norse reached from Europe. */
export const AMERICAS = [...continent('north-america'), ...continent('south-america')].filter(id => id !== 'greenland-coast')
export const OLD_WORLD = [...EUROPE, ...AFRICA, ...ASIA]
