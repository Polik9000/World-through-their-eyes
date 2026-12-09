import type { Atlas, Claim, KnowledgeClass, Perspective } from './types'
import { formatYear } from './years'

/**
 * Core model: given a perspective and a year, decide for every geographic feature what the evidence says people
 * of that perspective knew or believed. The map only styles what this function returns.
 *
 * Rules (see docs/HISTORICAL_METHODOLOGY.md):
 *  - A claim is ACTIVE from its start year (first documented, else latest-possible) until validUntilYear.
 *  - Before that, but after earliestPossibleYear, it is POSSIBLE: knowledge may have existed without a surviving record.
 *  - A claim is dropped while another active claim lists it in `supersedes`.
 *  - Misconception beats positive claims (the belief is shown, the better evidence is listed) unless superseded.
 *  - Individual perspectives do NOT inherit community knowledge unless includeCommunity is on; those regions are tagged.
 *  - Aggregates are a union of civilisations/communities; positive knowledge wins over another group's misconception.
 *  - Absence of a claim is 'no_evidence'. 'documented_unknown' needs an explicit source statement.
 */
export interface ResolveOptions { includeCommunity?: boolean; includePossible?: boolean }
export interface ClaimView { claim: Claim; state: 'active' | 'possible'; via: 'own' | 'community' | 'member'; viaPerspectiveId: string }
export interface ResolvedFeature {
  featureId: string; cls: KnowledgeClass; status: 'documented' | 'possible'; via: 'own' | 'community' | 'member'
  primary: ClaimView; claims: ClaimView[]; multiple: boolean; contributors: string[]
}
export interface Resolution {
  perspectiveId: string; year: number; exists: boolean; reason?: string
  features: Map<string, ResolvedFeature>
}

const RANK: Record<string, number> = { visited: 5, reliable: 4, indirect_report: 3, mentioned: 2, legendary: 1 }
export const CLASS_ORDER: KnowledgeClass[] = ['visited', 'reliable', 'indirect', 'mentioned', 'legendary', 'misconception', 'documented_unknown', 'no_evidence']
export const claimStart = (c: Claim): number => c.firstDocumentedYear ?? c.latestPossibleYear ?? (c.earliestPossibleYear as number)
const toClass = (t: Claim['knowledgeType']): KnowledgeClass => (t === 'indirect_report' ? 'indirect' : t)

export function claimState(c: Claim, year: number): 'active' | 'possible' | 'future' | 'ended' {
  const start = claimStart(c)
  if (year < start) return c.earliestPossibleYear != null && year >= c.earliestPossibleYear ? 'possible' : 'future'
  if (c.validUntilYear != null && year > c.validUntilYear) return 'ended'
  return 'active'
}

export function perspectiveExistsAt(p: Perspective, year: number, atlas?: Atlas): boolean {
  if (p.type === 'aggregate' && atlas) return (p.members || []).some((id) => { const m = atlas.perspectives.find((x) => x.id === id); return !!m && year >= m.existsFrom && year <= m.existsTo })
  return year >= p.existsFrom && year <= p.existsTo
}

export interface Index { atlas: Atlas; perspectives: Map<string, Perspective>; claimsByPerspective: Map<string, Claim[]>; claimsByFeature: Map<string, Claim[]> }
export function buildIndex(atlas: Atlas): Index {
  const claimsByPerspective = new Map<string, Claim[]>(), claimsByFeature = new Map<string, Claim[]>()
  for (const c of atlas.claims) {
    if (!claimsByPerspective.has(c.perspectiveId)) claimsByPerspective.set(c.perspectiveId, [])
    claimsByPerspective.get(c.perspectiveId)!.push(c)
    if (!claimsByFeature.has(c.featureId)) claimsByFeature.set(c.featureId, [])
    claimsByFeature.get(c.featureId)!.push(c)
  }
  return { atlas, perspectives: new Map(atlas.perspectives.map((p) => [p.id, p])), claimsByPerspective, claimsByFeature }
}

/** Views of the claims of one perspective at a year, with superseded claims removed. */
function viewsOf(index: Index, pid: string, year: number, via: ClaimView['via'], includePossible: boolean): Map<string, ClaimView[]> {
  const claims = index.claimsByPerspective.get(pid) || []
  const active: ClaimView[] = [], possible: ClaimView[] = []
  for (const c of claims) {
    const s = claimState(c, year)
    if (s === 'active') active.push({ claim: c, state: 'active', via, viaPerspectiveId: pid })
    else if (s === 'possible' && includePossible) possible.push({ claim: c, state: 'possible', via, viaPerspectiveId: pid })
  }
  const superseded = new Set(active.flatMap((v) => v.claim.supersedes))
  const out = new Map<string, ClaimView[]>()
  for (const v of [...active, ...possible]) {
    if (superseded.has(v.claim.id)) continue
    const k = v.claim.featureId
    if (!out.has(k)) out.set(k, [])
    out.get(k)!.push(v)
  }
  return out
}

