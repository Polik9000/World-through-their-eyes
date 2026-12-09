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
      const coordinates = part.length ? part[part.length - 1] : line[0]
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
 * Stops whose knowledge is available at time t. On-route stops count once reached. Off-route stops (reported places, disputed
 * episodes) count only once one of their claims has started, so being near a place never implies knowing it and vice versa.
 */
export function knownStopIds(j: Journey, claims: Map<string, Claim>, t: number): Set<string> {
  const reached = reachedStopIds(j, t), out = new Set<string>()
  for (const st of j.stops) {
    if (st.onRoute) { if (reached.has(st.id)) out.add(st.id) }
    else if (st.claimIds.some((c) => { const cl = claims.get(c); return !!cl && cl.firstDocumentedYear <= Math.floor(t) })) out.add(st.id)
  }
  return out
}

/** Claims newly acquired when the traveller arrives at a stop (those attached to it that start by arrival). */
export function claimsAtStop(j: Journey, stopId: string, claims: Map<string, Claim>): Claim[] {
  return (j.stops.find((s) => s.id === stopId)?.claimIds ?? []).map((id) => claims.get(id)).filter((c): c is Claim => !!c)
}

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
