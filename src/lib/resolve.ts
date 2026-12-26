import { extentOf } from './coverage'
import type { Atlas, Attribution, Claim, Coverage, Dimension, KnowledgeClass, Perspective } from './types'
import { formatYear } from './years'
import { msg } from './messages'

/**
 * Core model: given a perspective and a year, decide for every geographic feature what the evidence says people
 * of that perspective knew or believed. The map only styles what this function returns.
 *
 * Temporal semantics (docs/HISTORICAL_DATA_STANDARDS.md):
 *  - firstDocumentedYear is the one hard start. earliestPossibleYear / latestPossibleYear are UNCERTAINTY BOUNDS, never the start.
 *  - year >= firstDocumentedYear           -> 'active'   (documented)
 *  - latestPossibleYear <= year < start    -> 'inferred' (certainly acquired by latestPossibleYear, but no surviving record yet)
 *  - earliestPossibleYear <= year < ...    -> 'possible' (could have been known; shown only when asked)
 *  - persistence 'attested_period' after lastAttestedYear -> 'lapsed' ("attested earlier, no later evidence" — NOT lost knowledge)
 *  - validUntilYear                        -> 'ended'    (endKind says why; loss is never assumed)
 *  - retrospective claims date the knowledge to the described event; the source author's own era is evidenceYear.
 *  - Absence of a claim is 'no_evidence'. Only an explicit documented_unknown claim records acknowledged ignorance.
 *  - Different beliefs coexist: a misconception does not delete a positive claim; both stay listed and `conflict` is set.
 *  - Individuals do not inherit community knowledge unless includeCommunity is on; such views are tagged community_accessible.
 */
export interface ResolveOptions { includeCommunity?: boolean; includePossible?: boolean
  /** Optional attribution filter applied to live, non-superseded evidence before ranking. */
  filterViews?: (views: ClaimView[]) => ClaimView[]
}
export type ClaimTemporalState = 'active' | 'inferred' | 'possible' | 'lapsed' | 'ended' | 'future'
/** `reconstructed`: a modelled estimate of what a local inhabitant probably (or hypothetically) knew. It is never a documented fact and is kept out of coverage statistics. */
export type FeatureStatus = 'documented' | 'inferred' | 'possible' | 'lapsed' | 'reconstructed'
export type ReconTier = 'probable' | 'hypothetical'
export interface ClaimView {
  claim: Claim; state: 'active' | 'inferred' | 'possible' | 'lapsed' | 'reconstructed'; via: 'own' | 'community' | 'member'; viaPerspectiveId: string
  /** Effective attribution: community-sourced views are always community_accessible, whatever the claim says. */
  attribution: Attribution
  /** Active only because continuity is assumed: no surviving evidence is later than this year. */
  continuityAssumedSince: number | null
}
export interface ResolvedFeature {
  featureId: string; cls: KnowledgeClass; status: FeatureStatus; tier?: ReconTier; via: 'own' | 'community' | 'member'
  primary: ClaimView; claims: ClaimView[]; multiple: boolean; conflict: boolean; contributors: string[]; dimensions: Dimension[]
}
export interface Resolution {
  perspectiveId: string; year: number; exists: boolean; reason?: string
  features: Map<string, ResolvedFeature>
}

const RANK: Record<string, number> = { visited: 5, reliable: 4, indirect_report: 3, mentioned: 2, legendary: 1 }
const STATE_RANK: Record<string, number> = { active: 4, inferred: 3, possible: 2, lapsed: 1 }
export const CLASS_ORDER: KnowledgeClass[] = ['visited', 'reliable', 'indirect', 'mentioned', 'legendary', 'misconception', 'documented_unknown', 'no_evidence']
/** The documented start of a claim. Never falls back to an uncertainty bound. */
export const claimStart = (c: Claim): number => c.firstDocumentedYear
const toClass = (t: Claim['knowledgeType']): KnowledgeClass => (t === 'indirect_report' ? 'indirect' : t)
const toStatus = (s: ClaimView['state']): FeatureStatus => (s === 'active' ? 'documented' : s)

export function claimState(c: Claim, year: number): ClaimTemporalState {
  const start = claimStart(c)
  if (year < start) {
    if (c.latestPossibleYear != null && year >= c.latestPossibleYear) return 'inferred'
    return c.earliestPossibleYear != null && year >= c.earliestPossibleYear ? 'possible' : 'future'
  }
  if (c.validUntilYear != null && year > c.validUntilYear) return 'ended'
  if (c.persistence === 'attested_period' && c.lastAttestedYear != null && year > c.lastAttestedYear) return 'lapsed'
  return 'active'
}

