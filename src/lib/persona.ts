// "Through Your Eyes" prototype engine. Pure and deterministic: it only re-groups what the resolver already knows,
// by how good the evidence is. It invents nothing; a combination the data cannot support is reported as unavailable.
import { perspectiveExistsAt, resolveKnowledge, type Index, type ResolvedFeature } from './resolve'
import { formatYear } from './years'

/**
 * Evidence categories. Who the evidence is about matters: a source about a civilisation or community is documented COLLECTIVE
 * knowledge, never the personal knowledge of an ordinary member; information a person's community had access to is not
 * evidence that the person knew it. Only claims of an individual's own perspective are `individual`.
 */
export const PERSONA_CATEGORIES = ['individual', 'collective', 'access', 'scholarly', 'estimate', 'unknown'] as const
export type PersonaCategory = (typeof PERSONA_CATEGORIES)[number]
export interface PersonaQuery { perspectiveId: string; year: number; includeCommunity: boolean; homeFeatureId?: string | null }
export interface PersonaItem { featureId: string; name: string; cls: ResolvedFeature['cls']; claimIds: string[]; citationCount: number; /** weakest verification level among the claims shown: unreviewed claims are never presented as verified */ verification: string }
export interface PersonaCategoryResult { category: PersonaCategory; items: PersonaItem[]; available: boolean }
export type UnavailableReason = 'unknown_perspective' | 'aggregate' | 'outside_period' | 'no_evidence'
export interface PersonaResult {
  query: PersonaQuery; available: boolean; reason?: UnavailableReason; detail?: string
  categories: PersonaCategoryResult[]; home: PersonaItem | null | undefined; total: number
}

/** Which evidence category one resolved feature falls into. `ownerType` is the type of the perspective the persona is built from. */
export function categoryOf(rf: ResolvedFeature, ownerType: string): PersonaCategory {
  const c = rf.primary.claim
  if (rf.cls === 'documented_unknown' || c.evidenceBasis === 'unknown') return 'unknown'
  if (rf.primary.via === 'community') return 'access'
  if (c.evidenceBasis === 'scholarly_generalization') return 'scholarly'
  if (c.evidenceBasis === 'plausible_estimate') return 'estimate'
  return ownerType === 'individual' ? 'individual' : 'collective'
}
const LEVEL_ORDER = ['unreviewed', 'source_located', 'locator_confirmed', 'passage_supports', 'expert_reviewed']
const weakest = (rf: ResolvedFeature) => rf.claims.map((c) => c.claim.verification?.level ?? 'unreviewed').sort((a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b))[0] ?? 'unreviewed'

const empty = (query: PersonaQuery, reason: UnavailableReason, detail: string): PersonaResult => ({
  query, available: false, reason, detail, categories: PERSONA_CATEGORIES.map((category) => ({ category, items: [], available: false })), home: undefined, total: 0,
})

export function buildPersona(index: Index, q: PersonaQuery): PersonaResult {
  const p = index.perspectives.get(q.perspectiveId)
  if (!p) return empty(q, 'unknown_perspective', `No perspective "${q.perspectiveId}" exists in the atlas.`)
  if (p.type === 'aggregate') return empty(q, 'aggregate', `${p.name} combines other perspectives; nobody lived as it. Choose a community, group or individual.`)
  if (!perspectiveExistsAt(p, q.year, index.atlas)) return empty(q, 'outside_period', `${p.name} is only modelled for ${formatYear(p.existsFrom)} – ${formatYear(p.existsTo)}; ${formatYear(q.year)} is unsupported.`)
  const res = resolveKnowledge(index, q.perspectiveId, q.year, { includeCommunity: q.includeCommunity && p.type === 'individual' })
  const name = (id: string) => index.atlas.features.find((f) => f.id === id)?.modernName ?? id
  const item = (rf: ResolvedFeature): PersonaItem => ({ featureId: rf.featureId, name: name(rf.featureId), cls: rf.cls, claimIds: rf.claims.map((c) => c.claim.id), citationCount: rf.claims.reduce((n, c) => n + c.claim.citations.length, 0), verification: weakest(rf) })
  const groups = new Map<PersonaCategory, PersonaItem[]>(PERSONA_CATEGORIES.map((c) => [c, []]))
  for (const rf of res.features.values()) groups.get(categoryOf(rf, p.type))!.push(item(rf))
  for (const g of groups.values()) g.sort((a, b) => a.name.localeCompare(b.name))
  const total = res.features.size
  if (total === 0) return { ...empty(q, 'no_evidence', `The atlas holds no claims for ${p.name} at ${formatYear(q.year)}.`) }
  const hf = q.homeFeatureId ? res.features.get(q.homeFeatureId) : undefined
  return {
    query: q, available: true, total,
    categories: PERSONA_CATEGORIES.map((category) => ({ category, items: groups.get(category)!, available: groups.get(category)!.length > 0 })),
    home: q.homeFeatureId ? (hf ? item(hf) : null) : undefined,
  }
}

export interface PersonaComparison { comparable: boolean; reason?: string; shared: string[]; onlyA: string[]; onlyB: string[]; differentCategory: string[] }
/**
 * Compares two personas feature by feature. If either persona is unavailable the two are NOT comparable: an unavailable persona
 * means "the atlas cannot say", which must never be read as "knew nothing", so no difference lists are produced.
 */
export function comparePersonas(a: PersonaResult, b: PersonaResult): PersonaComparison {
  const out: PersonaComparison = { comparable: true, shared: [], onlyA: [], onlyB: [], differentCategory: [] }
  if (!a.available || !b.available) {
    const which = [!a.available ? `A: ${a.detail}` : '', !b.available ? `B: ${b.detail}` : ''].filter(Boolean).join(' ')
    return { ...out, comparable: false, reason: which }
  }
  const m = (r: PersonaResult) => new Map(r.categories.flatMap((c) => c.items.map((i) => [i.featureId, c.category] as const)))
  const ma = m(a), mb = m(b)
  for (const [id, cat] of ma) { if (!mb.has(id)) out.onlyA.push(id); else { out.shared.push(id); if (mb.get(id) !== cat) out.differentCategory.push(id) } }
  for (const id of mb.keys()) if (!ma.has(id)) out.onlyB.push(id)
  for (const k of ['shared', 'onlyA', 'onlyB', 'differentCategory'] as const) out[k].sort()
  return out
}
