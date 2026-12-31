// Layers 2 and 3 of the local-perspective model, combined for one observer: a person of a given society, at a given place, in a given year, with a role.
//  - documented: claims the atlas holds for the society (or for the role's own perspective), kept only where a person of that role could have held them;
//  - reconstructed (probable / hypothetical): a transparent model from settlement, neighbours, exchange networks and, once the source of the knowledge has
//    ended, from living memory and written records (src/lib/knowledge, docs/KNOWLEDGE_DIFFUSION.md). Never a documented fact, never counted as coverage.
// Everything is deterministic; there are no travellers here (individuals are never local) and no invented citations: the references of a reconstructed
// entry are the general works named in data/settlement/zones.json, and the entry says that it is a model.
import { resolveKnowledge, perspectiveExistsAt, changeYears, type Index, type ReconTier, type Resolution, type ResolvedFeature, type ClaimView } from './resolve'
import type { Claim, Perspective, ReconBasis, ReconRing } from './types'
import { activeAt, areaOf, areaSettledAt, candidatesAt, inAnyRing, memberActive, txt, zoneOf, type Contact, type NetMember, type Network, type Settlement, type Ring, type Zone, type Pos } from './settlement'
import { ROLE_REACH_FACTOR, REGION_FACTOR, VAST_FACTOR, bandOf, distanceToRingKm, extentKm, hearsayKm, reachKm, type Band } from './reach'
import type { RoleId } from './roles'
import { inContactRange, networkInRange } from './contacts'
import * as classic from './classicHorizon'
import { isHorizon, modernChangeYears, modernHorizon, type ModernHorizon } from './modern'
import { addYears, yearsBetween } from './years'
import { MODEL, type KnowledgeModel } from './knowledge/model'
import { networkEnds, networkReach, networkStarts, reachedTier, type Reached } from './knowledge/graph'
import { neighboursOf, overSea, withinReach } from './knowledge/neighbours'
import { lineage, type Forebear, type Lineage } from './knowledge/lineage'
import { localWitnesses, recentReports, reportEnds, witnessTransition } from './knowledge/witness'
import { remember, type Retained, type Suppressed } from './knowledge/memory'
import { atSite, checkedPassage, endsAfter, held, heldFeatures, membershipsOf, recordChangeYears, recordEnds, type HeldFeature } from './knowledge/records'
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
  return c.roles[role] ?? (!c.event && !c.nameOnly && access === 'connected' ? 'hypothetical' : null)
}
export interface LocalCtx {
  /** The UI sets this for all links without kd=1. Research clients evaluate diffusion by default. */
  classic?: boolean
  access?: AccessScenario; index: Index; S: Settlement; geometry: GeoJSON.FeatureCollection
  /** Replaces the bundled knowledge model: isolated tests and the sensitivity analysis. */
  model?: KnowledgeModel }
const modelOf = (ctx: LocalCtx) => ctx.model ?? MODEL

/**
 * How far a role's knowledge reaches, as modelled. [within reach, hearsay from next door, direct partners in an exchange network, wider reach of a network].
 * Dated information channels supplement this table (docs/LOCAL_PERSPECTIVE.md): an ordinary inhabitant knows their own land well and the neighbours only by hearsay,
 * and never "the world along a trade route" just because a route existed. Only merchants are assumed to know the nearer links of a network they took part in.
 */
type Tier = ReconTier | null
export const ROLE_REACH: Record<RoleId, [Tier, Tier, Tier, Tier]> = {
  commoner: ['probable', 'hypothetical', null, null],
  merchant: ['probable', 'hypothetical', 'probable', 'hypothetical'],
  // Mobility alone implies neither membership nor a distant trading partner.
  traveller: ['probable', 'hypothetical', null, null],
  official: ['probable', 'hypothetical', 'hypothetical', null],
  scholar: ['probable', 'hypothetical', 'hypothetical', null],
}
/** People whose work moved them about inside their own society: its nearer areas count as known, not as hearsay. */
const MOVES_WITHIN_SOCIETY = new Set<RoleId>(['merchant', 'traveller', 'official'])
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
export function featureNear(ctx: LocalCtx, featureId: string, rings: Ring[]): boolean {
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
  homeAreas: string[]; adjacentAreas: string[]
  /** Exchange networks the place takes part in, cut down to the members somebody here could deal with or hear of. */
  networks: Network[]
  /** Perspectives whose documented claims were considered (role's own first, then the society's). */
  documentedFrom: string[]
  /** documented = attested for the society or group; probable / hypothetical = modelled; individualOnly = recorded for one named person only; withheld = a profession or tradition this person is not assumed to share.
   *  remembered and recorded are the modelled entries that rest on living memory and on a text, map or tradition. */
  counts: { documented: number; inferred: number; probable: number; hypothetical: number; withheld: number; individualOnly: number; remembered: number; recorded: number }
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
  /** Members of exchange networks this role could deal with (one leg) or hear of (through an intermediary). */
  networkContacts: { networkId: string; area: string; contact: Contact; path: string[] }[]
  /** Societies whose living memory these people share, and where the walk back in time stops. Null in "attested" mode. */
  lineage: Lineage | null
  /** What is only remembered, what a record supplies, and what a documented loss keeps off the map. */
  remembered: Map<string, Retained>
  recorded: Map<string, HeldFeature>
  suppressed: Suppressed[]
}

