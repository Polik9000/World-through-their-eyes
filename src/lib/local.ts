// Layers 2 and 3 of the local-perspective model, combined for one observer: a person of a given society, at a given place, in a given year, with a role.
//  - documented: claims the atlas holds for the society (or for the role's own perspective), kept only where a person of that role could have held them;
//  - reconstructed (probable / hypothetical): a transparent model from settlement, neighbours and exchange networks. Never a documented fact, never counted as coverage.
// Everything is deterministic; there are no travellers here (individuals are never local) and no invented citations: the references of a reconstructed
// entry are the general works named in data/settlement/zones.json, and the entry says that it is a model.
import { resolveKnowledge, perspectiveExistsAt, changeYears, type Index, type ReconTier, type Resolution, type ResolvedFeature, type ClaimView } from './resolve'
import type { Claim, Perspective, ReconRing } from './types'
import { activeAt, areaOf, inAnyRing, txt, zoneOf, type Network, type Settlement, type Ring, type Zone } from './settlement'
import type { RoleId } from './roles'
import type { Lang } from '../i18n'

export type Evidence = 'reconstruction' | 'attested'
export const DEFAULT_EVIDENCE: Evidence = 'reconstruction'
export const isEvidence = (v: unknown): v is Evidence => v === 'reconstruction' || v === 'attested'
export const LOCAL_PREFIX = 'local:'
export const isLocalId = (id: string) => id.startsWith(LOCAL_PREFIX)
export const localIdOf = (zoneId: string) => LOCAL_PREFIX + zoneId
export const zoneIdOf = (id: string) => id.slice(LOCAL_PREFIX.length)
export const areaFeatureId = (areaId: string) => `area-${areaId}`
export const isAreaFeature = (id: string) => id.startsWith('area-')

export interface LocalCtx { index: Index; S: Settlement; geometry: GeoJSON.FeatureCollection }

/**
 * How far a role's knowledge reaches, as modelled. [home, adjacent areas, core of an exchange network, wider reach of a network].
 * The table is the whole reconstruction rule (docs/LOCAL_PERSPECTIVE.md): an ordinary inhabitant knows their own land well and the neighbours only by hearsay,
 * and never "the world along a trade route" just because a route existed. Only merchants are assumed to know the nearer links of a network they took part in.
 */
type Tier = ReconTier | null
export const ROLE_REACH: Record<RoleId, [Tier, Tier, Tier, Tier]> = {
  commoner: ['probable', 'hypothetical', null, null],
  merchant: ['probable', 'probable', 'probable', 'hypothetical'],
  official: ['probable', 'probable', 'hypothetical', null],
  scholar: ['probable', 'hypothetical', 'hypothetical', null],
}
const TIER_RANK: Record<ReconTier, number> = { probable: 0, hypothetical: 1 }

// ---- where a documented feature lies (to decide whether an ordinary person could have known it) -------------------------------------------------
const samples = new WeakMap<object, Map<string, [number, number][]>>()
function samplePoints(fc: GeoJSON.FeatureCollection): Map<string, [number, number][]> {
  let m = samples.get(fc)
  if (!m) {
    m = new Map()
    for (const f of fc.features) {
      const id = String(f.id ?? f.properties?.id ?? ''); if (!id || !f.geometry || isAreaFeature(id)) continue
      const pts: [number, number][] = []
      const walk = (c: unknown): void => { if (Array.isArray(c) && typeof c[0] === 'number') pts.push([c[0] as number, c[1] as number]); else if (Array.isArray(c)) c.forEach(walk) }
      walk((f.geometry as { coordinates?: unknown }).coordinates)
      m.set(id, pts.length > 14 ? pts.filter((_, i) => i % Math.ceil(pts.length / 14) === 0) : pts)
    }
    samples.set(fc, m)
  }
  return m
}
/** A documented feature counts as "near" when a representative point of it lies in one of the given areas (coarse, deliberately generous to the person). */
function featureNear(ctx: LocalCtx, featureId: string, rings: Ring[]): boolean {
  const pts = samplePoints(ctx.geometry).get(featureId.split('~')[0])
  return !!pts && pts.some(([x, y]) => inAnyRing(rings, { lon: x, lat: y }))
}
/** Can a person of this role be credited with a documented claim? Society-level knowledge is not handed to every ordinary inhabitant. */
export function claimAccessible(c: Claim, role: RoleId, near: boolean): boolean {
  switch (c.attribution) {
    case 'community_accessible': return true
    case 'profession_accessible': return role !== 'commoner' || near
    case 'collective_tradition': return role === 'official' || role === 'scholar' || near
    case 'personally_experienced': case 'personally_documented': return role === 'official' || role === 'scholar'
    default: return false
  }
}

