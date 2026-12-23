// Layers 2 and 3 of the local-perspective model, combined for one observer: a person of a given society, at a given place, in a given year, with a role.
//  - documented: claims the atlas holds for the society (or for the role's own perspective), kept only where a person of that role could have held them;
//  - reconstructed (probable / hypothetical): a transparent model from settlement, neighbours and exchange networks. Never a documented fact, never counted as coverage.
// Everything is deterministic; there are no travellers here (individuals are never local) and no invented citations: the references of a reconstructed
// entry are the general works named in data/settlement/zones.json, and the entry says that it is a model.
import { resolveKnowledge, perspectiveExistsAt, changeYears, type Index, type ReconTier, type Resolution, type ResolvedFeature, type ClaimView } from './resolve'
import type { Claim, Perspective, ReconRing } from './types'
import { activeAt, areaOf, areaSettledAt, inAnyRing, memberActive, txt, zoneOf, type Contact, type Network, type Settlement, type Ring, type Zone, type Pos } from './settlement'
import { ROLE_REACH_FACTOR, REGION_FACTOR, VAST_FACTOR, bandOf, distanceToRingKm, extentKm, reachKm, type Band } from './reach'
import type { RoleId } from './roles'
import { inContactRange, networkInRange } from './contacts'
import { isHorizon, modernChangeYears, modernHorizon, type ModernHorizon } from './modern'
import type { Lang } from '../i18n'
import { msg } from './messages'
import { dataLocale } from './l10n'
import { formatYear } from './years'

export type Evidence = 'reconstruction' | 'attested'
export const DEFAULT_EVIDENCE: Evidence = 'reconstruction'
export const isEvidence = (v: unknown): v is Evidence => v === 'reconstruction' || v === 'attested'
export const LOCAL_PREFIX = 'local:'
export const isLocalId = (id: string) => id.startsWith(LOCAL_PREFIX)
export const localIdOf = (zoneId: string) => LOCAL_PREFIX + zoneId
export const zoneIdOf = (id: string) => id.slice(LOCAL_PREFIX.length)
export const areaFeatureId = (areaId: string) => `area-${areaId}`
export const isAreaFeature = (id: string) => id.startsWith('area-')

export type AccessScenario = 'baseline' | 'restricted' | 'connected'
export function informationTier(c: Settlement['channels'][number], role: RoleId, access: AccessScenario): ReconTier | null {
  if (access === 'restricted') return null
  return c.roles[role] ?? (access === 'connected' ? 'hypothetical' : null)
}
export interface LocalCtx { access?: AccessScenario; index: Index; S: Settlement; geometry: GeoJSON.FeatureCollection }

/**
 * How far a role's knowledge reaches, as modelled. [home, adjacent areas, core of an exchange network, wider reach of a network].
 * Dated information channels supplement this table (docs/LOCAL_PERSPECTIVE.md): an ordinary inhabitant knows their own land well and the neighbours only by hearsay,
 * and never "the world along a trade route" just because a route existed. Only merchants are assumed to know the nearer links of a network they took part in.
 */
