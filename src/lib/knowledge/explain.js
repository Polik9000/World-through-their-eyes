import { figureAt, figureChangeYears } from '../figure';
import { areaFeatureId, buildObserver, featureNear, informationTier, isAreaFeature, observerChangeYears, ROLE_REACH } from '../local';
import { isHorizon, schoolGap } from '../modern';
import { bandOf } from '../reach';
import { ROLES } from '../roles';
import { activeAt, areaOf } from '../settlement';
import { addYears } from '../years';
import { legsBetween } from './graph';
import { MODEL } from './model';
import { atSite, custody, heldFeatures, membershipsOf, placeFeature } from './records';
export function finish(search) { for (;;) {
    const r = search.next();
    if (r.done)
        return r.value;
} }
export function lensOf(ctx, land, o, pick) {
    const { pos, zone, evidence } = o, seen = new Map();
    const look = (year, role) => pos ? figureAt(ctx, land, pos, year, role, evidence, 'en', pick, false).observer
        : activeAt(zone, year) ? buildObserver(ctx, zone, year, role, evidence, 'en') : null;
    let years;
    return {
        ctx, to: pos ? ctx.S.range.to : zone.to,
        at: (year, role = o.role) => {
            if (year === o.year && role === o.role)
                return o;
            const key = year + role;
            if (!seen.has(key))
                seen.set(key, look(year, role));
            return seen.get(key);
        },
        years: () => years ??= pos ? figureChangeYears(ctx, land, pos, o.role, evidence) : observerChangeYears(ctx, zone, undefined, o.role, evidence),
    };
}
const modelOf = (ctx) => ctx.model ?? MODEL;
const strengthOf = (f) => (!f ? null : f.status === 'reconstructed' ? f.tier ?? 'hypothetical' : f.status === 'documented' ? 'documented' : 'hypothetical');
const areaId = (featureId) => featureId.replace(/^area-/, '');
const unique = (list) => [...new Set(list)].filter((x) => x !== undefined);
// ---- why it is here --------------------------------------------------------------------------------------------------------------------------------
/** Explained in full by the sentence of their ring (reconRing_*), as long as they are first-hand. */
export const PLAIN_RINGS = new Set(['home', 'adjacent', 'society', 'individual']);
/** Where the knowledge came from, how it travelled and what keeps it. Empty for documented entries, which speak through their own record, and for plain rings. */
export function lifeOf(ctx, o, featureId) {
    const basis = o.resolution.features.get(featureId)?.primary.claim.recon;
    if (!basis || PLAIN_RINGS.has(basis.ring))
        return [];
    const held = o.recorded.get(featureId), kept = o.remembered.get(featureId);
    if (held)
        return recordFacts(ctx, o.year, held);
    if (!kept)
        return sourceFacts(ctx, o, featureId, basis);
    const { holder, lastYear, state } = kept, was = kept.held.primary.claim.recon, facts = [];
    // The source is described as it stood in the last year it worked.
    const text = was?.record && heldAs(ctx, featureId, was.record, lastYear);
    if (text)
        facts.push(...recordFacts(ctx, lastYear, text, true));
    else if (was)
        facts.push(...sourceFacts(ctx, buildObserver(ctx, holder.zone, lastYear, o.role, o.evidence, 'en', o.pos), featureId, was));
    else
        facts.push({ label: 'lifeOrigin', key: 'lifeFromRecord', support: kept.held.status === 'documented' ? 'documented' : 'modelled', refs: [] });
    if (holder.zone.id !== o.zone.id) {
        facts.push({ label: 'lifePath', key: 'lifeInherited', values: { name: holder.zone.name }, support: 'modelled', refs: holder.refs });
        const link = modelOf(ctx).lineages.classes[holder.link];
        if (holder.weak)
            facts.push({ label: 'lifePath', key: 'lifeWeakTransfer', support: 'modelled', refs: [] });
        if (holder.reason)
            facts.push({ label: 'lifePath', text: holder.reason, support: 'modelled', refs: holder.refs });
        else if (link)
            facts.push({ label: 'lifePath', text: link.text, support: 'modelled', refs: holder.refs });
    }
    facts.push({ label: 'lifeLasts', key: state === 'witnesses' ? 'lifeWitnesses' : 'lifeHandedDown', values: { year: lastYear }, support: 'modelled', refs: ['kn-assmann'] });
    return facts;
}
function sourceFacts(ctx, o, featureId, b) {
    const model = modelOf(ctx), area = areaId(featureId), out = [];
    const origin = (key, support = 'modelled') => ({ label: 'lifeOrigin', key, support, refs: [] });
    switch (b.ring) {
        case 'home': return [origin('lifeHome')];
        case 'adjacent': return [origin(b.distanceKm != null && bandOf(b.distanceKm, o.reachKm) === 'near' ? 'lifeNear' : 'lifeNeighbours')];
        case 'society': return [origin('lifeSociety')];
        case 'individual': return [origin('lifeIndividual', 'documented')];
        case 'origin':
            for (const h of model.lineages.homelands[b.zoneId] ?? [])
                if (h.areas.includes(area) && activeAt(h, o.year))
                    out.push({ label: 'lifeOrigin', text: h.text, support: 'documented', refs: h.refs });
            return out;
        case 'information': {
            const taught = isHorizon(featureId) && o.horizon?.areas.find(a => a.id === area);
            if (taught)
                return [{ label: 'lifeOrigin', text: taught.reason, support: 'modelled', refs: taught.refs }];
            for (const c of o.channels)
                if (c.targets.includes(area) && informationTier(c, o.role, o.access))
                    out.push({ label: 'lifeOrigin', key: 'lifeContact', values: { name: c.name, from: c.from, to: c.to }, support: 'modelled', refs: c.refs });
            return out;
        }
        case 'network':
        case 'network_extended': {
            const network = ctx.S.networks.find(n => n.id === b.networkId), path = b.path ?? [];
            if (!network)
                return out;
            out.push({ label: 'lifeOrigin', key: 'lifeNetwork', values: { name: network.name, from: network.from, to: network.to }, support: 'modelled', refs: network.refs });
            // The report travelled from the place to the observer. Neighbours at the edge of a network met the first area on the way themselves.
            if (path.length > 1)
                out.push({ label: 'lifePath', key: b.legs === 2 ? 'lifeRelay' : 'lifeDirect', values: { path: { path: path.slice().reverse() } }, support: 'modelled', refs: [] });
            // Parallel legs can have opposite directions, dates or entirely different evidence.
            for (const i of b.legIndices ?? []) {
                const leg = model.legs[network.id].legs[i];
                if (leg.note)
                    out.push({ label: 'lifePath', text: leg.note, support: 'modelled', refs: leg.refs ?? [] });
                else if (leg.refs)
                    out[0].refs = unique([...out[0].refs, ...leg.refs]);
            }
            const indices = b.legIndices ?? [];
            if (indices.some(i => model.legs[network.id].legs[i].scope))
                out.push({ label: 'lifePath', key: 'lifeLimitedLeg', support: 'modelled', refs: [] });
            if ((b.legs ?? 0) > indices.length || indices.some(i => !model.legs[network.id].legs[i].refs?.length))
                out.push({ label: 'lifePath', key: 'lifeUncitedLeg', support: 'missing', refs: [] });
            if (b.recalledFrom != null)
                out.push({ label: 'lifePath', key: 'lifeRecalled', values: { year: b.recalledFrom }, support: 'modelled', refs: [] });
        }
    }
    return out;
}
function heldAs(ctx, featureId, { carrierId, copyId }, year) {
    const model = modelOf(ctx), carrier = model.carriers.find(c => c.id === carrierId), copy = carrier?.copies.find(c => c.id === copyId), kept = copy && custody(model, copy, year);
    return carrier && copy && kept ? { carrier, copy, ...kept, tier: 'hypothetical', featureId } : null;
}
/** The history of a copy as far as it matters in this year: how it began, the last trace before the year and the first one after it.
 *  Of a record that is only remembered the reader learns what it was and whose, not what became of it among others. */