/** Year after which no surviving evidence exists for a claim that is still shown as active (continuity is then an assumption). */
export function continuityAssumedSince(c: Claim, year: number): number | null {
  if (claimState(c, year) !== 'active' || c.persistence === 'attested_period') return null
  const lastEvidence = c.lastAttestedYear ?? c.evidenceYear ?? c.firstDocumentedYear
  return year > lastEvidence ? lastEvidence : null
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
  const live: ClaimView[] = []
  for (const c of claims) {
    const s = claimState(c, year)
    if (s === 'future' || s === 'ended') continue
    if ((s === 'possible' || s === 'lapsed') && !includePossible) continue
    live.push({ claim: c, state: s, via, viaPerspectiveId: pid, attribution: via === 'community' ? 'community_accessible' : c.attribution, continuityAssumedSince: continuityAssumedSince(c, year) })
  }
  const superseded = new Set(live.filter((v) => v.state === 'active').flatMap((v) => v.claim.supersedes))
  const out = new Map<string, ClaimView[]>()
  for (const v of live) {
    if (superseded.has(v.claim.id)) continue
    const k = v.claim.featureId
    if (!out.has(k)) out.set(k, [])
    out.get(k)!.push(v)
  }
  return out
}

function choose(views: ClaimView[], aggregate: boolean): { cls: KnowledgeClass; primary: ClaimView; status: FeatureStatus } {
  const best = Math.max(...views.map((v) => STATE_RANK[v.state]))
  const pool = views.filter((v) => STATE_RANK[v.state] === best)
  const status = toStatus(pool[0].state)
  const newest = (a: ClaimView, b: ClaimView) => claimStart(b.claim) - claimStart(a.claim)
  const pos = pool.filter((v) => RANK[v.claim.knowledgeType]).sort((a, b) => RANK[b.claim.knowledgeType] - RANK[a.claim.knowledgeType] || newest(a, b))
  const mis = pool.filter((v) => v.claim.knowledgeType === 'misconception').sort(newest)
  const unk = pool.filter((v) => v.claim.knowledgeType === 'documented_unknown').sort(newest)
  const primary = aggregate ? pos[0] || mis[0] || unk[0] : mis[0] || pos[0] || unk[0]
  return { cls: toClass(primary.claim.knowledgeType), primary, status }
}

export function resolveKnowledge(index: Index, perspectiveId: string, year: number, opts: ResolveOptions = {}): Resolution {
  const p = index.perspectives.get(perspectiveId)
  const features = new Map<string, ResolvedFeature>()
  if (!p) return { perspectiveId, year, exists: false, reason: msg('unknownPerspective'), features }
  if (!perspectiveExistsAt(p, year, index.atlas)) {
    return { perspectiveId, year, exists: false, reason: msg('notModelledFor', { name: p.name, from: formatYear(p.existsFrom), to: formatYear(p.existsTo) }), features }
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
        push(viewsOf(index, cid, year, 'community', includePossible))
      }
    }
  }
  for (const [fid, pool] of perFeature) {
    const views = opts.filterViews ? opts.filterViews(pool) : pool
    if (!views.length) continue
    // Community claims never override the individual's own active claims; they can only fill gaps.
    const ownActive = views.filter((v) => v.via === 'own' && v.state === 'active')
    const pickFrom = p.type !== 'aggregate' && ownActive.length ? views.filter((v) => v.via === 'own') : views
    const { cls, primary, status } = choose(pickFrom, p.type === 'aggregate')
    const live = views.filter((v) => v.state === 'active')
    const classes = new Set(live.map((v) => toClass(v.claim.knowledgeType)))
    const positive = live.some((v) => RANK[v.claim.knowledgeType]), mistaken = live.some((v) => v.claim.knowledgeType === 'misconception')
    features.set(fid, {
      featureId: fid, cls, status, via: primary.via, primary,
      claims: [...views].sort((a, b) => claimStart(b.claim) - claimStart(a.claim)), multiple: classes.size > 1, conflict: positive && mistaken,
      contributors: [...new Set(views.map((v) => v.viaPerspectiveId))],
      dimensions: [...new Set(views.flatMap((v) => v.claim.dimensions))].sort(),
    })
  }
  return { perspectiveId, year, exists: true, features }
}

/**
 * Comparison of two resolutions. `state` drives map colouring; `relation` is the precise statement for the side panel.
 * Absence of evidence on one side is NEVER reported as ignorance — only an explicit documented_unknown claim is.
 */