function choose(views: ClaimView[], aggregate: boolean): { cls: KnowledgeClass; primary: ClaimView; status: 'documented' | 'possible' } {
  const act = views.filter((v) => v.state === 'active')
  const pool = act.length ? act : views
  const status = act.length ? 'documented' : 'possible'
  const newest = (a: ClaimView, b: ClaimView) => claimStart(b.claim) - claimStart(a.claim)
  const pos = pool.filter((v) => RANK[v.claim.knowledgeType]).sort((a, b) => RANK[b.claim.knowledgeType] - RANK[a.claim.knowledgeType] || newest(a, b))
  const mis = pool.filter((v) => v.claim.knowledgeType === 'misconception').sort(newest)
  const unk = pool.filter((v) => v.claim.knowledgeType === 'documented_unknown').sort(newest)
  let primary: ClaimView
  if (aggregate) primary = pos[0] || mis[0] || unk[0]
  else primary = mis[0] || pos[0] || unk[0]
  return { cls: toClass(primary.claim.knowledgeType), primary, status }
}

export function resolveKnowledge(index: Index, perspectiveId: string, year: number, opts: ResolveOptions = {}): Resolution {
  const p = index.perspectives.get(perspectiveId)
  const features = new Map<string, ResolvedFeature>()
  if (!p) return { perspectiveId, year, exists: false, reason: 'Unknown perspective', features }
  if (!perspectiveExistsAt(p, year, index.atlas)) {
    return { perspectiveId, year, exists: false, reason: `${p.name} is only modelled for ${formatYear(p.existsFrom)} – ${formatYear(p.existsTo)}`, features }
  }
  const includePossible = !!opts.includePossible
  const perFeature = new Map<string, ClaimView[]>()
  const push = (m: Map<string, ClaimView[]>) => { for (const [k, v] of m) perFeature.set(k, [...(perFeature.get(k) || []), ...v]) }

  if (p.type === 'aggregate') {
    for (const mid of p.members || []) { const m = index.perspectives.get(mid); if (m && perspectiveExistsAt(m, year)) push(viewsOf(index, mid, year, 'member', includePossible)) }
  } else {
    push(viewsOf(index, p.id, year, 'own', includePossible))
    if (opts.includeCommunity) {
      for (const cid of p.communityIds || []) {
        const cp = index.perspectives.get(cid)
        if (!cp || !perspectiveExistsAt(cp, year)) continue
        for (const [k, v] of viewsOf(index, cid, year, 'community', includePossible)) {
          perFeature.set(k, [...(perFeature.get(k) || []), ...v]) // choose() keeps the individual's own claims on top
        }
      }
    }
  }
  for (const [fid, views] of perFeature) {
    if (!views.length) continue
    // Community claims never override the individual's own active claims; they can only fill gaps.
    const ownActive = views.filter((v) => v.via === 'own' && v.state === 'active')
    const pickFrom = p.type !== 'aggregate' && ownActive.length ? views.filter((v) => v.via === 'own') : views
    const { cls, primary, status } = choose(pickFrom, p.type === 'aggregate')
    const classes = new Set(views.filter((v) => v.state === 'active').map((v) => toClass(v.claim.knowledgeType)))
    features.set(fid, {
      featureId: fid, cls, status, via: primary.via, primary,
      claims: [...views].sort((a, b) => claimStart(b.claim) - claimStart(a.claim)), multiple: classes.size > 1,
      contributors: [...new Set(views.map((v) => v.viaPerspectiveId))],
    })
  }
  return { perspectiveId, year, exists: true, features }
}

/** Compare two resolutions: which features are known to both, only A, only B. */
export type CompareState = 'both' | 'onlyA' | 'onlyB'
export function compareResolutions(a: Resolution, b: Resolution): Map<string, { state: CompareState; sameClass: boolean }> {
  const knows = (r: Resolution, id: string) => { const f = r.features.get(id); return !!f && f.cls !== 'documented_unknown' && f.status === 'documented' }
  const out = new Map<string, { state: CompareState; sameClass: boolean }>()
  const ids = new Set([...a.features.keys(), ...b.features.keys()])
  for (const id of ids) {
    const ka = knows(a, id), kb = knows(b, id)
    if (!ka && !kb) continue
    out.set(id, { state: ka && kb ? 'both' : ka ? 'onlyA' : 'onlyB', sameClass: ka && kb ? a.features.get(id)!.cls === b.features.get(id)!.cls : false })
  }
  return out
}

/** Years at which the knowledge picture of a perspective changes (claim starts and ends) — used for timeline stepping. */
export function changeYears(index: Index, perspectiveId: string): number[] {
  const p = index.perspectives.get(perspectiveId)
  if (!p) return []
  const ids = p.type === 'aggregate' ? p.members || [] : [p.id]
  const ys = new Set<number>()
  for (const id of ids) for (const c of index.claimsByPerspective.get(id) || []) { ys.add(claimStart(c)); if (c.validUntilYear != null) ys.add(c.validUntilYear + 1) }
  return [...ys].filter((y) => y !== 0).sort((a, b) => a - b)
}

/** Share of the located features with documented knowledge, by class. A coverage statistic, not a measure of accuracy. */
export function coverageStats(r: Resolution): Record<KnowledgeClass, number> {
  const out = Object.fromEntries(CLASS_ORDER.map((c) => [c, 0])) as Record<KnowledgeClass, number>
  for (const f of r.features.values()) if (f.status === 'documented') out[f.cls]++
  return out
}
