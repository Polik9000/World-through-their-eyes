// What stays known after the contact, the carrier or the society that supplied it has ended. Living memory only: people who took part, then those who
// heard it from them. It fades on an editorial schedule inspired by research on oral tradition and is never renewed by itself. Longer survival needs a text,
// a map, an archive or a tradition with its own keepers (records.ts).
import { addYears, yearsBetween } from '../years'
import type { Pos, Settlement } from '../settlement'
import type { ReconTier, ResolvedFeature } from '../resolve'
import type { RoleId } from '../roles'
import { checkedPassage } from './records'
import { haversineKm } from '../reach'
import type { Forebear } from './lineage'
import type { KnowledgeModel, Loss } from './model'

export interface Retained {
  featureId: string; tier: ReconTier
  /** Last year in which people here still had it from its source: a claim about their society, a contact, their surroundings, a text or a map they could use. */
  lastYear: number; age: number
  /** witnesses = people who lived then can tell; handed_down = heard from them. */
  state: 'witnesses' | 'handed_down'
  holder: Forebear
  /** The estimate or record as it stood in lastYear. */
  held: ResolvedFeature
}
export interface Suppressed { loss: Loss; featureId: string; lastYear: number }

/** A correction replaces what people believed, and a documented loss is a loss: neither may come back as a memory. */
export function mayBeRemembered(f: ResolvedFeature, year: number): boolean {
  const c = f.primary.claim
  // A role denied access to a claim cannot retell it just because the
  // interface offered that role a hypothetical individual/societal lead.
  if (c.recon?.ring === 'individual' || c.recon?.ring === 'society') return false
  if (f.status !== 'reconstructed' && !checkedPassage(c)) return false
  return !(c.validUntilYear != null && c.validUntilYear < year && (c.endKind === 'corrected' || c.endKind === 'superseded' || c.endKind === 'knowledge_lost'))
}

/** How strong the memory of something is, `age` years after it was last known at first hand. Null when the model no longer assumes it. */
export function memoryTier(model: KnowledgeModel, held: ResolvedFeature, age: number, weak: boolean): ReconTier | null {
  const { witnessYears, livingMemoryYears } = model.params
  const firm = held.status === 'documented' || held.tier === 'probable'
  if (age <= witnessYears) return firm && !weak ? 'probable' : 'hypothetical'
  // What was only a guess to begin with is not handed down to the next generation.
  return age <= livingMemoryYears && firm ? 'hypothetical' : null
}

export const lossApplies = (l: Loss, year: number, role: RoleId, areas: string[], pos?: Pos) =>
  year >= l.from && (l.to == null || year <= l.to) && (!l.roles || l.roles.includes(role))
  && (l.site ? !!pos && haversineKm(l.site, pos) <= l.site.radiusKm : !!l.areas?.some(a => areas.includes(a)))

const better = (a: Retained, b: Retained | undefined) => !b || (a.tier !== b.tier ? a.tier === 'probable' : a.lastYear > b.lastYear)

export function remember(p: {
  model: KnowledgeModel; S: Settlement; people: Forebear[]; year: number; role: RoleId; areas: string[]; pos?: Pos
  /** Last years after which something can be missing from what these people knew, within an interval. */
  ends: (f: Forebear, from: number, to: number) => number[]
  view: (f: Forebear, year: number) => Map<string, ResolvedFeature>
  /** Only what the people lack today, or hold more weakly, is worth keeping. */
  wanted: (featureId: string, tier: ReconTier) => boolean
}): { kept: Map<string, Retained>; suppressed: Suppressed[] } {
  const { model, year } = p, kept = new Map<string, Retained>(), suppressed = new Map<string, Suppressed>()
  const oldest = addYears(year, -model.params.livingMemoryYears), last = addYears(year, -1)
  const losses = model.losses.filter(l => lossApplies(l, year, p.role, p.areas, p.pos))
  for (const f of p.people) {
    const from = Math.max(f.from, oldest), to = Math.min(f.to, last)
    if (from > to) continue
    for (const e of p.ends(f, from, to)) {
      const age = yearsBetween(e, year)
      for (const [id, held] of p.view(f, e)) {
        const tier = memoryTier(model, held, age, f.weak)
        if (!tier || !p.wanted(id, tier) || !mayBeRemembered(held, year)) continue
        const loss = losses.find(l => e < l.from && l.targets.some(t => id === t || id === 'area-' + t))
        if (loss) { const s = suppressed.get(id); if (!s || s.lastYear < e) suppressed.set(id, { loss, featureId: id, lastYear: e }); continue }
        const next: Retained = { featureId: id, tier, lastYear: e, age, state: age <= model.params.witnessYears ? 'witnesses' : 'handed_down', holder: f, held }
        if (better(next, kept.get(id))) kept.set(id, next)
      }
    }
  }
  return { kept, suppressed: [...suppressed.values()].filter(s => !kept.has(s.featureId)) }
}
