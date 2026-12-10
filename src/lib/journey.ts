import type { Claim, Journey, JourneySegment, JourneyStop } from './types'
import { slicePath } from './transmission'

/**
 * Journey model: where the traveller was (itinerary) is kept apart from what the traveller knew (the claims of the
 * traveller's perspective, resolved by resolveKnowledge). Nothing here invents a route: a segment without geometry is
 * only ever drawn as a dashed straight connector and is reported as `approximate`.
 */
export type Phase = 'before' | 'at_stop' | 'moving' | 'after'
export interface Position {
  t: number; phase: Phase; coordinates: [number, number]
  stopId: string | null            // the stop the traveller is at (at_stop/before/after)
  segment: JourneySegment | null   // the segment being travelled (moving) or last completed (at_stop)
  fraction: number                 // progress along the current segment (moving) else 0 or 1
  /** True while moving along a segment with no route geometry: the position is a straight-line placeholder, not a location. */
  approximate: boolean
}

export const stopById = (j: Journey): Map<string, JourneyStop> => new Map(j.stops.map((s) => [s.id, s]))
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))

/** The path to draw for a segment: documented geometry if present, otherwise a two-point connector. */
export function segmentLine(j: Journey, s: JourneySegment): [number, number][] {
  if (s.geometry) return s.geometry.coordinates
  const m = stopById(j)
  const a = m.get(s.from)!.coordinates, b = m.get(s.to)!.coordinates
  // A connector between two places on opposite sides of the antimeridian must take the short way round, not cross the whole map.
  const lon = b[0] - a[0] > 180 ? b[0] - 360 : b[0] - a[0] < -180 ? b[0] + 360 : b[0]
  return [a, [lon, b[1]]]
}
export const isConnector = (s: JourneySegment) => !s.geometry

/** Longitude folded into [-180, 180). Journey maths runs in continuous (unwrapped) longitude; only rendering and markers wrap. */
export const wrapLon = (x: number): number => x - 360 * Math.floor((x + 180) / 360)

/**
 * Split a path given in continuous longitude (it may run past ±180) into pieces that each lie within [-180, 180], cutting at the
 * antimeridian with the latitude interpolated there. The pieces together are the same line, so a Pacific crossing stays visible and
 * connected in flat and globe mode instead of either spanning the world the wrong way or leaving the map edge.
 */
export function splitAtAntimeridian(coords: [number, number][]): [number, number][][] {
  if (!coords.length) return []
  const win = (x: number) => Math.floor((x + 180) / 360)
  const out: [number, number][][] = []
  let w = win(coords[0][0]), prev = coords[0]
  let cur: [number, number][] = [[prev[0] - 360 * w, prev[1]]]
  for (let i = 1; i < coords.length; i++) {
    const q = coords[i], wq = win(q[0])
    let a = prev
    while (w !== wq) {
      const dir = wq > w ? 1 : -1
      const edge = dir > 0 ? 180 + 360 * w : -180 + 360 * w
      const lat = a[1] + (q[1] - a[1]) * ((edge - a[0]) / (q[0] - a[0]))
      cur.push([dir > 0 ? 180 : -180, lat]); out.push(cur)
      w += dir; cur = [[dir > 0 ? -180 : 180, lat]]; a = [edge, lat]
    }
    cur.push([q[0] - 360 * wq, q[1]]); prev = q
  }
  out.push(cur)
  return out
}

export function positionAt(j: Journey, t: number): Position {
  const m = stopById(j), segs = j.segments
  const first = m.get(segs[0].from)!, last = m.get(segs[segs.length - 1].to)!
  if (t < segs[0].departYear) return { t, phase: 'before', coordinates: first.coordinates, stopId: first.id, segment: null, fraction: 0, approximate: false }
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]
    if (t >= s.departYear && t < s.arriveYear) {
      const f = clamp((t - s.departYear) / (s.arriveYear - s.departYear), 0, 1)
      const line = segmentLine(j, s)
      const part = slicePath(line, f)
      const raw = part.length ? part[part.length - 1] : line[0]
      const coordinates: [number, number] = [wrapLon(raw[0]), raw[1]]
      return { t, phase: 'moving', coordinates, stopId: null, segment: s, fraction: f, approximate: isConnector(s) }
    }
    const next = segs[i + 1]
    if (t >= s.arriveYear && (!next || t < next.departYear)) {
      if (!next) return { t, phase: 'after', coordinates: last.coordinates, stopId: last.id, segment: s, fraction: 1, approximate: false }
      const st = m.get(s.to)!
      return { t, phase: 'at_stop', coordinates: st.coordinates, stopId: st.id, segment: s, fraction: 1, approximate: false }
    }
  }
  return { t, phase: 'after', coordinates: last.coordinates, stopId: last.id, segment: segs[segs.length - 1], fraction: 1, approximate: false }
}