// ---- the observer ----------------------------------------------------------------------------------------------------------------------------------
export interface Observer {
  id: string; zone: Zone; role: RoleId; evidence: Evidence; year: number
  perspective: Perspective
  resolution: Resolution
  homeAreas: string[]; adjacentAreas: string[]; networks: Network[]
  /** Perspectives whose documented claims were considered (role's own first, then the society's). */
  documentedFrom: string[]
  counts: { documented: number; probable: number; hypothetical: number; withheld: number }
  /** Documented features of the society that a person of this role is not assumed to have known. */
  withheldIds: string[]
  /** How much weight the whole reconstruction deserves (never "high"): low for generic regional models, higher for a core zone with documented records. */
  reliability: 'low' | 'medium' | 'higher'
}

const BASIS: Record<ReconRing, string[]> = { home: ['settlement', 'archaeology'], adjacent: ['contact', 'migration'], network: ['trade', 'transport'], network_extended: ['trade', 'communication'], society: ['documented_society'] }

function synthClaim(zone: Zone, pid: string, featureId: string, tier: ReconTier, ring: ReconRing, role: RoleId, year: number, networkId?: string): Claim {
  return {
    id: `recon:${zone.id}:${featureId}:${role}`, perspectiveId: pid, featureId, knowledgeType: tier === 'probable' ? 'indirect_report' : 'mentioned',
    earliestPossibleYear: null, latestPossibleYear: null, firstDocumentedYear: Math.max(zone.from, -3000), validUntilYear: null,
    confidence: 'uncertain', evidenceType: 'reasoned_inference', evidenceBasis: 'plausible_estimate', coverage: 'full',
    citations: zone.refs.map((sourceId) => ({ sourceId, locator: 'general survey of the region and period (no page checked)' })), sourceIds: zone.refs,
    historicalName: null, description: `Modelled estimate (${tier}), not a documented fact: ${ring.replace('_', ' ')} area of ${zone.name.en}, ${year}.`, howKnown: null,
    geometryId: null, isReconstruction: true, interpretationNotes: zone.note ?? null, supersedes: [], transmissionId: null, reviewStatus: 'draft',
    evidenceYear: year, retrospective: false, lastAttestedYear: null, persistence: 'assumed_continuous', endKind: null,
    attribution: 'community_accessible', subgroup: null, dimensions: ['existence', 'location'], verification: { level: 'unreviewed' },
    recon: { tier, ring, zoneId: zone.id, role, networkId, basisKinds: BASIS[ring] },
  }
}
function synthFeature(claim: Claim, tier: ReconTier, pid: string): ResolvedFeature {
  const view: ClaimView = { claim, state: 'reconstructed', via: 'own', viaPerspectiveId: pid, attribution: claim.attribution, continuityAssumedSince: null }
  return { featureId: claim.featureId, cls: tier === 'probable' ? 'indirect' : 'mentioned', status: 'reconstructed', tier, via: 'own', primary: view, claims: [view], multiple: false, conflict: false, contributors: [pid], dimensions: claim.dimensions }
}

export function perspectiveFor(zone: Zone, S: Settlement, lang: Lang | string): Perspective {
  const area = zone.generic ? areaOf(S, zone.areaIds[0]) : undefined
  const name = txt(zone.name, lang)
  return { id: localIdOf(zone.id), type: 'community', name, shortName: area ? txt(area.name, lang) : name, existsFrom: zone.from, existsTo: zone.to,
    existenceNote: zone.note ?? '', description: name }
}