type Tier = ReconTier | null
export const ROLE_REACH: Record<RoleId, [Tier, Tier, Tier, Tier]> = {
  commoner: ['probable', 'hypothetical', null, null],
  merchant: ['probable', 'probable', 'probable', 'hypothetical'],
  // Mobility alone implies neither membership nor a distant trading partner.
  traveller: ['probable', 'probable', null, null],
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
/**
 * What can be said about a documented claim for a person of this role:
 *  - 'group'      the record shows the knowledge was shared by the society, or by the profession/tradition the person belongs to (or lives near it): attested for the group;
 *  - 'individual' the record is one named person's own experience or work: it says nothing about what a typical member of the profession knew;
 *  - 'none'       the knowledge belonged to a profession or tradition this person is not assumed to share.
 * Whether the group's knowledge reached THIS person is always a modelled step, so it is reported as "attested for the group", never as "this person knew".
 */
export type Access = 'group' | 'individual' | 'none'
export function claimAccess(c: Claim, role: RoleId, near: boolean): Access {
  switch (c.attribution) {
    case 'community_accessible': return 'group'
    case 'profession_accessible': return (role !== 'commoner' && role !== 'traveller') || near ? 'group' : 'none'
    case 'collective_tradition': return role === 'official' || role === 'scholar' || near ? 'group' : 'none'
    case 'personally_experienced': case 'personally_documented': return 'individual'
    default: return 'none'
  }
}
/** Convenience for callers that only need the yes/no of group-level access. */
export const claimAccessible = (c: Claim, role: RoleId, near: boolean) => claimAccess(c, role, near) === 'group'

// ---- the observer ----------------------------------------------------------------------------------------------------------------------------------
export interface Observer {
  epoch?: Settlement['epochs'][number]
  channels: Settlement['channels']
  horizon: ModernHorizon | null
  access: AccessScenario
  id: string; zone: Zone; role: RoleId; evidence: Evidence; year: number
  perspective: Perspective
  resolution: Resolution
  /** Regions the figure stands in (or, without a position, the society's regions) and the regions within its reach, nearest first. */
  homeAreas: string[]; adjacentAreas: string[]; networks: Network[]
  /** Perspectives whose documented claims were considered (role's own first, then the society's). */
  documentedFrom: string[]
  /** documented = attested for the society or group; probable / hypothetical = modelled; individualOnly = recorded for one named person only; withheld = a profession or tradition this person is not assumed to share. */
  counts: { documented: number; inferred: number; probable: number; hypothetical: number; withheld: number; individualOnly: number }
  withheldIds: string[]
  individualIds: string[]
  /** How much weight the whole reconstruction deserves (never "high"): low for generic regional models, higher for a core zone with documented records. */
  reliability: 'low' | 'medium' | 'higher'
  /** Whether the estimate depends on where the figure stands (false: a general picture of the society, e.g. a society chosen in compare mode). */
  positionBased: boolean
  pos?: Pos
  /** Order-of-magnitude reach (km) of a person of this way of life and role: a heuristic scale, not a historical boundary. */
  reachKm: number
  bands: { near: string[]; region: string[] }
  /** General survey works on the region and period: background reading, not evidence for any single estimate. */
  backgroundRefs: string[]
  /** Exchange-network members that were skipped because the area was not yet settled or not yet part of the network in this year. */
  networkContacts: { networkId: string; area: string; contact: Contact }[]
}

const BASIS: Record<ReconRing, string[]> = { information: ['communication'], home: ['settlement', 'archaeology'], adjacent: ['contact', 'migration'], network: ['trade', 'transport'], network_extended: ['trade', 'communication'], society: ['documented_society'], individual: ['documented_individual'] }

/** Modelled estimates carry no first-attestation date and no citation: nothing in a source says this person knew this place. The date field is a placeholder; see attestationDate(). */
function synthClaim(zone: Zone, pid: string, featureId: string, tier: ReconTier, ring: ReconRing, role: RoleId, year: number, extra: { networkId?: string; distanceKm?: number; contact?: Contact } = {}): Claim {
  return {
    id: `recon:${zone.id}:${featureId}:${role}`, perspectiveId: pid, featureId, knowledgeType: ring === 'home' || ring === 'adjacent' ? 'indirect_report' : 'mentioned',
    earliestPossibleYear: null, latestPossibleYear: null, firstDocumentedYear: Math.max(zone.from, -3000), validUntilYear: null,
    confidence: 'uncertain', evidenceType: 'reasoned_inference', evidenceBasis: 'plausible_estimate', coverage: 'partial',
    citations: [], sourceIds: [],
    historicalName: null, description: msg('localEstimate', { tier: msg(tier === 'probable' ? 'fgTierProbable' : 'fgTierHypothetical'), place: txt(zone.name, dataLocale()), year: formatYear(year) }), howKnown: null,
    geometryId: null, isReconstruction: true, interpretationNotes: zone.note ?? null, supersedes: [], transmissionId: null, reviewStatus: 'draft',
    evidenceYear: year, retrospective: false, lastAttestedYear: null, persistence: 'assumed_continuous', endKind: null,
    attribution: 'community_accessible', subgroup: null, dimensions: ring === 'home' || ring === 'adjacent' ? ['existence', 'location'] : ['existence'], verification: { level: 'unreviewed' },
    recon: { tier, ring, zoneId: zone.id, role, networkId: extra.networkId, basisKinds: BASIS[ring], distanceKm: extra.distanceKm, contact: extra.contact },
  }
}
function synthFeature(claim: Claim, tier: ReconTier, pid: string): ResolvedFeature {
  const view: ClaimView = { claim, state: 'reconstructed', via: 'own', viaPerspectiveId: pid, attribution: claim.attribution, continuityAssumedSince: null }
  return { featureId: claim.featureId, cls: claim.knowledgeType === 'indirect_report' ? 'indirect' : 'mentioned', status: 'reconstructed', tier, via: 'own', primary: view, claims: [view], multiple: false, conflict: false, contributors: [pid], dimensions: claim.dimensions }
}
/** The date a claim was first attested; null for a modelled estimate, which has none (its date field is only a placeholder). */
export const attestationDate = (c: Claim): number | null => (c.isReconstruction ? null : c.firstDocumentedYear)

export function perspectiveFor(zone: Zone, S: Settlement, lang: Lang | string): Perspective {
  const area = zone.generic ? areaOf(S, zone.areaIds[0]) : undefined
  const name = txt(zone.name, lang)
  return { id: localIdOf(zone.id), type: 'community', name, shortName: area ? txt(area.name, lang) : name, existsFrom: zone.from, existsTo: zone.to,
    existenceNote: zone.note ?? '', description: name }
}

const lowerTier = (t: ReconTier): ReconTier => (t === 'probable' ? 'hypothetical' : t)
export function buildObserver(ctx: LocalCtx, zone: Zone, year: number, role: RoleId, evidence: Evidence, lang: Lang | string, pos?: Pos): Observer {
  const { index, S } = ctx
  const pid = localIdOf(zone.id), perspective = perspectiveFor(zone, S, lang)
  const epoch = S.epochs.find(e => activeAt(e, year))
  const access = ctx.access ?? 'baseline'
  const R = epoch ? epoch.km * ROLE_REACH_FACTOR[role] : reachKm(zone.economy, role)
  const positional = !!pos
  const [h, adj, nc, ne] = ROLE_REACH[role]
  // 1. Where the person can reach. With a position: each settled area by its distance from the figure (0 = the figure stands in it); without: the society's own regions and their neighbours.
  const dist = new Map<string, number>(), bands = { near: [] as string[], region: [] as string[] }
  let homeAreas: string[], adjacentAreas: string[]
  if (pos) {
    for (const a of S.areas) if (areaSettledAt(a, year)) { const d = distanceToRingKm(pos, a.polygon, a.bbox); if (d <= R * REGION_FACTOR) dist.set(a.id, d) }
    const sorted = [...dist.entries()].sort((x, y) => x[1] - y[1] || x[0].localeCompare(y[0]))
    homeAreas = sorted.filter(([, d]) => d === 0).map(([id]) => id)
    if (!homeAreas.length) homeAreas = zone.areaIds.filter((a) => areaSettledAt(areaOf(S, a), year)).slice(0, 1)
    adjacentAreas = sorted.filter(([id]) => !homeAreas.includes(id)).map(([id]) => id)
    for (const [id, d] of dist) (bandOf(d, R) === 'near' ? bands.near : bands.region).push(id)
  } else {
    homeAreas = zone.areaIds.filter((a) => areaSettledAt(areaOf(S, a), year))
    adjacentAreas = [...new Set(zone.areaIds.flatMap((a) => areaOf(S, a)?.adjacent ?? []))].filter((a) => !zone.areaIds.includes(a) && areaSettledAt(areaOf(S, a), year))
    bands.near = homeAreas; bands.region = adjacentAreas
  }
  // 2. Exchange networks: the person takes part only if a member area that is already settled and already linked lies within reach (or is the society's own region).
  const memberIn = (n: Network, a: string) => (positional ? dist.has(a) && bandOf(dist.get(a)!, R) === 'near' : homeAreas.includes(a))
  // The two Plains links have an origin. An extended endpoint in Europe,
  // or a neighbouring colonial society, cannot join by proximity alone.
  const originates = (n: Network) => {
    if (n.id === 'northern-plains-fur-trade') return homeAreas.includes('northern-plains')
    if (n.id === 'southern-plains-spanish-trade') return homeAreas.includes('southern-plains')
    return true
  }
  const channels = evidence === 'attested' ? [] : S.channels.filter(c =>
    inContactRange(c,pos) && activeAt(c,year) && (c.international || c.zones?.includes(zone.id) || c.areas?.some(a => zone.areaIds.includes(a))))
  const networks = S.networks.filter(n => activeAt(n, year) && originates(n))
    .map(n => networkInRange(n, m => memberActive(S, n, m, year) && memberIn(n, m.area)))
    .filter(n => n.core.length > 0 && [...n.core, ...n.extended].some(m => memberActive(S, n, m, year) && memberIn(n, m.area)))
  // Continental awareness is terminal. It never grants access to a network, a society or a record.
  const horizon = evidence === 'reconstruction' ? modernHorizon(zone, year, role, access, channels) : null
  const nearAreas = [...new Set([...bands.near, ...bands.region, ...(role === 'merchant' ? networks.flatMap((n) => n.core.filter((m) => memberActive(S, n, m, year)).map((m) => m.area)) : [])])]
  const nearRings = nearAreas.map((a) => areaOf(S, a)!.polygon)
  const features = new Map<string, ResolvedFeature>()
  const withheldIds: string[] = [], individualIds: string[] = [], documentedFrom: string[] = []
  let documented = 0, inferred = 0
  // 3. Documented knowledge: the role's own perspective (e.g. medieval peasants, pochteca) first, then the society's. Kept only as far as it is attested for a group the person belongs to.
  const sources = [zone.roleDocumented?.[role], zone.documentedPerspectiveId].filter((x, i, a): x is string => !!x && a.indexOf(x) === i)
  for (const sid of sources) {
    const p = index.perspectives.get(sid)
    if (!p || p.type === 'individual' || !perspectiveExistsAt(p, year, index.atlas)) continue
    const res = resolveKnowledge(index, sid, year, { filterViews: (views) => {
      // Decide access before ranking claims for the same place. A traveller's
      // account must neither suppress the group's record nor slip into it.
      const eligible = views.filter(v => {
        if (evidence === 'attested' && (v.state !== 'active' || v.claim.evidenceBasis !== 'direct_evidence')) return false
        const c = v.claim, fid = c.featureId
        if (c.knowledgeType === 'documented_unknown') return false
        const acc = claimAccess(c, role, featureNear(ctx, fid, nearRings))
        if (acc === 'group') return true
        const list = acc === 'individual' ? individualIds : withheldIds
        if (!features.has(fid) && !list.includes(fid)) list.push(fid)
        return false
      })
      return eligible
    } })
    if (!res.exists) continue
    documentedFrom.push(sid)
    for (const [fid, f] of res.features) {
      if (features.has(fid) || (f.status !== 'documented' && (evidence === 'attested' || f.status !== 'inferred'))) continue
      const basis = f.primary.claim.evidenceBasis
      // A scholarly generalisation or an editorial estimate may be cited,
      // but is not direct evidence that a local person possessed the knowledge.
      if (basis === 'plausible_estimate' || basis === 'unknown') {
        if (evidence === 'reconstruction') {
          const c = synthClaim(zone, pid, fid, 'hypothetical', 'society', role, year)
          c.recon!.contextClaim = f.primary.claim.id
          features.set(fid, synthFeature(c, 'hypothetical', pid))
        }
      } else {
        const indirect = f.status === 'inferred' || basis === 'scholarly_generalization'
        features.set(fid, indirect ? { ...f, status: 'inferred' } : f)
        if (indirect) inferred++
        else documented++
      }
    }
  }
  for (const list of [individualIds, withheldIds]) {
    for (let i = list.length - 1; i >= 0; i--) if (features.has(list[i])) list.splice(i, 1)
  }
  const networkContacts: Observer['networkContacts'] = []
  let probable = 0, hypothetical = 0
  if (evidence === 'reconstruction') {
    type Put = { tier: ReconTier; ring: ReconRing; networkId?: string; contact?: Contact; d?: number }
    const put = (areaId: string, o: Put) => {
      const fid = areaFeatureId(areaId), cur = features.get(fid)
      let tier = o.tier
      if (o.contact === 'hypothetical') tier = 'hypothetical' // a merely possible contact never gives more than a hypothesis
      if (cur) {
        if (cur.status !== 'reconstructed') return
        const diff = TIER_RANK[cur.tier ?? 'hypothetical'] - TIER_RANK[tier]
        // A dated contact explains a tie better than a generic network.
        // A local estimate takes priority for the observer's own area.
        if (diff < 0 || (diff === 0 && o.ring !== 'information' && o.ring !== 'home')) return
      }
      features.set(fid, synthFeature(synthClaim(zone, pid, fid, tier, o.ring, role, year, { networkId: o.networkId, distanceKm: o.d != null ? Math.round(o.d) : undefined, contact: o.contact }), tier, pid))
    }
    // Weakest first, so a stronger ring replaces a weaker one for the same area.
    for (const n of networks) {
      if (ne) for (const m of n.extended) if (memberActive(S, n, m, year)) { put(m.area, { tier: ne, ring: 'network_extended', networkId: n.id, contact: m.contact }); networkContacts.push({ networkId: n.id, area: m.area, contact: m.contact }) }
      if (nc) for (const m of n.core) if (memberActive(S, n, m, year)) { put(m.area, { tier: nc, ring: 'network', networkId: n.id, contact: m.contact }); networkContacts.push({ networkId: n.id, area: m.area, contact: m.contact }) }
    }
    // A communication link supports a hypothesis about a destination only.
    // Access to media is never sufficient to promote this to a record.
    for (const c of channels) {
      const tier = informationTier(c, role, access)
      if (tier) for (const a of c.targets) if (!isHorizon(a) && areaSettledAt(areaOf(S,a),year))
        put(a, { tier, ring: 'information' })
    }
    for (const a of horizon?.areas ?? []) put(a.id, { tier: a.tier, ring: 'information' })
    // Areas around the person, graded by distance: close by = first-hand (a vast area counts one step lower: only part of it lies within reach), within three times that = hearsay, kinship, exchange.
    for (const a of adjacentAreas.slice().reverse()) {
      const d = dist.get(a)
      if (positional) {
        const band: Band = bandOf(d ?? Infinity, R), base = band === 'near' ? h : adj
        if (!base) continue
        put(a, { tier: band === 'near' && extentKm(areaOf(S, a)!.bbox) > R * VAST_FACTOR ? lowerTier(base) : base, ring: 'adjacent', d })
      } else if (adj) put(a, { tier: adj, ring: 'adjacent' })
    }
    if (h) for (const a of homeAreas) put(a, { tier: positional && extentKm(areaOf(S, a)!.bbox) > R * VAST_FACTOR ? lowerTier(h) : h, ring: 'home', d: positional ? 0 : undefined })
    // Documented knowledge of the society that this role is not assumed to hold, and what is recorded for one named person only, is offered as a hypothesis, labelled as such.
    for (const fid of withheldIds) if (!features.has(fid)) features.set(fid, synthFeature(synthClaim(zone, pid, fid, 'hypothetical', 'society', role, year), 'hypothetical', pid))
    for (const fid of individualIds) if (!features.has(fid)) features.set(fid, synthFeature(synthClaim(zone, pid, fid, 'hypothetical', 'individual', role, year), 'hypothetical', pid))
    for (const f of features.values()) if (f.status === 'reconstructed') (f.tier === 'probable' ? probable++ : hypothetical++)
  }
  const reliability: Observer['reliability'] = zone.generic || zone.certainty === 'uncertain' ? 'low' : zone.certainty === 'core' && documentedFrom.length ? 'higher' : 'medium'
  return { epoch, channels, horizon, access, id: pid, zone, role, evidence, year, perspective, resolution: { perspectiveId: pid, year, exists: true, features }, homeAreas, adjacentAreas, networks, documentedFrom,
    counts: { documented, inferred, probable, hypothetical, withheld: withheldIds.length, individualOnly: individualIds.length }, withheldIds, individualIds, reliability,
    positionBased: positional, pos, reachKm: R, bands, backgroundRefs: [...new Set([...zone.refs, ...(evidence === 'reconstruction' ? networks.flatMap((n) => n.refs) : [])])], networkContacts }
}

/** Observer for a stored local id such as `local:<zoneId>` (compare mode and shared links). Null when the zone does not exist or is not modelled in that year. */
export function observerFromId(ctx: LocalCtx, id: string, year: number, role: RoleId, evidence: Evidence, lang: Lang | string, pos?: Pos): Observer | null {
  if (!isLocalId(id)) return null
  const zone = zoneOf(ctx.S, zoneIdOf(id))
  return zone && activeAt(zone, year) ? buildObserver(ctx, zone, year, role, evidence, lang, pos) : null
}

/** Years at which the picture for people of this zone changes (zone ends, network and member start and end, claim starts of the documented perspectives): timeline stepping. */
export function observerChangeYears(ctx: LocalCtx, zone: Zone, pos?: Pos, role?: RoleId, evidence: Evidence = 'reconstruction'): number[] {
  const next = (y: number) => (y === -1 ? 1 : y + 1)
  const ys = new Set<number>([zone.from, next(zone.to)])
  const access = ctx.access ?? 'baseline'
  const personal = role ? [zone.roleDocumented?.[role]] : Object.values(zone.roleDocumented ?? {})
  for (const pid of [zone.documentedPerspectiveId, ...personal]) if (pid) {
    for (const y of changeYears(ctx.index, pid)) ys.add(y)
  }
  if (evidence === 'reconstruction') {
    for (const e of ctx.S.epochs) ys.add(e.from)
    for (const y of modernChangeYears(zone, role, access)) ys.add(y)
    for (const c of ctx.S.channels) {
      if (!inContactRange(c,pos) || access === 'restricted' || (role && !informationTier(c,role,access))) continue
      if (c.international || c.zones?.includes(zone.id) || c.areas?.some(a => zone.areaIds.includes(a))) {
        ys.add(c.from); ys.add(next(c.to))
      }
    }
    for (const n of ctx.S.networks) {
      const mine = [...n.core, ...n.extended]
      if (!zone.areaIds.some((a) => mine.some((m) => m.area === a))) continue
      ys.add(n.from); ys.add(next(n.to))
      const segment = networkInRange(n, m => zone.areaIds.includes(m.area))
      for (const m of [...segment.core, ...segment.extended]) {
        if (m.from != null) ys.add(m.from)
        if (m.to != null) ys.add(next(m.to))
      }
    }
    for (const a of ctx.S.areas) {
      if (zone.areaIds.some(z => areaOf(ctx.S, z)?.adjacent.includes(a.id))) {
        for (const ph of a.phases) ys.add(ph.from)
      }
    }
  }
  return [...ys].filter((y) => y >= zone.from && y <= zone.to && y !== 0).sort((a, b) => a - b)
}