export type SegmentState = 'done' | 'current' | 'future'
export function segmentState(s: JourneySegment, t: number): SegmentState { return t >= s.arriveYear ? 'done' : t >= s.departYear ? 'current' : 'future' }

/** Ids of on-route stops the traveller has reached by time t (the departure stop counts from the start). */
export function reachedStopIds(j: Journey, t: number): Set<string> {
  const out = new Set<string>([j.segments[0].from])
  for (const s of j.segments) if (t >= s.arriveYear) out.add(s.to)
  return out
}

/**
 * Stops whose knowledge is available at time t: the stop must be reached (if on the route) AND one of its claims must have started.
 */
export function knownStopIds(j: Journey, claims: Map<string, Claim>, t: number): Set<string> {
  const reached = reachedStopIds(j, t), out = new Set<string>()
  for (const st of j.stops) {
    // Being at a place is not knowing it: every stop (on or off the route) is "known" only once one of its claims has started.
    if (st.onRoute && !reached.has(st.id)) continue
    if (st.claimIds.some((c) => { const cl = claims.get(c); return !!cl && cl.firstDocumentedYear <= Math.floor(t) })) out.add(st.id)
  }
  return out
}

/**
 * Knowledge attached to a stop, split by time. `acquired` claims have started by t (floor, so the traveller never "knows" something
 * dated after the moment shown); `later` claims are dated after t and must not be presented as acquired. A claim is `retrospective`
 * when its surviving evidence was composed after the knowledge it records (testimony written up afterwards, not on the spot).
 */
export interface StopKnowledge { acquired: Claim[]; later: Claim[] }
export function stopKnowledge(j: Journey, stopId: string, claims: Map<string, Claim>, t: number): StopKnowledge {
  const all = (j.stops.find((s) => s.id === stopId)?.claimIds ?? []).map((id) => claims.get(id)).filter((c): c is Claim => !!c)
  const y = Math.floor(t)
  return { acquired: all.filter((c) => c.firstDocumentedYear <= y), later: all.filter((c) => c.firstDocumentedYear > y) }
}
/** All claims attached to a stop regardless of time (data checks only; the UI uses stopKnowledge). */
export function claimsAtStop(j: Journey, stopId: string, claims: Map<string, Claim>, t?: number): Claim[] {
  if (t == null) return (j.stops.find((s) => s.id === stopId)?.claimIds ?? []).map((id) => claims.get(id)).filter((c): c is Claim => !!c)
  return stopKnowledge(j, stopId, claims, t).acquired
}
export const isRetrospective = (c: Claim): boolean => c.retrospective || c.evidenceYear > c.firstDocumentedYear

/** Times at which stepping lands: every arrival, plus the start. */
export function stepTimes(j: Journey): number[] {
  return [j.segments[0].departYear, ...j.segments.map((s) => s.arriveYear)].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b)
}
export function stepFrom(j: Journey, t: number, dir: 1 | -1): number {
  const ts = stepTimes(j)
  const eps = 1e-6
  if (dir === 1) return ts.find((x) => x > t + eps) ?? ts[ts.length - 1]
  return [...ts].reverse().find((x) => x < t - eps) ?? ts[0]
}

export function formatJourneyTime(t: number, unc = 0): string {
  const y = Math.round(t)
  return unc >= 1 ? `c. ${y} (±${Math.round(unc)})` : unc > 0 ? `c. ${y}` : String(y)
}
/** Segment index at time t (the one moving, or the last one completed). */
export function currentSegmentIndex(j: Journey, t: number): number {
  const i = j.segments.findIndex((s) => t < s.arriveYear)
  return i === -1 ? j.segments.length - 1 : i
}
export const journeyForPerspective = <T extends { perspectiveId: string }>(idx: T[] | undefined, pid: string): T | undefined => idx?.find((j) => j.perspectiveId === pid)
