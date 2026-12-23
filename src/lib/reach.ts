// How far from where a person stands their knowledge plausibly reaches. A deliberately coarse, conservative heuristic, documented in docs/LOCAL_PERSPECTIVE.md:
// it is an order-of-magnitude scale for the way of life and the role, NOT a historical boundary, and never a probability.
//   R (km) = scale of the way of life  x  multiplier of the role
//   within R of the figure         -> the immediate surroundings (a person of that role knows them first-hand)
//   up to two everyday reaches on  -> hearsay: areas next door to those within R, or belonging to the same society (hearsayKm)
//   beyond that                    -> distant: requires an exchange network, a dated information channel, living memory or a record
import type { Economy, Pos, Ring } from './settlement'
import type { RoleId } from './roles'

/** Scale of everyday and seasonal movement by way of life, in km. Round numbers on purpose (see docs/LOCAL_PERSPECTIVE.md for the reasoning). */
export const ECONOMY_REACH_KM: Record<Economy, number> = { foragers: 120, farmers: 60, chiefdoms: 100, states: 150, pastoralists: 350, maritime: 300, mixed: 120 }
/** A trader or messenger moves further than a villager; an official travels on administrative roads; a scholar's reach is mostly through texts and correspondents. */
export const ROLE_REACH_FACTOR: Record<RoleId, number> = { commoner: 1, scholar: 1.5, official: 2, merchant: 3, traveller: 3 }
export const REGION_FACTOR = 3
/** How far hearsay from next door goes. The people a traveller meets move no further than other people do, so a mobile role adds to R what an ordinary inhabitant adds,
 *  not three times its own reach: 3R for an ordinary inhabitant, R plus two everyday reaches for everybody else. */
export const hearsayKm = (R: number, role: RoleId) => R + ((REGION_FACTOR - 1) * R) / ROLE_REACH_FACTOR[role]
/** An area much larger than the reach is not "known" as a whole: its estimate is lowered one step (the figure's surroundings are shown by the reach circle instead). */
export const VAST_FACTOR = 4

export const reachKm = (economy: Economy, role: RoleId) => ECONOMY_REACH_KM[economy] * ROLE_REACH_FACTOR[role]
/** Rounded for display: the figure is an order of magnitude, not a measurement. */
export const roundReach = (km: number) => (km < 100 ? Math.round(km / 10) * 10 : Math.round(km / 50) * 50)

const RAD = Math.PI / 180
/** Great-circle distance in km. */
export function haversineKm(a: Pos, b: Pos): number {
  const dl = (b.lon - a.lon) * RAD, f1 = a.lat * RAD, f2 = b.lat * RAD
  return 6371 * Math.acos(Math.min(1, Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(dl)))
}
const inRing = (x: number, y: number, r: Ring): boolean => {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c }
  return c
}
/** Distance from a point to a polygon: 0 inside, else to the nearest edge (local equirectangular projection around the point; adequate at this coarseness). */
export function distanceToRingKm(p: Pos, ring: Ring, bbox?: number[]): number {
  if (bbox) {
    // cheap lower bound: distance to the bounding box
    const cx = Math.min(Math.max(p.lon, bbox[0]), bbox[2]), cy = Math.min(Math.max(p.lat, bbox[1]), bbox[3])
    if ((cx !== p.lon || cy !== p.lat) && haversineKm(p, { lon: cx, lat: cy }) > 4000) return 4000
  }
  if (inRing(p.lon, p.lat, ring)) return 0
  const kx = 111.2 * Math.max(0.05, Math.cos(p.lat * RAD)), ky = 111.2
  let best = Infinity
  for (let i = 0; i + 1 < ring.length; i++) {
    // Areas never cross the antimeridian, but a point at 179°E sees an edge at 179°W next to it. Both ends of an edge move together:
    // turned one by one, a long edge of Arctic Canada would run right through Scandinavia.
    const turn = -360 * Math.round((ring[i][0] + ring[i + 1][0] - 2 * p.lon) / 720)
    const x1 = ring[i][0] - p.lon + turn, x2 = ring[i + 1][0] - p.lon + turn
    const ax = x1 * kx, ay = (ring[i][1] - p.lat) * ky, bx = x2 * kx, by = (ring[i + 1][1] - p.lat) * ky
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy
    const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0
    const d = Math.hypot(ax + t * dx, ay + t * dy)
    if (d < best) best = d
  }
  return best
}
/** Largest side of a bounding box in km (to tell whether an area is vast compared with a person's reach). */
export function extentKm(bbox: number[]): number {
  const midLat = (bbox[1] + bbox[3]) / 2
  return Math.max((bbox[2] - bbox[0]) * 111.2 * Math.cos(midLat * RAD), (bbox[3] - bbox[1]) * 111.2)
}
export type Band = 'near' | 'region' | 'far'
export const bandOf = (distKm: number, R: number): Band => (distKm <= R ? 'near' : distKm <= R * REGION_FACTOR ? 'region' : 'far')

/** A circle of radius km around a point as a closed GeoJSON ring (for the reach circle drawn on the map). */
export function circleRing(p: Pos, km: number, n = 64): number[][] {
  const out: number[][] = []
  const dl = km / 111.2, kx = Math.max(0.05, Math.cos(p.lat * RAD))
  for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n; out.push([p.lon + (dl * Math.sin(a)) / kx, Math.max(-85, Math.min(85, p.lat + dl * Math.cos(a)))]) }
  out.push(out[0]); return out
}
