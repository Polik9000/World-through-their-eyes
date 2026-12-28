// Knowledge that was written down, drawn on a map, kept in an archive, told as a tradition with its own keepers or renewed by a religious practice.
// A record outlives the people who first held the knowledge, but only reaches those who could use it: every copy belongs to one community (a language,
// a school, a storehouse, a congregation), and it crosses into another only through a dated translation, print or reading.
// Dates, copies and losses are in data/knowledge/carriers.json.
import { addYears, yearsBetween } from '../years'
import { areaOf, candidatesAt, type Pos, type Settlement, type Zone } from '../settlement'
import type { Index, ReconTier } from '../resolve'
import type { Claim } from '../types'
import type { RoleId } from '../roles'
import { haversineKm } from '../reach'
import { surrounds } from './lineage'
import type { Carrier, Copy, KnowledgeModel } from './model'

/** dated = between two dated witnesses of this copy; assumed = after the last one, for a limited time. */
export type CustodyState = 'dated' | 'assumed'
export interface Held { carrier: Carrier; copy: Copy; state: CustodyState; tier: ReconTier; since: number; last: number }
export interface HeldFeature extends Held { featureId: string; claim?: Claim }

export const checkedPassage = (c: Claim) => c.verification.level === 'passage_supports' || c.verification.level === 'expert_reviewed'
const POSITIVE = new Set<Claim['knowledgeType']>(['visited', 'reliable', 'indirect_report', 'mentioned'])
const contents = new WeakMap<Index, WeakMap<Carrier[], Map<string, Claim[]>>>()
/** Places the atlas can show from the text itself: claims quoted directly from it. */
function contentOf(index: Index, model: KnowledgeModel): Map<string, Claim[]> {
  let byModel = contents.get(index)
  if (!byModel) contents.set(index, byModel = new WeakMap())
  let m = byModel.get(model.carriers)
  if (!m) {
    m = new Map()
    for (const c of model.carriers) if (c.sources?.length) m.set(c.id, index.atlas.claims
      .filter(q => q.evidenceBasis === 'direct_evidence' && checkedPassage(q) && POSITIVE.has(q.knowledgeType) && q.citations.some(r => c.sources!.includes(r.sourceId)) && (!c.perspectives || c.perspectives.includes(q.perspectiveId)))
      .sort((a, b) => a.evidenceYear - b.evidenceYear || a.id.localeCompare(b.id)))
    byModel.set(model.carriers, m)
  }
  return m
}

/** The communities the people of a zone belong to, each with the year in which they joined. A small local sample belongs to the wider society that surrounds it. */
export function membershipsOf(S: Settlement, model: KnowledgeModel, zone: Zone, year: number, areas: string[], pos?: Pos): Map<string, number> {
  const wider = pos && !zone.generic && !model.lineages.newcomers.includes(zone.id)
    ? candidatesAt(S, pos, year).filter(z => surrounds(model, z, zone) && z.from < zone.from && z.to > zone.to) : []
  const out = new Map<string, number>(), join = (id: string, from: number) => out.set(id, Math.min(from, out.get(id) ?? Infinity))
  for (const [id, c] of Object.entries(model.communities)) {
    if (zone.generic) { if (c.regional && zone.areaIds.some(a => c.regional!.includes(a))) join(id, c.regionalFrom ?? -Infinity); continue }
    for (const m of c.members) {
      const who = typeof m === 'string' ? { zone: m } as { zone: string; areas?: string[]; from?: number } : m
      if ([zone, ...wider].some(z => z.id === who.zone) && (!who.areas || who.areas.some(a => areas.includes(a)))) join(id, who.from ?? -Infinity)
    }
  }
  return out
}
export const communitiesOf = (S: Settlement, model: KnowledgeModel, zone: Zone, year: number, areas: string[], pos?: Pos): string[] =>
  [...membershipsOf(S, model, zone, year, areas, pos)].filter(([, from]) => from <= year).map(([id]) => id)

export const roleTier = (copy: Copy, role: RoleId, connected: boolean): ReconTier | null => copy.roles[role] ?? (connected ? 'hypothetical' : null)
const lastYearOf = (c: Copy) => c.events[c.events.length - 1].year