export type CompareState = 'both' | 'onlyA' | 'onlyB'
export type CompareRelation =
  | 'both_agree' | 'both_differ' | 'one_misconception_a' | 'one_misconception_b' | 'both_misconception'
  | 'one_legendary_a' | 'one_legendary_b' | 'same_feature_different_extent' | 'only_a' | 'only_b' | 'involves_reconstruction' | 'a_explicit_unknown' | 'b_explicit_unknown'
/** `recon`: at least one side of the entry is a modelled estimate (a reconstructed local perspective), not a record. It is kept apart from every documented relation. */
export interface CompareEntry { state: CompareState; sameClass: boolean; relation: CompareRelation; recon?: boolean }
const holds = (f: ResolvedFeature | undefined) => !!f && f.cls !== 'documented_unknown' && (f.status === 'documented' || f.status === 'inferred' || f.status === 'reconstructed')

/** Same drawn shape does not mean same area: coast vs region, place vs region, or a part (`partial`) vs the whole are different extents. */
export const differentExtent = (a?: Coverage, b?: Coverage): boolean => extentOf(a) !== extentOf(b) || ((a ?? 'full') === 'partial') !== ((b ?? 'full') === 'partial')

export function compareResolutions(a: Resolution, b: Resolution): Map<string, CompareEntry> {
  const out = new Map<string, CompareEntry>()
  for (const id of new Set([...a.features.keys(), ...b.features.keys()])) {
    const fa = a.features.get(id), fb = b.features.get(id), ka = holds(fa), kb = holds(fb)
    if (!ka && !kb) continue
    const rc = (ka && fa!.status === 'reconstructed') || (kb && fb!.status === 'reconstructed')
    if (rc) { out.set(id, { state: ka && kb ? 'both' : ka ? 'onlyA' : 'onlyB', sameClass: ka && kb && fa!.cls === fb!.cls, relation: 'involves_reconstruction', recon: true }); continue }
    if (ka && kb) {
      const ca = fa!.cls, cb = fb!.cls
      let relation: CompareRelation = ca === cb ? 'both_agree' : 'both_differ'
      if (ca === 'misconception' && cb === 'misconception') relation = 'both_misconception'
      else if (ca === 'misconception') relation = 'one_misconception_a'
      else if (cb === 'misconception') relation = 'one_misconception_b'
      else if (ca === 'legendary' && cb !== 'legendary') relation = 'one_legendary_a'
      else if (cb === 'legendary' && ca !== 'legendary') relation = 'one_legendary_b'
      else if (differentExtent(fa!.primary.claim.coverage, fb!.primary.claim.coverage)) relation = 'same_feature_different_extent' // same name, different part: never reported as shared knowledge
      out.set(id, { state: 'both', sameClass: ca === cb, relation })
    } else if (ka) out.set(id, { state: 'onlyA', sameClass: false, relation: fb?.cls === 'documented_unknown' && fb.status === 'documented' ? 'b_explicit_unknown' : 'only_a' })
    else out.set(id, { state: 'onlyB', sameClass: false, relation: fa?.cls === 'documented_unknown' && fa.status === 'documented' ? 'a_explicit_unknown' : 'only_b' })
  }
  return out
}

/** Years at which the knowledge picture of a perspective changes (claim starts, inference points and ends) — used for timeline stepping. */
export function changeYears(index: Index, perspectiveId: string): number[] {
  const p = index.perspectives.get(perspectiveId)
  if (!p) return []
  const ids = p.type === 'aggregate' ? p.members || [] : [p.id]
  const ys = new Set<number>()
  const next = (y: number) => (y === -1 ? 1 : y + 1) // no year 0
  for (const id of ids) for (const c of index.claimsByPerspective.get(id) || []) {
    ys.add(claimStart(c))
    if (c.validUntilYear != null) ys.add(next(c.validUntilYear))
    if (c.persistence === 'attested_period' && c.lastAttestedYear != null) ys.add(next(c.lastAttestedYear))
  }
  return [...ys].filter((y) => y !== 0).sort((a, b) => a - b)
}

/** Count of located features with documented knowledge, by class. A coverage statistic of the dataset, not a measure of accuracy. */
export function coverageStats(r: Resolution): Record<KnowledgeClass, number> {
  const out = Object.fromEntries(CLASS_ORDER.map((c) => [c, 0])) as Record<KnowledgeClass, number>
  for (const f of r.features.values()) if (f.status === 'documented') out[f.cls]++
  return out
}