export function buildObserver(ctx: LocalCtx, zone: Zone, year: number, role: RoleId, evidence: Evidence, lang: Lang | string): Observer {
  const { index, S } = ctx
  const pid = localIdOf(zone.id), perspective = perspectiveFor(zone, S, lang)
  const homeAreas = zone.areaIds
  const adjacentAreas = [...new Set(homeAreas.flatMap((a) => areaOf(S, a)?.adjacent ?? []))].filter((a) => !homeAreas.includes(a))
  const networks = S.networks.filter((n) => activeAt(n, year) && homeAreas.some((a) => n.core.includes(a) || n.extended.includes(a)))
  const rings = (ids: string[]) => ids.map((a) => areaOf(S, a)!.polygon)
  const nearAreas = [...homeAreas, ...adjacentAreas, ...(role === 'merchant' ? networks.flatMap((n) => n.core) : [])]
  const nearRings = rings([...new Set(nearAreas)])
  const features = new Map<string, ResolvedFeature>()
  const withheldIds: string[] = []
  const documentedFrom: string[] = []
  let documented = 0
  // 1. Documented knowledge: the role's own perspective (e.g. medieval peasants, pochteca) first, then the society's, each kept only where this role could hold it.
  const sources = [zone.roleDocumented?.[role], zone.documentedPerspectiveId].filter((x, i, a): x is string => !!x && a.indexOf(x) === i)
  for (const sid of sources) {
    const p = index.perspectives.get(sid)
    if (!p || p.type === 'individual' || !perspectiveExistsAt(p, year, index.atlas)) continue
    const res = resolveKnowledge(index, sid, year)
    if (!res.exists) continue
    documentedFrom.push(sid)
    for (const [fid, f] of res.features) {
      if (features.has(fid) || f.status !== 'documented' && f.status !== 'inferred') continue
      if (f.cls === 'documented_unknown') continue
      if (claimAccessible(f.primary.claim, role, featureNear(ctx, fid, nearRings))) { features.set(fid, f); if (f.status === 'documented') documented++ }
      else if (!withheldIds.includes(fid)) withheldIds.push(fid)
    }
  }
  let probable = 0, hypothetical = 0
  if (evidence === 'reconstruction') {
    const put = (areaId: string, tier: ReconTier, ring: ReconRing, networkId?: string) => {
      const fid = areaFeatureId(areaId), cur = features.get(fid)
      if (cur && TIER_RANK[cur.tier ?? 'hypothetical'] <= TIER_RANK[tier]) return
      features.set(fid, synthFeature(synthClaim(zone, pid, fid, tier, ring, role, year, networkId), tier, pid))
    }
    const [h, adj, nc, ne] = ROLE_REACH[role]
    // Weakest first, so a stronger ring replaces a weaker one for the same area.
    if (ne) for (const n of networks) for (const a of n.extended) put(a, ne, 'network_extended', n.id)
    if (nc) for (const n of networks) for (const a of n.core) put(a, nc, 'network', n.id)
    if (adj) for (const a of adjacentAreas) put(a, adj, 'adjacent')
    if (h) for (const a of homeAreas) put(a, h, 'home')
    // Documented knowledge of the society that this role is not assumed to hold is offered as a hypothesis, labelled as such.
    for (const fid of withheldIds) if (!features.has(fid)) features.set(fid, synthFeature(synthClaim(zone, pid, fid, 'hypothetical', 'society', role, year), 'hypothetical', pid))
    for (const f of features.values()) if (f.status === 'reconstructed') (f.tier === 'probable' ? probable++ : hypothetical++)
  }
  const reliability: Observer['reliability'] = zone.generic || zone.certainty === 'uncertain' ? 'low' : zone.certainty === 'core' && documentedFrom.length ? 'higher' : 'medium'
  return { id: pid, zone, role, evidence, year, perspective, resolution: { perspectiveId: pid, year, exists: true, features }, homeAreas, adjacentAreas, networks, documentedFrom,
    counts: { documented, probable, hypothetical, withheld: withheldIds.length }, withheldIds, reliability }
}

/** Observer for a stored local id such as `local:<zoneId>` (compare mode and shared links). Null when the zone does not exist or is not active in that year. */
export function observerFromId(ctx: LocalCtx, id: string, year: number, role: RoleId, evidence: Evidence, lang: Lang | string): Observer | null {
  if (!isLocalId(id)) return null
  const zone = zoneOf(ctx.S, zoneIdOf(id))
  return zone ? buildObserver(ctx, zone, year, role, evidence, lang) : null
}

/** Years at which the picture for people of this zone changes (zone ends, network start and end, claim starts of the documented perspectives): timeline stepping. */
export function observerChangeYears(ctx: LocalCtx, zone: Zone): number[] {
  const next = (y: number) => (y === -1 ? 1 : y + 1)
  const ys = new Set<number>([zone.from, next(zone.to)])
  for (const n of ctx.S.networks) if (zone.areaIds.some((a) => n.core.includes(a) || n.extended.includes(a))) { ys.add(n.from); ys.add(next(n.to)) }
  for (const pid of [zone.documentedPerspectiveId, ...Object.values(zone.roleDocumented ?? {})]) if (pid) for (const y of changeYears(ctx.index, pid)) ys.add(y)
  return [...ys].filter((y) => y >= zone.from && y <= zone.to && y !== 0).sort((a, b) => a - b)
}
