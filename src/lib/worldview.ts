import { geoEqualEarth } from 'd3-geo'
import type { Lang } from '../i18n'

/**
 * A plate belongs to a specific document or copy. Its coordinates are drawing
 * units only. No path, pin, date or line here is fed to the knowledge resolver.
 */
export type PlateId = 'babylon' | 'idrisi' | 'kangnido' | 'ptolemy' | 'tupaia'
type Text = Record<Lang, string>
type Point = [number, number]
export interface Detail {
  label: Text
  pin: Point
  reading: Text
  comparison: Text
  evidence: 'depiction' | 'interpretation' | 'contested'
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
  size: Point
  description: Text
  sources: { title: string; url: string; locator: string }[]
  details: Detail[]
}
export const DEFAULT_WITNESS: PlateId = 'ptolemy'
export function pickWitness(works: Witness[], id: string | null) {
  return works.find(w => w.id === id) ?? works.find(w => w.id === DEFAULT_WITNESS)!
}

export const REFERENCE_SIZE: Point = [960, 540]
export function referenceProjection(id: PlateId) {
  // Keep the Pacific together for Tupaia. North is always up on this side.
  return geoEqualEarth().rotate([id === 'tupaia' ? 155 : -45, 0])
    .fitExtent([[16, 16], [REFERENCE_SIZE[0] - 16, REFERENCE_SIZE[1] - 16]], { type: 'Sphere' })
}
export function modernPoint(detail: Detail, features: GeoJSON.FeatureCollection): Point | null {
  const loc = detail.target?.location
  if (!loc) return null
  if (Array.isArray(loc)) return loc
  const g = features.features.find(f => (f.id ?? f.properties?.id) === loc.feature)?.geometry
  return g?.type === 'Point' ? [g.coordinates[0], g.coordinates[1]] : null
}
