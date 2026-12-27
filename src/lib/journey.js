import { slicePath } from './transmission';
export const stopById = (j) => new Map(j.stops.map((s) => [s.id, s]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** The path to draw for a segment: documented geometry if present, otherwise a two-point connector. */
export function segmentLine(j, s) {
    if (s.geometry)
        return s.geometry.coordinates;
    const m = stopById(j);
    const a = m.get(s.from).coordinates, b = m.get(s.to).coordinates;
    // A connector between two places on opposite sides of the antimeridian must take the short way round, not cross the whole map.
    const lon = b[0] - a[0] > 180 ? b[0] - 360 : b[0] - a[0] < -180 ? b[0] + 360 : b[0];
    return [a, [lon, b[1]]];
}
export const isConnector = (s) => !s.geometry;
/** Longitude folded into [-180, 180). Journey maths runs in continuous (unwrapped) longitude; only rendering and markers wrap. */
export const wrapLon = (x) => x - 360 * Math.floor((x + 180) / 360);
/**
 * Split a path given in continuous longitude (it may run past ±180) into pieces that each lie within [-180, 180], cutting at the
 * antimeridian with the latitude interpolated there. The pieces together are the same line, so a Pacific crossing stays visible and
 * connected in flat and globe mode instead of either spanning the world the wrong way or leaving the map edge.
 */
export function splitAtAntimeridian(coords) {
    if (!coords.length)
        return [];
    const win = (x) => Math.floor((x + 180) / 360);
    const out = [];
    let w = win(coords[0][0]), prev = coords[0];
    let cur = [[prev[0] - 360 * w, prev[1]]];
    for (let i = 1; i < coords.length; i++) {
        const q = coords[i], wq = win(q[0]);
        let a = prev;
        while (w !== wq) {
            const dir = wq > w ? 1 : -1;
            const edge = dir > 0 ? 180 + 360 * w : -180 + 360 * w;
            const lat = a[1] + (q[1] - a[1]) * ((edge - a[0]) / (q[0] - a[0]));
            cur.push([dir > 0 ? 180 : -180, lat]);
            out.push(cur);
            w += dir;
            cur = [[dir > 0 ? -180 : 180, lat]];
            a = [edge, lat];
        }
        cur.push([q[0] - 360 * wq, q[1]]);
        prev = q;
    }
    out.push(cur);
    return out;
}
export function positionAt(j, t) {
    const m = stopById(j), segs = j.segments;
    const first = m.get(segs[0].from), last = m.get(segs[segs.length - 1].to);
    if (t < segs[0].departYear)
        return { t, phase: 'before', coordinates: first.coordinates, stopId: first.id, segment: null, fraction: 0, approximate: false };
    for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (t >= s.departYear && t < s.arriveYear) {
            const f = clamp((t - s.departYear) / (s.arriveYear - s.departYear), 0, 1);
            const line = segmentLine(j, s);
            const part = slicePath(line, f);
            const raw = part.length ? part[part.length - 1] : line[0];
            const coordinates = [wrapLon(raw[0]), raw[1]];
            return { t, phase: 'moving', coordinates, stopId: null, segment: s, fraction: f, approximate: isConnector(s) };
        }
        const next = segs[i + 1];
        if (t >= s.arriveYear && (!next || t < next.departYear)) {
            if (!next)
                return { t, phase: 'after', coordinates: last.coordinates, stopId: last.id, segment: s, fraction: 1, approximate: false };
            const st = m.get(s.to);
            return { t, phase: 'at_stop', coordinates: st.coordinates, stopId: st.id, segment: s, fraction: 1, approximate: false };
        }
    }
    return { t, phase: 'after', coordinates: last.coordinates, stopId: last.id, segment: segs[segs.length - 1], fraction: 1, approximate: false };
}
export function segmentState(s, t) { return t >= s.arriveYear ? 'done' : t >= s.departYear ? 'current' : 'future'; }
/** Ids of on-route stops the traveller has reached by time t (the departure stop counts from the start). */
export function reachedStopIds(j, t) {
    const out = new Set([j.segments[0].from]);
    for (const s of j.segments)
        if (t >= s.arriveYear)
            out.add(s.to);
    return out;
}
/**
 * Stops whose knowledge is available at time t: the stop must be reached (if on the route) AND one of its claims must have started.
 */
export function knownStopIds(j, claims, t) {
    const reached = reachedStopIds(j, t), out = new Set();
    for (const st of j.stops) {
        // Being at a place is not knowing it: every stop (on or off the route) is "known" only once one of its claims has started.
        if (st.onRoute && !reached.has(st.id))
            continue;
        if (st.claimIds.some((c) => { const cl = claims.get(c); return !!cl && cl.firstDocumentedYear <= Math.floor(t); }))
            out.add(st.id);
    }
    return out;
}
export function stopKnowledge(j, stopId, claims, t) {
    const all = (j.stops.find((s) => s.id === stopId)?.claimIds ?? []).map((id) => claims.get(id)).filter((c) => !!c);
    const y = Math.floor(t);
    return { acquired: all.filter((c) => c.firstDocumentedYear <= y), later: all.filter((c) => c.firstDocumentedYear > y) };
}
/** All claims attached to a stop regardless of time (data checks only; the UI uses stopKnowledge). */
export function claimsAtStop(j, stopId, claims, t) {
    if (t == null)
        return (j.stops.find((s) => s.id === stopId)?.claimIds ?? []).map((id) => claims.get(id)).filter((c) => !!c);
    return stopKnowledge(j, stopId, claims, t).acquired;
}
export const isRetrospective = (c) => c.retrospective || c.evidenceYear > c.firstDocumentedYear;
/** Times at which stepping lands: every arrival, plus the start. */
export function stepTimes(j) {
    return [j.segments[0].departYear, ...j.segments.map((s) => s.arriveYear)].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
}
export function stepFrom(j, t, dir) {
    const ts = stepTimes(j);
    const eps = 1e-6;
    if (dir === 1)
        return ts.find((x) => x > t + eps) ?? ts[ts.length - 1];
    return [...ts].reverse().find((x) => x < t - eps) ?? ts[0];
}
export function formatJourneyTime(t, unc = 0) {
    const y = Math.round(t);
    return unc >= 1 ? `c. ${y} (±${Math.round(unc)})` : unc > 0 ? `c. ${y}` : String(y);
}
/** Segment index at time t (the one moving, or the last one completed). */
export function currentSegmentIndex(j, t) {
    const i = j.segments.findIndex((s) => t < s.arriveYear);
    return i === -1 ? j.segments.length - 1 : i;
}
export const journeyForPerspective = (idx, pid) => idx?.find((j) => j.perspectiveId === pid);