/** Is this copy within reach of its community in the year, and on what evidence? */
export function custody(model: KnowledgeModel, copy: Copy, year: number): { state: CustodyState; since: number; last: number } | null {
  const since = copy.events[0].year, last = lastYearOf(copy)
  if (year < since || (copy.end && year >= copy.end.year)) return null
  if (year <= last) return { state: 'dated', since, last }
  return yearsBetween(last, year) <= model.params.recordYears ? { state: 'assumed', since, last } : null
}
export const atSite = (copy: Pick<Copy, 'site'>, pos?: Pos) => !copy.site || (!!pos && haversineKm(copy.site, pos) <= copy.site.radiusKm)

export function held(S: Settlement, model: KnowledgeModel, zone: Zone, year: number, role: RoleId, connected: boolean, areas: string[], pos?: Pos): Held[] {
  const mine = new Set(communitiesOf(S, model, zone, year, areas, pos)), out: Held[] = []
  // Access borrowed from a larger society does not establish a local readership.
  const direct = pos && mine.size ? new Set(communitiesOf(S, model, zone, year, areas)) : mine
  if (mine.size) for (const carrier of model.carriers) for (const copy of carrier.copies) {
    const tier = mine.has(copy.community) && atSite(copy, pos) ? roleTier(copy, role, connected) : null, c = tier && custody(model, copy, year)
    if (tier && c) {
      // A much later survival is evidence of the work, not of continuous access.
      const trace = copy.events.filter(e => e.year <= year).at(-1)!
      const weak = !direct.has(copy.community) || c.state === 'assumed' || yearsBetween(trace.year, year) > model.params.recordYears
      out.push({ carrier, copy, ...c, tier: weak ? 'hypothetical' : tier })
    }
  }
  return out
}

export const placeFeature = (S: Settlement, id: string) => (areaOf(S, id) || id.startsWith('horizon-') ? 'area-' + id : id)
/** Every place a reader could find in the records at hand, the best record for each. */
export function heldFeatures(index: Index, S: Settlement, model: KnowledgeModel, list: Held[]): Map<string, HeldFeature> {
  const out = new Map<string, HeldFeature>(), text = contentOf(index, model)
  const put = (h: HeldFeature) => {
    const old = out.get(h.featureId)
    if (!old || (h.tier !== old.tier ? h.tier === 'probable' : h.state !== old.state ? h.state === 'dated' : h.since < old.since)) out.set(h.featureId, h)
  }
  for (const h of list) {
    for (const place of h.carrier.places ?? []) put({ ...h, featureId: placeFeature(S, place) })
    // A text cannot mention what was only recorded after this copy was made.
    for (const claim of text.get(h.carrier.id) ?? []) if (claim.evidenceYear <= h.since) put({ ...h, featureId: claim.featureId, claim })
  }
  return out
}

const usable = (model: KnowledgeModel, memberships: Map<string, number>, role: RoleId | undefined, connected: boolean, pos?: Pos): Copy[] =>
  model.carriers.flatMap(c => c.copies).filter(c => memberships.has(c.community) && atSite(c, pos) && (!role || roleTier(c, role, connected)))
/** Was this the last year in which the copy could be read? A copy that was turned away had no readers who could remember it. */
export const endsAfter = (c: Copy, year: number) => !!c.end && c.end.kind !== 'refused' && c.end.year === addYears(year, 1)
/** Last years in which one of these copies could be read. */
export const recordEnds = (model: KnowledgeModel, memberships: Map<string, number>, role: RoleId | undefined, connected: boolean, pos?: Pos): number[] =>
  usable(model, memberships, role, connected, pos).flatMap(c => (c.end ? [addYears(c.end.year, -1)] : []))
/** Years at which a copy comes within reach, weakens after its last dated witness, or falls out of reach. */
export function recordChangeYears(model: KnowledgeModel, memberships: Map<string, number>, role: RoleId | undefined, connected: boolean, pos?: Pos): number[] {
  return usable(model, memberships, role, connected, pos).flatMap(c => {
    const last = lastYearOf(c)
    const changes = c.events.flatMap((e, i) => {
      const next = c.events[i + 1], fades = addYears(e.year, model.params.recordYears + 1)
      return next && next.year > fades ? [fades, next.year] : []
    })
    return [Math.max(c.events[0].year, memberships.get(c.community)!), ...changes, ...(c.end ? [c.end.year] : []), ...(!c.end || c.end.year > last ? [addYears(last, 1), addYears(last, model.params.recordYears + 1)] : [])]
  })
}
