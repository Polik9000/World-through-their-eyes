// What stays known after the contact, the carrier or the society that supplied it has ended. Living memory only: people who took part, then those who
// heard it from them. It fades on an editorial schedule inspired by research on oral tradition and is never renewed by itself. Longer survival needs a text,
// a map, an archive or a tradition with its own keepers (records.ts).
import { addYears, yearsBetween } from '../years';
import { checkedPassage } from './records';
import { haversineKm } from '../reach';
/** A correction replaces what people believed, and a documented loss is a loss: neither may come back as a memory. */
export function mayBeRemembered(f, year) {
    const c = f.primary.claim;
    // A role denied access to a claim cannot retell it just because the
    // interface offered that role a hypothetical individual/societal lead.
    if (c.recon?.ring === 'individual' || c.recon?.ring === 'society')
        return false;
    if (f.status !== 'reconstructed' && !checkedPassage(c))
        return false;
    return !(c.validUntilYear != null && c.validUntilYear < year && (c.endKind === 'corrected' || c.endKind === 'superseded' || c.endKind === 'knowledge_lost'));
}
/** How strong the memory of something is, `age` years after it was last known at first hand. Null when the model no longer assumes it. */
export function memoryTier(model, held, age, weak) {
    const { witnessYears, livingMemoryYears } = model.params;
    const firm = held.status === 'documented' || held.tier === 'probable';
    if (age <= witnessYears)
        return firm && !weak ? 'probable' : 'hypothetical';
    // What was only a guess to begin with is not handed down to the next generation.
    return age <= livingMemoryYears && firm ? 'hypothetical' : null;
}
export const lossApplies = (l, year, role, areas, pos) => year >= l.from && (l.to == null || year <= l.to) && (!l.roles || l.roles.includes(role))
    && (l.site ? !!pos && haversineKm(l.site, pos) <= l.site.radiusKm : !!l.areas?.some(a => areas.includes(a)));
const better = (a, b) => !b || (a.tier !== b.tier ? a.tier === 'probable' : a.lastYear > b.lastYear);
export function remember(p) {
    const { model, year } = p, kept = new Map(), suppressed = new Map();
    const oldest = addYears(year, -model.params.livingMemoryYears), last = addYears(year, -1);
    const losses = model.losses.filter(l => lossApplies(l, year, p.role, p.areas, p.pos));
    for (const f of p.people) {
        const from = Math.max(f.from, oldest), to = Math.min(f.to, last);
        if (from > to)
            continue;
        for (const e of p.ends(f, from, to)) {
            const age = yearsBetween(e, year);
            for (const [id, held] of p.view(f, e)) {
                const tier = memoryTier(model, held, age, f.weak);
                if (!tier || !p.wanted(id, tier) || !mayBeRemembered(held, year))
                    continue;
                const loss = losses.find(l => e < l.from && l.targets.some(t => id === t || id === 'area-' + t));
                if (loss) {
                    const s = suppressed.get(id);
                    if (!s || s.lastYear < e)
                        suppressed.set(id, { loss, featureId: id, lastYear: e });
                    continue;
                }
                const next = { featureId: id, tier, lastYear: e, age, state: age <= model.params.witnessYears ? 'witnesses' : 'handed_down', holder: f, held };
                if (better(next, kept.get(id)))
                    kept.set(id, next);
            }
        }
    }
    return { kept, suppressed: [...suppressed.values()].filter(s => !kept.has(s.featureId)) };
}
