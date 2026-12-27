// Whose memory could the people of a place have inherited? A society that ends in the atlas did not vanish with its people. This module walks back in time
// at one place and decides, society by society, whether the people stayed (their memory goes on), partly changed (it may have broken) or were replaced.
// The links between named societies are curated in data/knowledge/lineages.json. Where nobody has decided, the walk stops: unknown is not continuity.
import { addYears, yearsBetween } from '../years';
import { candidatesAt, order, zoneContains } from '../settlement';
/** Two periods of one society can lie a few decades apart in the atlas. */
const GAP_YEARS = 60;
const compiled = new WeakMap();
function links(model) {
    let m = compiled.get(model.lineages);
    if (!m) {
        m = new Map();
        for (const [cls, pairs] of Object.entries(model.lineages.links))
            for (const pair of pairs)
                m.set(pair, { limit: model.lineages.limits?.[pair], cls: cls, kind: model.lineages.classes[cls].kind, refs: model.lineages.refs?.[pair] ?? [] });
        compiled.set(model.lineages, m);
    }
    return m;
}
/** A curated link, or the predecessor named in the settlement data. */
const linkOf = (model, before, after) => links(model).get(`${before.id}>${after.id}`) ?? (after.successorOf === before.id ? { cls: 'uncertain', kind: 'mixed', refs: [] } : undefined);
const hereOf = (S, zone, pos) => (z) => (pos ? zoneContains(S, z, pos) : z.areaIds.some(a => zone.areaIds.includes(a)));
/** Societies that lived at the place in a year, best first. Without a place the widest society speaks for the region, not a city within it. */
function livingAt(S, zone, year, pos) {
    if (pos)
        return candidatesAt(S, pos, year);
    return S.zones.filter(z => year >= z.from && year <= z.to && z.areaIds.some(a => zone.areaIds.includes(a)))
        .sort((a, b) => Number(a.generic) - Number(b.generic) || b.size - a.size || a.id.localeCompare(b.id));
}
/** First year from which `zone` describes the people here without a break. A regional model runs underneath the named societies and only speaks for the years between them. */
function since(S, zone, year, here) {
    let from = zone.from;
    if (zone.generic)
        for (const z of S.zones)
            if (!z.generic && z.to < year && z.to >= from && here(z))
                from = addYears(z.to, 1);
    return from;
}
/** Is one of them a local sample of the other, like a city of its people? Merely sharing the place is not enough. */
export const surrounds = (model, wide, sample) => [linkOf(model, wide, sample), linkOf(model, sample, wide)].some(l => l?.cls === 'part_of' && !l.limit) &&
    !model.lineages.newcomers.includes(sample.id) && !wide.generic && wide.id !== sample.id && wide.size > sample.size && sample.areaIds.every(a => wide.areaIds.includes(a));
/** Who lived here just before `from`, when `zone` begins to describe the people of this place. */
function predecessor(S, model, zone, from, pos) {
    const before = addYears(from, -1), living = livingAt(S, zone, before, pos), here = hereOf(S, zone, pos);
    if (model.lineages.newcomers.includes(zone.id))
        return { zone: living[0] ?? null, stop: living.length ? 'replaced' : 'unsettled' };
    // 1. A known link, also across a short gap between two periods.
    const recent = S.zones.filter(z => z.to < before && yearsBetween(z.to, from) <= GAP_YEARS && linkOf(model, z, zone) && here(z)
        && !S.zones.some(other => !other.generic && other.id !== zone.id && other.to > z.to && other.from < from && here(other))).sort((a, b) => b.to - a.to || a.id.localeCompare(b.id));
    for (const z of [...living, ...recent]) {
        const l = linkOf(model, z, zone);
        if (l)
            return l.kind === 'replaced' ? { zone: z, stop: 'replaced' } : { zone: z, link: l.cls, limit: l.limit, kind: l.kind, refs: l.refs };
    }
    if (!living.length)
        return { zone: null, stop: 'unsettled' };
    // 2. A local sample inside a wider society that lived here before, during and after it. Merely sharing the place is not enough: Kyiv was no sample of the steppe.
    const wider = living.find(z => z.to >= from && surrounds(model, z, zone));
    if (wider)
        return { zone: wider, link: 'nested', kind: 'same', refs: [] };
    // 3. The regional model only says "people of this region". A regional polygon alone cannot establish continuity in either direction.
    if (zone.generic || living[0].generic)
        return { zone: living[0], link: 'region', kind: 'mixed', refs: [] };
    return { zone: living[0], stop: 'unknown' };
}
/** Societies whose living memory can reach the people of `zone` in `year`, going back at most `years` years. The first entry is the society itself, when it is older than the year. */
export function lineage(S, model, zone, year, years, pos, role) {
    const limit = addYears(year, -years), people = [], here = hereOf(S, zone, pos);
    let current = zone, from = since(S, zone, year, here), weak = false, stop = null;
    if (from < year)
        people.push({ zone, from, to: addYears(year, -1), link: 'own', weak: false, refs: [] });
    while (from > limit) {
        const before = addYears(from, -1);
        if (before < S.range.from) {
            stop = { kind: 'range', year: from, after: current, before: null };
            break;
        }
        const p = predecessor(S, model, current, from, pos);
        if ('stop' in p) {
            stop = { kind: p.stop, year: from, after: current, before: p.zone };
            break;
        }
        if (p.limit && (role ? !p.limit.roles.includes(role) : !p.limit.roles.length)) {
            stop = { kind: 'unknown', before: p.zone, after: current, year: from };
            break;
        }
        weak ||= !!p.limit || p.kind === 'mixed' || !p.refs.length;
        from = since(S, p.zone, before, here);
        people.push({ zone: p.zone, from, to: Math.min(p.zone.to, before), link: p.link, weak, reason: p.limit?.reason, refs: p.refs });
        current = p.zone;
    }
    // Societies that ended here while the one above already lived in the same place: a city state inside its people, a kingdom inside the realm that absorbed it.
    // Overlap alone cannot establish continuity. Require an authored connection.
    for (const f of [...people])
        for (const z of S.zones) {
            // The walk above may have met them already, up to the year in which the later society begins. If the atlas goes on naming them here until their own end,
            // their knowledge ended only then. If it names the later society from its first year on, they had become part of it by that time.
            const met = people.findIndex(q => q.zone.id === z.id);
            if (z.from < f.zone.from && order(z, f.zone) > 0)
                continue;
            if (model.lineages.newcomers.includes(f.zone.id) || z.to > f.to || z.generic || z.to >= year || z.to < limit || z.to < f.from || (met >= 0 && people[met].to >= z.to) || model.lineages.newcomers.includes(z.id))
                continue;
            const l = linkOf(model, z, f.zone);
            if (l?.limit && (role ? !l.limit.roles.includes(role) : !l.limit.roles.length))
                continue;
            if (l ? l.kind === 'replaced' : z.from < f.from || !surrounds(model, f.zone, z))
                continue;
            if (pos ? !zoneContains(S, z, pos) : !z.areaIds.every(a => f.zone.areaIds.includes(a)))
                continue;
            if (met >= 0)
                people.splice(met, 1);
            people.push({ zone: z, from: z.from, to: z.to, link: l?.cls ?? 'nested', reason: l?.limit?.reason, weak: f.weak || !!l?.limit || l?.kind === 'mixed' || !l?.refs.length, refs: l?.refs ?? [] });
        }
    return { people, stop };
}
