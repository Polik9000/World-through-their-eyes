// "Through Your Eyes" prototype engine. Pure and deterministic: it only re-groups what the resolver already knows,
// by how good the evidence is. It invents nothing; a combination the data cannot support is reported as unavailable.
import { perspectiveExistsAt, resolveKnowledge, type Index, type ResolvedFeature } from './resolve'
import { formatYear } from './years'

export const PERSONA_CATEGORIES = ['direct', 'community', 'scholarly', 'estimate', 'unknown'] as const
export type PersonaCategory = (typeof PERSONA_CATEGORIES)[number]
export interface PersonaQuery { perspectiveId: string; year: number; includeCommunity: boolean; homeFeatureId?: string | null }
export interface PersonaItem { featureId: string; name: string; cls: ResolvedFeature['cls']; claimIds: string[]; citationCount: number }
export interface PersonaCategoryResult { category: PersonaCategory; items: PersonaItem[]; available: boolean }
export type UnavailableReason = 'unknown_perspective' | 'aggregate' | 'outside_period' | 'no_evidence'
export interface PersonaResult {
  query: PersonaQuery; available: boolean; reason?: UnavailableReason; detail?: string
  categories: PersonaCategoryResult[]; home: PersonaItem | null | undefined; total: number
}

/** Which of the five evidence categories one resolved feature falls into. */
export function categoryOf(rf: ResolvedFeature): PersonaCategory {
  const c = rf.primary.claim
  if (rf.cls === 'documented_unknown' || c.evidenceBasis === 'unknown') return 'unknown'
  if (rf.primary.via === 'community') return 'community'
  if (c.evidenceBasis === 'scholarly_generalization') return 'scholarly'
  if (c.evidenceBasis === 'plausible_estimate') return 'estimate'
  return 'direct'
}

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
  const item = (rf: ResolvedFeature): PersonaItem => ({ featureId: rf.featureId, name: name(rf.featureId), cls: rf.cls, claimIds: rf.claims.map((c) => c.claim.id), citationCount: rf.claims.reduce((n, c) => n + c.claim.citations.length, 0) })
  const groups = new Map<PersonaCategory, PersonaItem[]>(PERSONA_CATEGORIES.map((c) => [c, []]))
  for (const rf of res.features.values()) groups.get(categoryOf(rf))!.push(item(rf))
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

export interface PersonaComparison { shared: string[]; onlyA: string[]; onlyB: string[]; differentCategory: string[] }
/** Compares two personas feature by feature. Unavailable personas compare as empty rather than throwing. */
export function comparePersonas(a: PersonaResult, b: PersonaResult): PersonaComparison {
  const m = (r: PersonaResult) => new Map(r.categories.flatMap((c) => c.items.map((i) => [i.featureId, c.category] as const)))
  const ma = m(a), mb = m(b)
  const out: PersonaComparison = { shared: [], onlyA: [], onlyB: [], differentCategory: [] }
  for (const [id, cat] of ma) { if (!mb.has(id)) out.onlyA.push(id); else { out.shared.push(id); if (mb.get(id) !== cat) out.differentCategory.push(id) } }
  for (const id of mb.keys()) if (!ma.has(id)) out.onlyB.push(id)
  for (const k of Object.keys(out) as (keyof PersonaComparison)[]) out[k].sort()
  return out
}
