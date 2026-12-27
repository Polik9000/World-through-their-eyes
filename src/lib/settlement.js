export const txt = (t, lang) => (lang === 'cs' ? t.cs : t.en);
const dec = (y) => (y === 1 ? -1 : y - 1);
export const activeAt = (x, year) => year >= x.from && year <= x.to;
// A ray can only hit edges that span its latitude. Only large coastlines need
// this index. The final crossing test is identical for indexed and short rings.
const edgeBands = new WeakMap();
const inRing = (x, y, r) => {
    const crosses = (i) => {
        const [xi, yi] = r[i], [xj, yj] = r[i ? i - 1 : r.length - 1];
        return (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    };
    let inside = false;
    if (r.length < 200) {
        for (let i = 0; i < r.length; i++)
            if (crosses(i))
                inside = !inside;
        return inside;
    }
    let bands = edgeBands.get(r);
    if (!bands) {
        bands = new Map();
        for (let i = 0; i < r.length; i++) {
            const a = Math.floor(r[i][1]), b = Math.floor(r[i ? i - 1 : r.length - 1][1]);
            for (let k = Math.min(a, b); k <= Math.max(a, b); k++) {
                if (!bands.has(k))
                    bands.set(k, []);
                bands.get(k).push(i);
            }
        }
        edgeBands.set(r, bands);
    }
    for (const i of bands.get(Math.floor(y)) ?? [])
        if (crosses(i))
            inside = !inside;
    return inside;
};
const inBox = (b, x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
export const inAnyRing = (rings, p) => rings.some((r) => inRing(p.lon, p.lat, r));
const landCache = new WeakMap();
export function isLand(land, p) {
    let polys = landCache.get(land);
    if (!polys) {
        const g = land.geometry;
        const list = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates];
        polys = list.map((rings) => { let w = 181, s = 91, e = -181, n = -91; for (const [x, y] of rings[0]) {
            if (x < w)
                w = x;
            if (x > e)
                e = x;
            if (y < s)
                s = y;
            if (y > n)
                n = y;
        } return { box: [w, s, e, n], polys: rings }; });
        landCache.set(land, polys);
    }
    for (const q of polys) {
        if (!inBox(q.box, p.lon, p.lat))
            continue;
        if (inRing(p.lon, p.lat, q.polys[0]) && !q.polys.slice(1).some((h) => inRing(p.lon, p.lat, h)))
            return true;
    }
    return false;
}
const kmBetween = (a, b) => { const r = Math.PI / 180, dl = (b.lon - a.lon) * r, f1 = a.lat * r, f2 = b.lat * r; return 6371 * Math.acos(Math.max(-1, Math.min(1, Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(dl)))); };
/** The island mask a point falls in, if any (islands the coarse land outline lacks, or with a settlement date of their own). */
export function isleAt(s, p) {
    for (const i of s.islands ?? [])
        if (inBox(i.bbox, p.lon, p.lat) && kmBetween(p, i) <= i.radiusKm)
            return i;
    return undefined;
}
/** Land of any kind: the coarse land outline or an island mask. Open sea inside an island region is not land. */
export const isLandOrIsle = (s, land, p) => isLand(land, p) || !!isleAt(s, p);
const areaById = new WeakMap();
export function areaOf(s, id) {
    let m = areaById.get(s);
    if (!m) {
        m = new Map(s.areas.map((a) => [a.id, a]));
        areaById.set(s, m);
    }
    return m.get(id);
}
const zoneById = new WeakMap();
export function zoneOf(s, id) {
    let m = zoneById.get(s);
    if (!m) {
        m = new Map(s.zones.map((z) => [z.id, z]));
        zoneById.set(s, m);
    }
    return m.get(id);
}
/** The rings that define where a zone's people lived (its own polygons, or its areas). */
export function zoneRings(s, z) { return z.polygons?.length ? z.polygons : z.areaIds.map((id) => areaOf(s, id).polygon); }
export const zoneContains = (s, z, p) => inBox(z.bbox, p.lon, p.lat) && inAnyRing(zoneRings(s, z), p);
/** Is the area settled in this year (any of its phases covers it)? */
export const areaSettledAt = (a, year) => !!a && a.phases.some((p) => activeAt(p, year));
/** A network reaches an area in a year only if the network, the member's own dates and the area's settlement all cover that year. */
export const memberActive = (s, n, m, year) => activeAt(n, year) && (m.from == null || year >= m.from) && (m.to == null || year <= m.to) && areaSettledAt(areaOf(s, m.area), year);
const CERT = { core: 0, probable: 1, uncertain: 2 };
/** Higher precedence wins; then more certain; then the smaller (more specific) shape; then the later zone, so a successor wins in the year of change. */
export const order = (a, b) => b.precedence - a.precedence || CERT[a.certainty] - CERT[b.certainty] || a.size - b.size || b.from - a.from || a.id.localeCompare(b.id);
const NEAR_TRANSITION = 30;
export function locate(s, land, p, year) {
    if (!Number.isInteger(year) || year === 0 || year > s.range.to || year < s.range.from) {
        return { status: 'out_of_range', reason: { en: `The local-perspective model covers ${Math.abs(s.range.from)} BCE – ${s.range.to} CE; it does not extend to this year.`, cs: `Model místní perspektivy pokrývá období ${Math.abs(s.range.from)} př. n. l. – ${s.range.to} n. l.; na tento rok nesahá.` } };
    }
    const isle = isleAt(s, p);
    if (!isLand(land, p) && !isle)
        return { status: 'ocean', reason: { en: 'The land mask places this point in water. Its coarse coastline can miss a harbour or a small island.', cs: 'V mapových datech leží bod ve vodě. Hrubý obrys pobřeží může vynechat přístav nebo malý ostrov.' } };
    for (const u of s.uninhabited)
        if (activeAt(u, year) && inBox(u.bbox, p.lon, p.lat) && inRing(p.lon, p.lat, u.polygon))
            return { status: 'uninhabited', reason: u.reason };
    if (isle?.settledFrom != null && year < isle.settledFrom)
        return { status: 'uninhabited', settledFrom: isle.settledFrom, reason: { en: `Not yet settled: people reached ${isle.name.en} around ${isle.settledFrom < 0 ? `${-isle.settledFrom} BCE` : `${isle.settledFrom} CE`}.`, cs: `Zatím neosídleno: lidé dorazili na ${isle.name.cs} kolem roku ${isle.settledFrom < 0 ? `${-isle.settledFrom} př. n. l.` : `${isle.settledFrom} n. l.`}` } };
    const cands = s.zones.filter((z) => activeAt(z, year) && zoneContains(s, z, p)).sort(order);
    if (!cands.length) {
        // Not yet settled: the place lies in an area whose first phase starts later (islands settled in historical times, for example).
        const areas = s.areas.filter((a) => inBox(a.bbox, p.lon, p.lat) && inRing(p.lon, p.lat, a.polygon));
        const first = areas.map((a) => Math.min(...a.phases.map((x) => x.from))).filter((f) => f > year).sort((a, b) => a - b)[0];
        if (first != null)
            return { status: 'uninhabited', settledFrom: first, reason: { en: `Not yet settled: people reached this place around ${first < 0 ? `${-first} BCE` : `${first} CE`}.`, cs: `Zatím neosídleno: lidé sem dorazili kolem roku ${first < 0 ? `${-first} př. n. l.` : `${first} n. l.`}` } };
        return { status: 'no_model', reason: { en: 'The model has no settlement data for this place.', cs: 'Model pro toto místo nemá data o osídlení.' } };
    }
    const primary = cands[0];
    const others = [];
    for (const z of cands.slice(1))
        if (z.id !== primary.id && !others.some((o) => o.id === z.id))
            others.push(z);
    // Equal precedence between two named societies that neither succeeds the other: the place is genuinely shared or disputed, so the person should choose.
    const second = cands.find((z, i) => i > 0 && !z.generic && z.successorOf !== primary.id && primary.successorOf !== z.id);
    const ambiguous = !primary.generic && !!second && second.precedence === primary.precedence;
    let transition;
    if (primary.successorOf) {
        const pre = zoneOf(s, primary.successorOf);
        if (pre && year - primary.from <= NEAR_TRANSITION)
            transition = { kind: 'from', zone: pre };
    }
    if (!transition) {
        const next = s.zones.find((z) => z.successorOf === primary.id && z.from - primary.to <= NEAR_TRANSITION && z.from > year && zoneContains(s, z, p) && primary.to - year <= NEAR_TRANSITION);
        if (next)
            transition = { kind: 'to', zone: next };
    }
    return { status: 'ok', primary, others, ambiguous, transition };
}
/** All zones that could apply at a place in a year, best first (used for "also here"). */
export function candidatesAt(s, p, year) { return s.zones.filter((z) => activeAt(z, year) && zoneContains(s, z, p)).sort(order); }
const km = kmBetween;
const wrap = (lon) => lon < -180 ? lon + 360 : lon > 180 ? lon - 360 : lon;
/** A nearby modelled point to offer, never an automatic relocation. Coasts
 * need finer sampling than the one-degree fallback for remote waters. */
export function nearestHabitable(s, land, p, year) {
    // islands the 1° grid could miss (atolls, small islands) are tried first by centre
    let isleBest = null;
    for (const i of s.islands ?? []) {
        const d = km(p, i);
        if (d <= 2000 && (!isleBest || d < isleBest.km) && locate(s, land, i, year).status === 'ok')
            isleBest = { lon: i.lon, lat: i.lat, km: Math.round(d) };
    }
    // Geodesic rings about the actual click. Always re-check the settlement
    // date on the far side, including when a ring crosses the antimeridian.
    const rad = Math.PI / 180, lat = p.lat * rad;
    for (const distance of [1, 2, 4, 8, 16, 32, 64]) {
        if (isleBest && isleBest.km <= distance)
            return isleBest;
        const arc = distance / 6371;
        for (let i = 0; i < 24; i++) {
            const bearing = i * Math.PI / 12;
            const phi = Math.asin(Math.sin(lat) * Math.cos(arc) + Math.cos(lat) * Math.sin(arc) * Math.cos(bearing));
            const delta = Math.atan2(Math.sin(bearing) * Math.sin(arc) * Math.cos(lat), Math.cos(arc) - Math.sin(lat) * Math.sin(phi));
            const q = { lon: wrap(p.lon + delta / rad), lat: phi / rad };
            if (Math.abs(q.lat) <= 85 && locate(s, land, q, year).status === 'ok')
                return { ...q, km: distance };
        }
    }
    for (let r = 0; r <= 18; r++) {
        let best = null;
        for (let dx = -r; dx <= r; dx++)
            for (let dy = -r; dy <= r; dy++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r)
                    continue;
                const q = { lon: wrap(Math.round(p.lon) + dx), lat: Math.round(p.lat) + dy };
                if (q.lat > 83 || q.lat < -83 || q.lon > 180 || q.lon < -180)
                    continue;
                if (locate(s, land, q, year).status !== 'ok')
                    continue;
                const d = km(p, q);
                if (d <= 2000 && (!best || d < best.km))
                    best = { ...q, km: Math.round(d) };
            }
        if (best)
            return isleBest && isleBest.km < best.km ? isleBest : best;
    }
    return isleBest;
}
export function cultureStrip(s, land, p) {
    const cuts = new Set([s.range.from]);
    const island = isleAt(s, p);
    if (island?.settledFrom != null)
        cuts.add(island.settledFrom);
    const touch = (z) => { cuts.add(z.from); if (z.to < s.range.to)
        cuts.add(z.to === -1 ? 1 : z.to + 1); };
    for (const z of s.zones)
        if (zoneContains(s, z, p))
            touch(z);
    for (const u of s.uninhabited)
        if (inBox(u.bbox, p.lon, p.lat) && inRing(p.lon, p.lat, u.polygon))
            touch(u);
    const ys = [...cuts].filter((y) => y >= s.range.from && y <= s.range.to && y !== 0).sort((a, b) => a - b);
    const out = [];
    ys.forEach((y, i) => {
        const to = i + 1 < ys.length ? dec(ys[i + 1]) : s.range.to;
        const r = locate(s, land, p, y);
        const seg = r.status === 'ok' ? { from: y, to, zoneId: r.primary.id, certainty: r.primary.certainty, generic: r.primary.generic } : { from: y, to, zoneId: null, certainty: null, generic: false };
        const last = out[out.length - 1];
        if (last && last.zoneId === seg.zoneId)
            last.to = seg.to;
        else
            out.push(seg);
    });
    return out;
}
