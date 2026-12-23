// Which areas have people living next door to each other. The settlement data list areas that overlap; areas that only share an edge (North and South China,
// Iberia and the Maghreb) are neighbours just as well and are added here. Hearsay travels between neighbours, not across a distance.
import { distanceToRingKm } from '../reach'
import type { Area, Settlement } from '../settlement'

/** Edges of the coarse outlines count as shared when they lie this close. */
const TOUCH_KM = 1
const cache = new WeakMap<Settlement, Map<string, Set<string>>>()
const touches = (a: Area, b: Area) => a.polygon.some(([lon, lat]) => distanceToRingKm({ lon, lat }, b.polygon, b.bbox) <= TOUCH_KM)

export function neighboursOf(S: Settlement): Map<string, Set<string>> {
  let m = cache.get(S)
  if (!m) {
    m = new Map(S.areas.map(a => [a.id, new Set(a.adjacent)]))
    const apart = (a: Area, b: Area) => [0, 1].some(i => a.bbox[i] > b.bbox[i + 2] + 0.1 || b.bbox[i] > a.bbox[i + 2] + 0.1)
    S.areas.forEach((a, i) => S.areas.slice(i + 1).forEach(b => {
      if (!m!.get(a.id)!.has(b.id) && !apart(a, b) && (touches(a, b) || touches(b, a))) { m!.get(a.id)!.add(b.id); m!.get(b.id)!.add(a.id) }
    }))
    cache.set(S, m)
  }
  return m
}
