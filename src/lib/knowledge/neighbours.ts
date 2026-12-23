// Which areas have people living next door to each other. The settlement data list areas that overlap; areas that only share an edge (North and South China,
// Iberia and the Maghreb) are neighbours just as well and are added here. Where open sea lies between the lands, the outlines may touch all the same:
// those pairs are listed in data/knowledge/apart.json. Hearsay travels between neighbours, not across a distance and not across an ocean.
import { distanceToRingKm } from '../reach'
import type { Area, Settlement } from '../settlement'
import type { KnowledgeModel } from './model'

/** Edges of the coarse outlines count as shared when they lie this close. */
const TOUCH_KM = 1
const cache = new WeakMap<Settlement, WeakMap<KnowledgeModel['apart'], Map<string, Set<string>>>>()
const touches = (a: Area, b: Area) => a.polygon.some(([lon, lat]) => distanceToRingKm({ lon, lat }, b.polygon, b.bbox) <= TOUCH_KM)

export function neighboursOf(S: Settlement, model: KnowledgeModel): Map<string, Set<string>> {
  let byModel = cache.get(S)
  if (!byModel) cache.set(S, byModel = new WeakMap())
  let m = byModel.get(model.apart)
  if (!m) {
    const next = new Map(S.areas.map(a => [a.id, new Set(a.adjacent)]))
    // 180°E and 180°W are the same line: Chukotka begins where eastern Siberia ends.
    const clear = (a: Area, b: Area) => a.bbox[1] > b.bbox[3] + 0.1 || b.bbox[1] > a.bbox[3] + 0.1
      || [-360, 0, 360].every(turn => a.bbox[0] + turn > b.bbox[2] + 0.1 || b.bbox[0] > a.bbox[2] + turn + 0.1)
    S.areas.forEach((a, i) => S.areas.slice(i + 1).forEach(b => {
      if (!next.get(a.id)!.has(b.id) && !clear(a, b) && (touches(a, b) || touches(b, a))) { next.get(a.id)!.add(b.id); next.get(b.id)!.add(a.id) }
    }))
    for (const { areas: [a, b] } of model.apart) { next.get(a)?.delete(b); next.get(b)?.delete(a) }
    byModel.set(model.apart, m = next)
  }
  return m
}
/** Does open sea separate the people of `home` from an area, although its outline comes close to them or touches theirs? Not when one of their own areas borders on it by land. */
export const overSea = (S: Settlement, model: KnowledgeModel, home: string[], id: string): boolean =>
  home.some(h => model.apart.some(p => p.areas.includes(h) && p.areas.includes(id))) && !home.some(h => h === id || neighboursOf(S, model).get(h)?.has(id))
/** The areas inside the reach circle that people could really come to: from one neighbour to the next without leaving the circle, and in a seafaring society also
 *  across the water. The circle alone would take a merchant of Yucatán over the Gulf of Mexico. */
export function withinReach(S: Settlement, model: KnowledgeModel, home: string[], circle: string[], seafaring: boolean): string[] {
  const next = neighboursOf(S, model), come = new Set(home), queue = [...home]
  for (let at = queue.shift(); at; at = queue.shift()) for (const id of circle) if (!come.has(id) && next.get(at)?.has(id)) { come.add(id); queue.push(id) }
  return circle.filter(id => come.has(id) || (seafaring && !overSea(S, model, home, id)))
}