function recordFacts(ctx, year, { carrier, copy, state, tier, last }, remembered = false) {
    const model = modelOf(ctx), readers = model.communities[copy.community];
    const past = copy.events.filter(e => e.year <= year), next = remembered ? undefined : copy.events.find(e => e.year > year);
    return [
        { label: 'lifeOrigin', key: `carrier_${carrier.kind}`, values: { name: carrier.name }, support: 'documented', refs: carrier.contentRefs ?? [] },
        // Where a trace is the atlas citing the work, the work itself is the source.
        ...unique([past[0], past[past.length - 1], next]).map((e) => ({ label: 'lifeTraces', key: 'lifeTrace', values: { year: e.year, text: e.text }, support: 'documented', refs: e.refs ?? carrier.sources ?? [] })),
        ...(remembered ? [] : [state === 'dated' ? { label: 'lifeLasts', key: 'lifeBetweenTraces', support: 'modelled', refs: [] }
                : { label: 'lifeLasts', key: 'lifeAfterTraces', values: { year: last, until: addYears(last, model.params.recordYears) }, support: 'modelled', refs: [] }]),
        { label: 'lifeReach', key: copy.site ? 'lifeKeptAt' : 'lifeReaders', values: { name: readers.name, ...(copy.site ? { site: copy.site.name } : {}) }, support: 'modelled', refs: readers.refs ?? [] },
        ...(tier === 'probable' && copy.reason ? [{ label: 'lifeReach', text: copy.reason, support: 'modelled', refs: [] }] : []),
    ];
}
// ---- who else, and since when -------------------------------------------------------------------------------------------------------------------
/** The same place in the same year, asked for every role. */
export const rolesWith = (lens, year, featureId) => ROLES.flatMap(role => { const tier = strengthOf(lens.at(year, role)?.resolution.features.get(featureId)); return tier ? [{ role, tier }] : []; });
/** The unbroken stretch of years around `year` in which the place stays on the map here, split where the estimate grows stronger or weaker. */
export function* stretchOf(lens, year, featureId) {
    const tierIn = (y) => strengthOf(lens.at(y)?.resolution.features.get(featureId)), now = tierIn(year);
    if (!now)
        return [];
    const years = lens.years(), later = years.findIndex(y => y > year), at = (later < 0 ? years.length : later) - 1;
    const endOf = (i) => (i + 1 < years.length ? addYears(years[i + 1], -1) : lens.to);
    const out = [{ from: years[at] ?? year, to: endOf(at), tier: now }];
    for (let i = at + 1; i < years.length; i++) {
        const tier = tierIn(years[i]), last = out[out.length - 1];
        if (!tier)
            break;
        if (tier === last.tier)
            last.to = endOf(i);
        else
            out.push({ from: years[i], to: endOf(i), tier });
        yield;
    }
    for (let i = at - 1; i >= 0; i--) {
        const tier = tierIn(years[i]), first = out[0];
        if (!tier)
            break;
        if (tier === first.tier)
            first.from = years[i];
        else
            out.unshift({ from: years[i], to: endOf(i), tier });
        yield;
    }
    return out;
}
/** Who else had it here in this year, and for how long it stays on the map. */
export function* aroundOf(lens, o, featureId) {
    const out = [], others = rolesWith(lens, o.year, featureId).filter(r => r.role !== o.role);
    if (others.length)
        out.push({ label: 'lifeOthers', key: 'lifeRoles', values: { roles: { roles: others } }, refs: [] });
    yield;
    const spans = yield* stretchOf(lens, o.year, featureId), now = spans.find(s => s.from <= o.year && o.year <= s.to);
    if (now)
        out.push({ label: 'lifeYears', ...(spans.length > 1 ? { key: 'lifeSpanTier', values: { from: spans[0].from, to: spans[spans.length - 1].to, since: now.from, until: now.to } } : { key: 'lifeSpan', values: { from: now.from, to: now.to } }), refs: [] });
    return out;
}
/** The last year before `year` in which the place was on the map here, and the first one after it. */
export function* nearestYears(lens, year, featureId) {
    const has = (y) => !!lens.at(y)?.resolution.features.has(featureId), years = lens.years();
    let i = years.filter(y => y <= year).length - 1, j = i + 1;
    for (; i > 0 && !has(years[i - 1]); i--)
        yield;
    for (; j < years.length && !has(years[j]); j++)
        yield;
    return { before: i > 0 ? addYears(years[i], -1) : undefined, after: years[j] };
}
// ---- why it is not here --------------------------------------------------------------------------------------------------------------------------
/** Why something known in one year is gone in the next. Documented reasons come first, then the gaps in what is known, then the rules of the model. */
export function whyEnded(ctx, before, after, featureId) {
    const model = modelOf(ctx), P = model.params, label = 'lifeEnded';
    const loss = after.suppressed.find(s => s.featureId === featureId)?.loss;
    if (loss)
        return { label, text: loss.text, support: 'documented', refs: loss.refs };
    const held = before.recorded.get(featureId), kept = before.remembered.get(featureId);
    if (held) {
        const { copy, carrier } = held;
        if (copy.end && after.year >= copy.end.year)
            return { label, text: copy.end.text, support: 'documented', refs: copy.end.refs ?? [] };
        if (!custody(model, copy, after.year))
            return { label, key: 'gapSilent', values: { name: carrier.name, year: held.last, n: `${P.recordYears}` }, support: 'missing', refs: [] };
        return { label, key: 'gapReaders', values: { name: carrier.name, community: model.communities[copy.community].name }, support: 'modelled', refs: [] };
    }
    const claim = (kept?.held ?? before.resolution.features.get(featureId))?.primary.claim, end = claim?.endKind;
    if (claim?.validUntilYear != null && claim.validUntilYear < after.year && (end === 'corrected' || end === 'superseded' || end === 'knowledge_lost'))
        return { label, key: end === 'knowledge_lost' ? 'gapRecordedLoss' : 'gapCorrected', values: { year: claim.validUntilYear }, support: 'documented', refs: [] };
    // The people changed, and the walk back in time stops before those who still knew.
    const stop = after.lineage?.stop, last = kept?.lastYear ?? before.year;
    if (stop && stop.year > last && before.zone.id !== after.zone.id) {
        if (stop.kind === 'replaced')
            return { label, key: 'gapReplaced', values: { year: stop.year }, support: 'modelled', refs: [] };
        if (stop.kind === 'unknown')
            return { label, key: 'gapUnknownPeople', values: { year: stop.year }, support: 'missing', refs: [] };
    }
    if (!kept && isHorizon(featureId)) {
        const gap = schoolGap(after.zone, after.year, after.role, after.access === 'connected', areaId(featureId), model);
        if (gap)
            return { label, text: gap.reason, support: gap.support, refs: gap.refs };
    }
    if (!kept)
        return { label, key: 'gapSource', values: { year: before.year }, support: 'missing', refs: [] };
    const guess = kept.held.status !== 'documented' && kept.held.tier !== 'probable';
    return { label, key: guess ? 'gapFadedGuess' : 'gapFaded', values: { year: kept.lastYear, n: `${guess ? P.witnessYears : P.livingMemoryYears}` }, support: 'modelled', refs: ['kn-assmann'] };
}
/** The atlas knows a country both as a region of the model and as a place named by the sources. One of them can be on the map while the other is not. */
function relatedOnMap(ctx, o, featureId) {
    const shown = [...o.resolution.features.keys()].filter(id => isAreaFeature(id) !== isAreaFeature(featureId) && !isHorizon(id));
    const inside = (place, area) => { const a = areaOf(ctx.S, areaId(area)); return !!a && featureNear(ctx, place, [a.polygon]); };
    return shown.filter(id => (isAreaFeature(featureId) ? inside(id, featureId) : inside(featureId, id)));
}
/** Why a place is missing from this person's map: what ended, who else had it, and which way was too long, closed or unknown. */
export function* whyAbsent(lens, o, featureId) {
    const { ctx } = lens, { S } = ctx, model = modelOf(ctx), out = [];
    // Estimates that were switched off are explained by the switch.
    if (o.evidence === 'attested' || o.access === 'restricted' || o.resolution.features.has(featureId))
        return out;
    const related = relatedOnMap(ctx, o, featureId);
    if (related.length)
        out.push({ label: 'lifeRelated', key: 'gapRelated', values: { features: { features: related } }, refs: [] });
    const { before, after } = yield* nearestYears(lens, o.year, featureId);
    if (before != null) {
        const then = lens.at(before), next = lens.at(addYears(before, 1));
        out.push({ label: 'lifeYears', key: 'gapLast', values: { year: before }, refs: [] });
        if (then && next)
            out.push(whyEnded(ctx, then, next, featureId));
    }
    const others = rolesWith(lens, o.year, featureId);
    if (others.length)
        out.push({ label: 'lifeOthers', key: 'lifeRoles', values: { roles: { roles: others } }, support: 'modelled', refs: [] });
    if (before == null) {
        // Schools, books and radio showed whole continents, but not yet to enough people here.
        const school = isHorizon(featureId) ? schoolGap(o.zone, o.year, o.role, o.access === 'connected', areaId(featureId), model) : null;
        if (school)
            out.push({ label: 'lifePath', text: school.reason, support: school.support, refs: school.refs });
        // Only on the coarse map do they live next door.
        const sea = model.apart.find(p => p.areas.includes(areaId(featureId)) && p.areas.some(a => o.homeAreas.includes(a)));
        if (sea)
            out.push({ label: 'lifePath', text: sea.reason, support: 'modelled', refs: sea.refs ?? [] });
        // An exchange network leads there, but through too many hands or over a contact that is itself only a guess.
        const area = areaId(featureId), starts = new Map(o.homeAreas.map(a => [a, 0]));
        if (areaOf(S, area) && ROLE_REACH[o.role][2]) {
            const ways = S.networks.filter(n => activeAt(n, o.year)).flatMap(n => { const path = legsBetween(S, model, n, starts, o.year, area); return path && path.length > 1 ? [{ n, path }] : []; });
            const way = ways.sort((a, b) => a.path.length - b.path.length || a.n.id.localeCompare(b.n.id))[0];
            if (way)
                out.push({ label: 'lifePath', key: way.path.length - 1 > model.params.maxLegs ? 'gapFar' : 'gapWeak', values: { name: way.n.name, path: { path: way.path.slice().reverse() } }, support: 'modelled', refs: ['kn-spiro'] });
        }
        // Somebody had written it down, but not for these people. If others here knew, that says enough.
        const mine = membershipsOf(S, model, o.zone, o.year, o.homeAreas, o.pos), wanted = isAreaFeature(featureId) ? areaFeatureId(area) : placeFeature(S, featureId);
        const joined = (id) => (mine.get(id) ?? Infinity) <= o.year;
        const closed = model.carriers.flatMap(carrier => carrier.copies.filter(c => !joined(c.community) || !atSite(c, o.pos)).flatMap(copy => { const c = custody(model, copy, o.year); return c ? [{ carrier, copy, ...c, tier: 'hypothetical' }] : []; }));
        // A copy in the same community first, then the oldest one.
        const near = (h) => Number(!joined(h.copy.community));
        const text = !others.length && !school && closed.sort((a, b) => near(a) - near(b) || a.since - b.since || a.copy.id.localeCompare(b.copy.id)).find(h => heldFeatures(ctx.index, S, model, [h]).has(wanted));
        if (text) {
            const { carrier: { name }, copy } = text, refs = unique(copy.events.flatMap(e => e.refs ?? []));
            out.push({ label: 'lifeElsewhere', support: 'modelled', refs, ...(copy.site && joined(copy.community) ? { key: 'gapSite', values: { name, site: copy.site.name } }
                    : { key: 'gapReaders', values: { name, community: model.communities[copy.community].name } }) });
        }
    }
    if (after != null)
        out.push({ label: 'lifeYears', key: before == null ? 'gapFirst' : 'gapAgain', values: { year: after }, refs: [] });
    if (!related.length && !out.some(f => f.support))
        out.push({ label: 'lifeOrigin', key: 'gapNoWay', support: 'missing', refs: [] });
    return out;
}