const BASIS: Record<ReconRing, string[]> = { information: ['communication'], origin: ['migration'], home: ['settlement', 'archaeology'], adjacent: ['contact', 'migration'], network: ['trade', 'transport'], network_extended: ['trade', 'communication'], society: ['documented_society'], individual: ['documented_individual'],
  memory: ['living_memory'], record: ['written_or_told_record'] }

/** Modelled estimates carry no first-attestation date and no citation: nothing in a source says this person knew this place. The date field is a placeholder; see attestationDate(). */
function synthClaim(zone: Zone, pid: string, featureId: string, tier: ReconTier, ring: ReconRing, role: RoleId, year: number, extra: Partial<ReconBasis> = {}, held?: Claim): Claim {
  const near = ring === 'home' || ring === 'adjacent'
  return {
    id: `recon:${zone.id}:${featureId}:${role}`, perspectiveId: pid, featureId,
    // A mistaken or legendary idea stays one when it is only remembered.
    knowledgeType: held?.knowledgeType === 'misconception' || held?.knowledgeType === 'legendary' ? held.knowledgeType : near ? 'indirect_report' : 'mentioned',
    earliestPossibleYear: null, latestPossibleYear: null, firstDocumentedYear: Math.max(zone.from, -3000), validUntilYear: null,
    confidence: 'uncertain', evidenceType: 'reasoned_inference', evidenceBasis: 'plausible_estimate', coverage: 'partial',
    citations: [], sourceIds: [],
    historicalName: null, description: msg('localEstimate', { tier: msg(tier === 'probable' ? 'fgTierProbable' : 'fgTierHypothetical'), place: txt(zone.name, dataLocale()), year: formatYear(year) }), howKnown: null,
    geometryId: null, isReconstruction: true, interpretationNotes: zone.note ?? null, supersedes: [], transmissionId: null, reviewStatus: 'draft',
    evidenceYear: year, retrospective: false, lastAttestedYear: null, persistence: 'assumed_continuous', endKind: null,
    attribution: 'community_accessible', subgroup: null, dimensions: near ? ['existence', 'location'] : ['existence'], verification: { level: 'unreviewed' },
    recon: { tier, ring, zoneId: zone.id, role, basisKinds: BASIS[ring], ...extra },
  }
}
function synthFeature(claim: Claim, tier: ReconTier, pid: string): ResolvedFeature {
  const view: ClaimView = { claim, state: 'reconstructed', via: 'own', viaPerspectiveId: pid, attribution: claim.attribution, continuityAssumedSince: null }
  return { featureId: claim.featureId, cls: claim.knowledgeType === 'indirect_report' ? 'indirect' : claim.knowledgeType as ResolvedFeature['cls'], status: 'reconstructed', tier, via: 'own', primary: view, claims: [view], multiple: false, conflict: false, contributors: [pid], dimensions: claim.dimensions }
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
/** Does an estimate of this strength say more than what is there already? Documented knowledge always stays. */
const outranks = (tier: ReconTier, cur?: ResolvedFeature) => !cur || (cur.status === 'reconstructed' && TIER_RANK[tier] < TIER_RANK[cur.tier ?? 'hypothetical'])

// ---- first-hand view -------------------------------------------------------------------------------------------------------------------------------
/** What people of this society and role could have at first hand in this very year: their records, their surroundings, their trade and their news. */
interface View {
  epoch?: Settlement['epochs'][number]; reachKm: number; channels: Settlement['channels']; horizon: ModernHorizon | null
  homeAreas: string[]; adjacentAreas: string[]; bands: Observer['bands']; networks: Network[]; networkContacts: Observer['networkContacts']
  features: Map<string, ResolvedFeature>; withheldIds: string[]; individualIds: string[]; documentedFrom: string[]; documented: number; inferred: number
}
// A timeline drag reuses one place for many years, and living memory asks for several years of that place. Only the most recent place is kept, never a trail of locations.
interface Distances { lon: number; lat: number; outline: Map<string, number>; land: Map<string, number> }
const lastDistances = new WeakMap<Settlement, Distances>()
function distancesAt(S: Settlement, pos: Pos): Distances {
  let last = lastDistances.get(S)
  if (!last || last.lon !== pos.lon || last.lat !== pos.lat)
    lastDistances.set(S, last = { lon: pos.lon, lat: pos.lat, outline: new Map(S.areas.map(a => [a.id, distanceToRingKm(pos, a.polygon, a.bbox)])), land: new Map() })
  return last
}
/** Distance to the rough outline of every area. It is 0 where the figure stands, and it is what documented records are filtered by. */
const distancesFrom = (S: Settlement, pos: Pos) => distancesAt(S, pos).outline
const shapes = new WeakMap<GeoJSON.FeatureCollection, Map<string, Ring[]>>()
function landRings(fc: GeoJSON.FeatureCollection, areaId: string): Ring[] {
  let m = shapes.get(fc)
  if (!m) shapes.set(fc, m = new Map(fc.features.flatMap(f => {
    const id = String(f.id ?? f.properties?.id ?? ''), g = f.geometry
    if (!isAreaFeature(id) || (g?.type !== 'Polygon' && g?.type !== 'MultiPolygon')) return []
    // A cartographic correction must not silently change the distance model.
    const rings = (f as GeoJSON.Feature & {modelRings?: Ring[]}).modelRings
      ?? (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => p[0] as Ring)
    return [[id.slice('area-'.length), rings] as const]
  })))
  return m.get(areaId) ?? []
}
/** Distance to the land of the model area before display-only clipping. The rough outline also covers sea: that of New Guinea comes within sight of Arnhem Land. */
function landKm(ctx: LocalCtx, pos: Pos, areaId: string): number {
  const { outline, land } = distancesAt(ctx.S, pos), rough = outline.get(areaId)!
  if (!rough) return 0
  let d = land.get(areaId)
  if (d === undefined) {
    const rings = landRings(ctx.geometry, areaId)
    land.set(areaId, d = rings.length ? Math.min(...rings.map(r => distanceToRingKm(pos, r))) : rough)
  }
  return d
}
const lastViews = new WeakMap<Index, { S: Settlement; model: KnowledgeModel; pos?: Pos; views: Map<string, View> }>()
function firstHandAt(ctx: LocalCtx, zone: Zone, year: number, role: RoleId, pos?: Pos): View {
  const model = modelOf(ctx), last = lastViews.get(ctx.index)
  const same = last && last.S === ctx.S && last.model === model && last.pos?.lon === pos?.lon && last.pos?.lat === pos?.lat && last.views.size < 500
  const views = same ? last.views : new Map<string, View>()
  if (!same) lastViews.set(ctx.index, { S: ctx.S, model, pos, views })
  const key = `${!!ctx.classic}|${zone.id}|${year}|${role}|${ctx.access ?? 'baseline'}`, hit = views.get(key)
  if (hit) return hit
  const view = firstHand(ctx, zone, year, role, 'reconstruction', pos)
  views.set(key, view)
  return view
}

/** Channels of the settlement data and the communication centres of the knowledge model work alike: a place, a society, dates, roles and targets. */
const allChannels = (ctx: LocalCtx) => [...ctx.S.channels, ...modelOf(ctx).hubs]
const concerns = (c: Settlement['channels'][number], zone: Zone) => !!(c.international || c.zones?.includes(zone.id) || c.areas?.some(a => zone.areaIds.includes(a)))
/** Where people of a place meet a network: in their own area, or, when no member area is their own, across the edge of one within easy reach. */
function networkEntry(model: KnowledgeModel, n: Network, homeAreas: string[], near: (area: string) => boolean): Map<string, 0 | 1> {
  // Some networks have an origin: an endpoint overseas or a neighbouring colony does not join by being close to a member.
  const origins = model.legs[n.id]?.origins, members = [...n.core, ...n.extended].map(m => m.area)
  const own = members.filter(a => homeAreas.includes(a) && (!origins || origins.includes(a)))
  if (own.length || origins || members.some(a => homeAreas.includes(a))) return new Map(own.map(a => [a, 0]))
  return new Map(members.filter(near).map(a => [a, 1]))
}
/** Core regions of the networks a merchant's home belongs to. Documented records about them concern the merchant (claimAccess), however far the estimate reaches. */
// These eligibility rules predate diffusion. Editing a graph cannot grant access to a group record.
const documentOrigin: Record<string, string> = { 'northern-plains-fur-trade': 'northern-plains', 'southern-plains-spanish-trade': 'southern-plains' }
const tradeRegions = (ctx: LocalCtx, year: number, homeAreas: string[], near: (area: string) => boolean): string[] =>
  ctx.S.networks.filter(n => activeAt(n, year) && (!documentOrigin[n.id] || homeAreas.includes(documentOrigin[n.id]))).flatMap(n => {
    const joins = (m: NetMember) => memberActive(ctx.S, n, m, year) && near(m.area), { core, extended } = networkInRange(n, joins)
    return [...core, ...extended].some(joins) ? core.filter(m => memberActive(ctx.S, n, m, year)).map(m => m.area) : []
  })
/** The coarse outlines overlap: Dover lies inside the rectangle drawn for Gaul. People belong to the areas of their own society when they stand in one. */
const ownAreas = (zone: Zone, here: string[]) => { const own = here.filter(a => zone.areaIds.includes(a)); return own.length ? own : here }

function firstHand(ctx: LocalCtx, zone: Zone, year: number, role: RoleId, evidence: Evidence, pos?: Pos): View {
  const { index, S } = ctx, model = modelOf(ctx)
  const pid = localIdOf(zone.id)
  const epoch = S.epochs.find(e => activeAt(e, year))
  const access = ctx.access ?? 'baseline'
  const positional = !!pos
  const [h, adj, nc, ne] = ROLE_REACH[role], strict = evidence === 'attested'
  // The regional model of the modern era has no way of life of its own. Its people travel at least as far as the last society the atlas describes here.
  const former = epoch && (pos ? candidatesAt(S, pos, addYears(S.epochs[0].from, -1))[0]?.economy : areaOf(S, zone.areaIds[0])?.phases.filter(p => p.to < S.epochs[0].from).at(-1)?.economy)
  const R = epoch ? Math.max(epoch.km * ROLE_REACH_FACTOR[role], former ? reachKm(former, role) : 0) : reachKm(zone.economy, role)
  // 1. Where the person can reach. With a position: each settled area by its distance from the figure (0 = the figure stands in it); without: the society's own regions and their neighbours.
  const dist = new Map<string, number>(), away = new Map<string, number>(), bands = { near: [] as string[], region: [] as string[] }
  let homeAreas: string[], adjacentAreas: string[]
  /** Regions near enough for a documented record about them to concern this person (claimAccess). Unlike the estimate it only looks at the distance. */
  let around: string[]
  if (pos) {
    const km = distancesFrom(S, pos)
    for (const a of S.areas) if (areaSettledAt(a, year)) { const d = km.get(a.id)!; if (d <= R * REGION_FACTOR) dist.set(a.id, d) }
    homeAreas = [...dist].filter(([, d]) => d === 0).map(([id]) => id).sort((x, y) => x.localeCompare(y))
    if (!homeAreas.length) homeAreas = zone.areaIds.filter((a) => areaSettledAt(areaOf(S, a), year)).slice(0, 1)
    around = [...dist.keys()]
    if (strict) {
      adjacentAreas = []
    } else {
      const next = neighboursOf(S, model)
      const hearsay = hearsayKm(R, role)
      for (const [id, d] of dist) if (d <= hearsay) away.set(id, landKm(ctx, pos, id))
      const sorted = [...away].sort((x, y) => x[1] - y[1] || x[0].localeCompare(y[0]))
      // Since 1801 anybody might go on board a ship, before that only people who lived from the sea.
      bands.near = withinReach(S, model, homeAreas, sorted.filter(([, d]) => bandOf(d, R) === 'near').map(([id]) => id), !!epoch || zone.economy === 'maritime')
      // Beyond their own reach people only heard of an area that somebody next door to them lived in, or that belonged to their own society. A distance is not a mechanism.
      const within = [...new Set([...homeAreas, ...bands.near])]
      const heard = (id: string) => within.includes(id) || (away.get(id)! <= hearsay && ((!zone.generic && zone.areaIds.includes(id)) || (!overSea(S, model, homeAreas, id) && within.some(a => next.get(a)?.has(id)))))
      adjacentAreas = sorted.filter(([id]) => !homeAreas.includes(id) && heard(id)).map(([id]) => id)
      for (const [id] of sorted) if (!bands.near.includes(id) && heard(id)) bands.region.push(id)
    }
  } else {
    homeAreas = zone.areaIds.filter((a) => areaSettledAt(areaOf(S, a), year))
    const beside = (of: (a: string) => Iterable<string>) => [...new Set(zone.areaIds.flatMap(a => [...of(a)]))].filter((a) => !zone.areaIds.includes(a) && areaSettledAt(areaOf(S, a), year))
    adjacentAreas = strict ? [] : beside(a => neighboursOf(S, model).get(a) ?? [])
    around = [...homeAreas, ...beside(a => areaOf(S, a)?.adjacent ?? [])]
    bands.near = homeAreas; bands.region = adjacentAreas
  }
  // 2. Exchange networks: direct partners and, one step weaker, whoever a partner could tell about (src/lib/knowledge/graph.ts).
  const channels = evidence === 'attested' ? [] : allChannels(ctx).filter(c => inContactRange(c, pos) && activeAt(c, year) && concerns(c, zone))
  const networks: Network[] = [], reached: { n: Network; list: Reached[] }[] = []
  if (!strict) for (const n of S.networks) if (activeAt(n, year)) {
    const entry = networkEntry(model, n, ownAreas(zone, homeAreas), a => positional && bands.near.includes(a))
    const list = entry.size ? networkReach(S, model, n, entry, year, ctx.classic ? 1 : undefined) : []
    if (!list.length) continue
    const listed = new Set([...entry.keys(), ...list.map(r => r.member.area)])
    networks.push({ ...n, core: n.core.filter(m => listed.has(m.area)), extended: n.extended.filter(m => listed.has(m.area)) })
    reached.push({ n, list })
  }
  // Continental awareness is terminal. It never grants access to a network, a society or a record.
  const horizon = strict ? null : ctx.classic ? classic.modernHorizon(zone,year,role,access,channels,pos,S)
    : modernHorizon(zone,year,role,access,channels,model,pos,S)
  const trade = role === 'merchant' ? tradeRegions(ctx, year, homeAreas, a => (positional ? dist.has(a) && bandOf(dist.get(a)!, R) === 'near' : homeAreas.includes(a))) : []
  const nearRings = [...new Set([...around, ...trade])].map((a) => areaOf(S, a)!.polygon)
  const features = new Map<string, ResolvedFeature>()
  const withheldIds: string[] = [], individualIds: string[] = [], documentedFrom: string[] = []
  let documented = 0, inferred = 0
  // 3. Documented knowledge: the role's own perspective (e.g. medieval peasants, pochteca) first, then the society's. Kept only as far as it is attested for a group the person belongs to.
  for (const sid of documentedPerspectives(zone, role)) {
    const p = index.perspectives.get(sid)
    if (!p || p.type === 'individual' || !perspectiveExistsAt(p, year, index.atlas)) continue
    const res = resolveKnowledge(index, sid, year, { filterViews: (views) => {
      // Decide access before ranking claims for the same place. A traveller's
      // account must neither suppress the group's record nor slip into it.
      const eligible = views.filter(v => {
        if (evidence === 'attested' && (v.state !== 'active' || v.claim.evidenceBasis !== 'direct_evidence' || !checkedPassage(v.claim))) return false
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
        if (evidence === 'reconstruction') features.set(fid, synthFeature(synthClaim(zone, pid, fid, 'hypothetical', 'society', role, year, { contextClaim: f.primary.claim.id }), 'hypothetical', pid))
      } else {
        const indirect = !checkedPassage(f.primary.claim) || f.status === 'inferred' || basis === 'scholarly_generalization'
        features.set(fid, indirect ? { ...f, status: 'inferred' } : f)
        if (indirect) inferred++
        else documented++
      }
    }
  }
  // Localised source groups. An office can attest its own publication. Everyone else is
  // a possible audience, even when the underlying atlas entry has direct textual evidence.
  for (const group of model.audiences ?? []) {
    if (group.zone !== zone.id || group.year !== year || group.role !== role || !atSite(group, pos)) continue
    const office = group.scope === 'office'
    if (!office && (strict || access === 'restricted')) continue
    const res = resolveKnowledge(index, group.perspective, year, {
      filterViews: views => views.filter(({state,claim:c}) => state === 'active' && group.claims.includes(c.id) &&
        checkedPassage(c) && c.citations.some(r => r.sourceId === group.source) &&
        ['mentioned','visited','reliable','indirect_report'].includes(c.knowledgeType) &&
        Math.max(c.firstDocumentedYear, c.evidenceYear ?? -Infinity) <= year &&
        (!office || (role === 'official' && c.attribution === 'collective_tradition' && c.evidenceBasis === 'direct_evidence' && !!c.subgroup)))
    })
    for (const [fid,f] of res.features) {
      if (features.has(fid)) continue
      if (office && f.status === 'documented') {
        features.set(fid, f)
        documented++
        if (!documentedFrom.includes(group.perspective)) documentedFrom.push(group.perspective)
      } else if (!strict) {
        const ring = group.scope === 'witness' ? 'individual' : 'society'
        features.set(fid, synthFeature(synthClaim(zone,pid,fid,'hypothetical',ring,role,year,
          { contextClaim: f.primary.claim.id, audienceId: group.id }), 'hypothetical',pid))
      }
    }
  }
  for (const list of [individualIds, withheldIds]) {
    for (let i = list.length - 1; i >= 0; i--) if (features.has(list[i])) list.splice(i, 1)
  }
  const networkContacts: Observer['networkContacts'] = []
  if (evidence === 'reconstruction') {
    const put = (areaId: string, tier: ReconTier, ring: ReconRing, extra: Partial<ReconBasis> = {}) => {
      const fid = areaFeatureId(areaId), cur = features.get(fid)
      if (cur) {
        if (cur.status !== 'reconstructed') return
        const diff = TIER_RANK[cur.tier ?? 'hypothetical'] - TIER_RANK[tier], was = cur.primary.claim.recon!.ring
        // A dated contact explains a tie better than a generic network, one's own surroundings better than a report through a trading partner.
        // A local estimate takes priority for the observer's own area.
        if (diff < 0 || (diff === 0 && ring !== 'information' && ring !== 'home' && !(ring === 'adjacent' && was === 'network_extended' && bands.near.includes(areaId)))) return
      }
      features.set(fid, synthFeature(synthClaim(zone, pid, fid, tier, ring, role, year, extra), tier, pid))
    }
    // Where the people themselves, or their neighbours in the same society, had come from.
    for (const o of homelandsOf(model, zone)) if (activeAt(o, year)) for (const a of o.areas) put(a, role === 'commoner' && o.commoner ? o.commoner : o.tier, 'origin')
    // Direct partners first, so that a tie is explained by the shorter way.
    for (const { n, list } of reached) for (const r of list.slice().sort((a, b) => a.legs - b.legs)) {
      const tier = reachedTier(r, nc, ne)
      if (!tier) continue
      put(r.member.area, tier, r.legs > 1 || !r.core ? 'network_extended' : 'network', { networkId: n.id, contact: r.contact, path: r.path, legs: r.legs, legIndices: r.legIndices, recalledFrom: r.recalledFrom })
      networkContacts.push({ networkId: n.id, area: r.member.area, contact: r.contact, path: r.path })
    }
    // A communication link supports a hypothesis about a destination only.
    // Access to media is never sufficient to promote this to a record.
    for (const c of channels) {
      const tier = informationTier(c, role, access)
      if (tier) for (const a of c.targets) if (!isHorizon(a) && areaSettledAt(areaOf(S,a),year)) put(a, tier, 'information')
    }
    for (const a of horizon?.areas ?? []) put(a.id, a.tier, 'information')
    // Areas around the person: close by = first-hand (a vast area counts one step lower: only part of it lies within reach), next door to that = hearsay.
    // Inside their own society people on the move heard of its other areas without an intermediary.
    const outer = (a: string) => (adj && MOVES_WITHIN_SOCIETY.has(role) && !zone.generic && zone.areaIds.includes(a) ? h : adj)
    for (const a of adjacentAreas.slice().reverse()) {
      const d = away.get(a)
      if (positional) {
        const band: Band = bandOf(d ?? Infinity, R), base = band === 'near' ? h : outer(a)
        if (!base) continue
        put(a, band === 'near' && extentKm(areaOf(S, a)!.bbox) > R * VAST_FACTOR ? lowerTier(base) : base, 'adjacent', { distanceKm: d != null ? Math.round(d) : undefined })
      } else if (adj) put(a, adj, 'adjacent')
    }
    if (h) for (const a of homeAreas) put(a, positional && extentKm(areaOf(S, a)!.bbox) > R * VAST_FACTOR ? lowerTier(h) : h, 'home', { distanceKm: positional ? 0 : undefined })
    // Aggregate views also inventory leads from the wider society. For a pin
    // these stay in the context list. Only an independent route, readership
    // or other eligible estimate may put the same place on the local map.
    if (!pos) for (const [ids, ring] of [[withheldIds, 'society'], [individualIds, 'individual']] as const)
      for (const fid of ids) if (!features.has(fid)) features.set(fid, synthFeature(synthClaim(zone, pid, fid, 'hypothetical', ring, role, year), 'hypothetical', pid))
  }
  return { epoch, reachKm: R, channels, horizon, homeAreas, adjacentAreas, bands, networks, networkContacts, features, withheldIds, individualIds, documentedFrom, documented, inferred }
}
const homelandsOf = (model: KnowledgeModel, zone: Zone) => model.lineages.homelands[zone.id] ?? []
const documentedPerspectives = (zone: Zone, role?: RoleId) =>
  [...new Set([...(role ? [zone.roleDocumented?.[role]] : Object.values(zone.roleDocumented ?? {})), zone.documentedPerspectiveId])].filter((x): x is string => !!x)

// ---- what outlives its source ---------------------------------------------------------------------------------------------------------------------
const nextYear = (y: number) => addYears(y, 1)
/** Last years after which something can be missing from what a society knew: ends of claims, contacts, communication centres, trade legs, immigration, records and of the society itself. */
function endsOf(ctx: LocalCtx, zone: Zone, role: RoleId | undefined, pos?: Pos): number[] {
  const { S, index } = ctx, model = modelOf(ctx), access = ctx.access ?? 'baseline', ys = new Set<number>([zone.to, ...homelandsOf(model, zone).map(h => h.to)])
  for (const pid of documentedPerspectives(zone, role)) {
    const p = index.perspectives.get(pid)
    if (!p) continue
    ys.add(p.existsTo)
    for (const c of index.claimsByPerspective.get(pid) ?? []) {
      if (c.validUntilYear != null) ys.add(c.validUntilYear)
      if (c.persistence === 'attested_period' && c.lastAttestedYear != null) ys.add(c.lastAttestedYear)
    }
  }
  if (access !== 'restricted') for (const c of allChannels(ctx))
    if (inContactRange(c, pos) && concerns(c, zone) && (!role || informationTier(c, role, access))) ys.add(c.to)
  for (const n of networksNear(ctx, zone, pos, role)) for (const y of networkEnds(S, model, n)) ys.add(y)
  if (access !== 'restricted') for (const y of recordEnds(model, readersAt(ctx, zone, pos), role, access === 'connected', pos)) ys.add(y)
  return [...ys]
}
/** What these people knew in a year: at first hand, and from records that were out of reach right afterwards, because the copy was gone or because people with
 *  other languages and customs followed them. A record without a trace is not counted. The model lends it a limited time already (recordYears). */
function lastKnown(ctx: LocalCtx, f: Forebear, year: number, role: RoleId, pos?: Pos): Map<string, ResolvedFeature> {
  const { S, index } = ctx, model = modelOf(ctx), access = ctx.access ?? 'baseline', { features, homeAreas, horizon } = firstHandAt(ctx, f.zone, year, role, pos)
  if (access === 'restricted') return features
  // A statistical opportunity is not an event somebody can retell. An unrelated
  // channel closing in the same year must never renew an old school estimate.
  const prior = horizon ? new Map(features) : features
  for (const entry of horizon?.areas ?? []) {
    const id = areaFeatureId(entry.id)
    if (prior.get(id)?.primary.claim.recon?.ring !== 'information') continue
    if (!entry.report) prior.delete(id)
    else if (entry.tier === 'probable') prior.set(id, synthFeature(synthClaim(f.zone, localIdOf(f.zone.id), id, 'hypothetical', 'information', role, year), 'hypothetical', localIdOf(f.zone.id)))
  }
  const theirLast = f.link !== 'own' && year === f.to
  const closing = held(S, model, f.zone, year, role, access === 'connected', homeAreas, pos).filter(h => h.state === 'dated' && (theirLast || endsAfter(h.copy, year)))
  if (!closing.length) return prior
  const all = new Map(prior)
  for (const [fid, r] of heldFeatures(index, S, model, closing)) if (outranks(r.tier, all.get(fid))) all.set(fid, fromRecord(f.zone, r, role, year))
  return all
}
const fromRecord = (zone: Zone, r: HeldFeature, role: RoleId, year: number) => synthFeature(synthClaim(zone, localIdOf(zone.id), r.featureId, r.tier, 'record', role, year,
  { contextClaim: r.claim?.id, record: { carrierId: r.carrier.id, copyId: r.copy.id, state: r.state } }, r.claim), r.tier, localIdOf(zone.id))
/** Areas in which the figure stands, whether settled in a given year or not. Without a position, the areas of the society. */
const areasHere = (ctx: LocalCtx, zone: Zone, pos?: Pos): string[] => {
  const here = pos ? [...distancesFrom(ctx.S, pos)].filter(([, d]) => d === 0).map(([id]) => id) : []
  return here.length ? here : zone.areaIds
}
/** Readers, listeners and congregations these people ever belonged to, with the year they joined. */
const readersAt = (ctx: LocalCtx, zone: Zone, pos?: Pos) => membershipsOf(ctx.S, modelOf(ctx), zone, zone.from, areasHere(ctx, zone, pos), pos)
/** Networks whose members lie where these people live or within their easy reach. */
function networksNear(ctx: LocalCtx, zone: Zone, pos?: Pos, role?: RoleId): Network[] {
  const km = pos && distancesFrom(ctx.S, pos), R = reachKm(zone.economy, role ?? 'merchant')
  return ctx.S.networks.filter(n => networkEntry(modelOf(ctx), n, ownAreas(zone, areasHere(ctx, zone, pos)), a => !!km && km.get(a)! <= R).size)
}

const RECORD_BEATS = new Set<ReconRing>(['memory', 'society', 'individual'])
export function buildObserver(ctx: LocalCtx, zone: Zone, year: number, role: RoleId, evidence: Evidence, lang: Lang | string, pos?: Pos): Observer {
  const { index, S } = ctx, model = modelOf(ctx)
  const pid = localIdOf(zone.id), perspective = perspectiveFor(zone, S, lang), access = ctx.access ?? 'baseline'
  const now = evidence === 'attested' ? firstHand(ctx, zone, year, role, evidence, pos) : firstHandAt(ctx, zone, year, role, pos)
  const features = new Map(now.features)
  let ancestry: Lineage | null = null, remembered = new Map<string, Retained>(), recorded = new Map<string, HeldFeature>(), suppressed: Suppressed[] = [], horizon = now.horizon
  if (evidence === 'reconstruction' && ctx.classic && pos && access !== 'restricted') {
    const missing = (id: string) => !features.has(id) && !remembered.has(id)
    const prior = (previous: Zone, last: number) => firstHandAt(ctx, previous, last, role, pos)
    for (const read of [recentReports, localWitnesses]) {
      const result = read(S, model, zone, pos, year, role, now.homeAreas, missing, prior)
      if (!result) continue
      for (const [id, m] of result.kept) remembered.set(id, m)
      suppressed.push(...result.suppressed)
    }
  }
  if (evidence === 'reconstruction' && !ctx.classic) {
    // 4. Living memory of what these people, or the society they continue, knew within the last few generations.
    ancestry = lineage(S, model, zone, year, model.params.livingMemoryYears, pos, role)
    const ends = new Map<Forebear, number[]>()
    const memory = remember({ model, S, people: ancestry.people, year, role, areas: now.homeAreas, pos, wanted: (id, tier) => outranks(tier, features.get(id)),
      ends: (f, from, to) => { let all = ends.get(f); if (!all) ends.set(f, all = endsOf(ctx, f.zone, role, pos)); return [...new Set([...all, ...(f.link === 'own' ? [] : [f.to])])].filter(y => y >= from && y <= to) },
      view: (f, y) => lastKnown(ctx, f, y, role, pos) })
    remembered = memory.kept; suppressed = memory.suppressed
  }
  for (const [fid, m] of remembered) {
    const claim = m.held.primary.claim, basis = claim.recon
    features.set(fid, synthFeature(synthClaim(zone, pid, fid, m.tier, 'memory', role, year, { networkId: basis?.networkId, path: basis?.path, contextClaim: basis ? basis.contextClaim : claim.id,
      memory: { lastYear: m.lastYear, witnessUntil: ctx.classic ? addYears(m.lastYear, model.params.witnessYears) : undefined,
        state: m.state, ring: basis?.ring ?? 'documented', zoneId: m.holder.zone.id, networkId: basis?.networkId } }, claim), m.tier, pid))
  }
  if (evidence === 'reconstruction' && !ctx.classic) {
    // 5. Texts, maps, archives and traditions these people could read or were told. A record explains a tie better than fading memory or one traveller's own experience.
    if (access !== 'restricted') for (const [fid, r] of heldFeatures(index, S, model, held(S, model, zone, year, role, access === 'connected', now.homeAreas, pos))) {
      const cur = features.get(fid)
      if (!outranks(r.tier, cur) && !(cur?.tier === r.tier && RECORD_BEATS.has(cur.primary.claim.recon!.ring))) continue
      recorded.set(fid, r); remembered.delete(fid)
      features.set(fid, fromRecord(zone, r, role, year))
    }
    horizon = widerHorizon(now.horizon, features, recorded, remembered)
  }
  let probable = 0, hypothetical = 0
  for (const f of features.values()) if (f.status === 'reconstructed') (f.tier === 'probable' ? probable++ : hypothetical++)
  const { withheldIds, individualIds, documentedFrom, networks } = now
  const reliability: Observer['reliability'] = zone.generic || zone.certainty === 'uncertain' ? 'low' : zone.certainty === 'core' && documentedFrom.length ? 'higher' : 'medium'
  return { epoch: now.epoch, channels: now.channels, horizon, access, id: pid, zone, role, evidence, year, perspective, resolution: { perspectiveId: pid, year, exists: true, features }, homeAreas: now.homeAreas, adjacentAreas: now.adjacentAreas, networks, documentedFrom,
    counts: { documented: now.documented, inferred: now.inferred, probable, hypothetical, withheld: withheldIds.length, individualOnly: individualIds.length, remembered: remembered.size, recorded: recorded.size }, withheldIds, individualIds, reliability,
    positionBased: !!pos, pos, reachKm: now.reachKm, bands: now.bands, backgroundRefs: [...new Set([...zone.refs, ...(evidence === 'reconstruction' ? networks.flatMap((n) => n.refs) : [])])], networkContacts: now.networkContacts,
    lineage: ancestry, remembered, recorded, suppressed }
}

/** Continents known from a map, an atlas or memory join those the schooling figures allow, each with its own reason. */
function widerHorizon(modern: ModernHorizon | null, features: Map<string, ResolvedFeature>, recorded: Map<string, HeldFeature>, remembered: Map<string, Retained>): ModernHorizon | null {
  const areas = [...(modern?.areas ?? [])]
  for (const [fid, f] of features) {
    const id = fid.slice('area-'.length), r = recorded.get(fid), m = remembered.get(fid)
    if (!isHorizon(fid) || (!r && !m)) continue
    const i = areas.findIndex(a => a.id === id), tier = f.tier ?? 'hypothetical'
    const entry = r ? { id, tier, reason: { en: `A source within their reach showed the continent: ${r.carrier.name.en}.`, cs: `Světadíl ukazoval pramen, ke kterému měli přístup: ${r.carrier.name.cs}.` }, refs: [...new Set(r.copy.events.flatMap(e => e.refs ?? []))] }
      : { id, tier, reason: { en: 'An earlier report that people here could still tell.', cs: 'Dřívější zpráva, o které tu lidé ještě mohli vyprávět.' }, refs: [] }
    if (i < 0) areas.push(entry); else areas[i] = entry
  }
  if (!areas.length) return null
  return { areas, summary: modern?.summary ?? { en: 'Maps and geography books could give readers an outline of whole continents. Shading indicates possible awareness of a continent only.', cs: 'Mapy a zeměpisné knihy mohly čtenářům přiblížit celé světadíly. Podbarvení vyjadřuje jen možné povědomí o světadílu.' },
    refs: [...new Set(areas.flatMap(a => a.refs))] }
}

/** Observer for a stored local id such as `local:<zoneId>` (compare mode and shared links). Null when the zone does not exist or is not modelled in that year. */
export function observerFromId(ctx: LocalCtx, id: string, year: number, role: RoleId, evidence: Evidence, lang: Lang | string, pos?: Pos): Observer | null {
  if (!isLocalId(id)) return null
  const zone = zoneOf(ctx.S, zoneIdOf(id))
  return zone && activeAt(zone, year) ? buildObserver(ctx, zone, year, role, evidence, lang, pos) : null
}

/** Years at which the picture for people of this zone changes (starts and ends of records, contacts and networks, and the years in which a memory or a record fades): timeline stepping. */
export function observerChangeYears(ctx: LocalCtx, zone: Zone, pos?: Pos, role?: RoleId, evidence: Evidence = 'reconstruction'): number[] {
  const { S } = ctx, model = modelOf(ctx), ys = new Set<number>([zone.from, nextYear(zone.to)]), access = ctx.access ?? 'baseline'
  for (const a of model.audiences ?? []) if (a.zone === zone.id && (!role || role === a.role) && atSite(a,pos) && (evidence !== 'attested' || a.scope === 'office')) {
    ys.add(a.year); ys.add(nextYear(a.year))
  }
  for (const pid of documentedPerspectives(zone, role)) for (const y of changeYears(ctx.index, pid)) ys.add(y)
  if (evidence === 'reconstruction') {
    const { witnessYears, livingMemoryYears } = model.params
    for (const e of S.epochs) ys.add(e.from)
    for (const y of ctx.classic ? classic.modernChangeYears(zone, role, access, pos, S) : modernChangeYears(zone, role, access, model, pos, S)) ys.add(y)
    if (access !== 'restricted') for (const c of allChannels(ctx)) if (inContactRange(c, pos) && concerns(c, zone) && (!role || informationTier(c, role, access))) ys.add(c.from)
    for (const n of networksNear(ctx, zone, pos, role)) for (const y of networkStarts(S, model, n)) ys.add(y)
    for (const id of new Set(zone.areaIds.flatMap(a => [...neighboursOf(S, model).get(a) ?? []]))) for (const ph of areaOf(S, id)!.phases) ys.add(ph.from)
    // Whatever ends, for these people or for the ones they descend from, fades in two steps. Where the walk back stops, it starts again for those who lived here earlier.
    if (ctx.classic) {
      for (const e of endsOf(ctx,zone,role,pos)) ys.add(nextYear(e))
      if (pos && access !== 'restricted') {
        const ends = reportEnds(S, model, zone, role)
        for (const end of ends) ys.add(addYears(end, witnessYears + 1))
        if (witnessTransition(S, zone)) ys.add(addYears(zone.from, witnessYears))
        if (ends.length || witnessTransition(S, zone)) for (const l of model.losses) { ys.add(l.from); if (l.to != null) ys.add(nextYear(l.to)) }
      }
    } else for (let y = nextYear(zone.to); y > zone.from;) {
      const { people, stop } = lineage(S, model, zone, y, yearsBetween(zone.from, y) + livingMemoryYears, pos, role)
      for (const f of people) for (const e of [...endsOf(ctx, f.zone, role, pos), f.to]) if (e <= f.to)
        for (const year of [nextYear(e), addYears(e, witnessYears + 1), addYears(e, livingMemoryYears + 1)]) ys.add(year)
      if (!stop || stop.year >= y) break
      y = stop.year
    }
    if (!ctx.classic && access !== 'restricted') for (const y of recordChangeYears(model, readersAt(ctx, zone, pos), role, access === 'connected', pos)) ys.add(y)
    for (const h of homelandsOf(model, zone)) ys.add(h.from)
    if (!ctx.classic) for (const l of model.losses) { ys.add(l.from); if (l.to != null) ys.add(nextYear(l.to)) }
  }
  return [...ys].filter((y) => y >= zone.from && y <= zone.to && y !== 0).sort((a, b) => a - b)
}
