import { geoDistance, geoEqualEarth } from 'd3-geo'
import type { Lang } from '../i18n'

/**
 * A plate belongs to a specific document or copy. Its coordinates are drawing
 * units only. No path, pin, date or line here is fed to the knowledge resolver.
 */
export type PlateId = 'strabo' | 'tripartite' | 'yuji' | 'catawba' | 'bamum' | 'mattang' | 'med' | 'purana' | 'behaim' | 'mendoza' | 'cheonhado' | 'babylon' | 'idrisi' | 'kangnido' | 'ptolemy' | 'tupaia'
export type Text = Record<Lang, string>
export type Point = [number, number]
export interface Detail {
  label: Text
  pin: Point
  reading: Text
  comparison: Text
  evidence: 'text' | 'depiction' | 'interpretation' | 'contested'
  /** Distinct from the reading of a depicted feature. */
  drawing?: 'synthesis' | 'estimate' | 'speculation'
  /** Source numbers in this witness, starting at 1. */
  refs: number[]
  /** An independent modern comparison, never a transformed historical point. */
  target: null | {
    name: Text
    location: Point | { feature: string }
    disputed?: true
  }
}
export interface Witness {
  id: PlateId
  /** Approximate ordering of the underlying works only. Never an evidence date. */
  orderYear: number
  date: Text
  name: Text
  title: Text
  context: Text
  orientation: Text
  /** What was actually drawn, independent of the status of each detail. */
  method: 'scheme' | 'synthesis' | 'experiment' | 'text'
  /** Search keys for a work, never a distribution model. Only use dated,
   * localised contexts. A site may be a subject, not a workshop. */
  contextKey?: {
    years: Point
    site: Point
    name: Text
    author?: string
  }
  size: Point
  description: Text
  sources: { title: string; url: string; locator: string }[]
  details: Detail[]
}
export const DEFAULT_WITNESS: PlateId = 'behaim'
export function pickWitness(works: Witness[], id: string | null) {
  return works.find(w => w.id === id) ?? works.find(w => w.id === DEFAULT_WITNESS)!
}

export const REFERENCE_SIZE: Point = [960, 540]
export function referenceProjection(id: PlateId) {
  // Keep the Pacific together for Tupaia. North is always up on this side.
  return geoEqualEarth().rotate([id === 'tupaia' || id === 'mattang' ? 155 : id === 'mendoza' || id === 'catawba' ? 95 : -45, 0])
    .fitExtent([[16, 16], [REFERENCE_SIZE[0] - 16, REFERENCE_SIZE[1] - 16]], { type: 'Sphere' })
}
export function modernPoint(detail: Detail, features: GeoJSON.FeatureCollection): Point | null {
  const loc = detail.target?.location
  if (!loc) return null
  if (Array.isArray(loc)) return loc
  const g = features.features.find(f => (f.id ?? f.properties?.id) === loc.feature)?.geometry
  return g?.type === 'Point' ? [g.coordinates[0], g.coordinates[1]] : null
}

export interface Reader {
  year: number
  figure: { lon: number; lat: number } | null
  /** Only a named perspective, never the society inferred from a pin. */
  author: string | null
}

// A conservative catalogue search, not proof of circulation or of access.
// The radius is just a navigation convenience for approximate map clicks.
export const SEARCH_KM = 40
export function relatedWork(works: Witness[], reader: Reader) {
  return works.find(({ contextKey: key }) => {
    if (!key || reader.year < key.years[0] || reader.year > key.years[1]) return false
    if (reader.author) return reader.author === key.author
    const p = reader.figure
    return p && geoDistance([p.lon, p.lat], key.site) * 6371 <= SEARCH_KM
  })
}
