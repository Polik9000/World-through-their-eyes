// "Figure on the map" engine. The user drops a figure at a place and moves the timeline; the role is one shared set of
// lenses that applies everywhere. Pure and deterministic: it only re-groups what the resolver already knows, and it says
// plainly when the atlas has no evidence for the chosen place, year and role. It never invents a perspective.
import { geoContains, geoDistance } from 'd3-geo'
import { forProjection } from '../components/World'
import { CLASS_ORDER, perspectiveExistsAt, resolveKnowledge, type Index } from './resolve'
import type { KnowledgeClass, ScenarioIndexEntry } from './types'
import { anchorsFor, type Anchor } from './anchors'

export const ROLES = ['commoner', 'merchant', 'official', 'scholar'] as const
export type RoleId = (typeof ROLES)[number]
export const DEFAULT_ROLE: RoleId = 'commoner'
export const isRole = (v: unknown): v is RoleId => ROLES.includes(v as RoleId)
/** Which researched scenario templates serve which shared role. Scenario role ids come from data/scenarios.json. */
const SCENARIO_ROLE: Record<string, RoleId> = { 'red-sea-merchant-mariner': 'merchant', 'florentine-factor-bardi': 'merchant', 'mexica-pochteca': 'merchant', 'song-trade-inspector': 'official', 'roman-reader-pliny': 'scholar' }
/** Places closer than this to a point feature (settlement, island) count as "here". */
export const NEAR_KM = 300
export interface FigurePos { lon: number; lat: number }
/** `home`: the perspective's own people lived here in this year; `sphere`: part of its area of rule or settlement (uncertain); `report`: it only wrote about this place. */
export type Locality = 'home' | 'sphere' | 'report'
export interface FigureMatch { perspectiveId: string; best: KnowledgeClass; featureIds: string[]; type: string; locality: Locality; basis?: { en: string; cs: string }; evidence?: string[] }
/** local = a perspective whose own people lived here; sphere = only within a perspective's area of rule or settlement; none = no documented local perspective. */
export type FigureStatus = 'local' | 'sphere' | 'none'
export interface FigureResult {
  here: string[]
  /** Perspectives with documented knowledge of this place in this year, strongest evidence first. */
  matches: FigureMatch[]
  /** Researched role scenarios that fit the role, the place and the year. */
  scenarios: ScenarioIndexEntry[]
  /** True when the role is `commoner`: only collective evidence exists, never an ordinary person's own account. */
  collectiveOnly: boolean
  status: FigureStatus
  /** More than one perspective of the same rank is local here: the person should choose. */
  ambiguous: boolean
  /** The perspective the map should show for this observer, or null when none is documented. */
  follow: string | null
}
type Shape = { id: string; g: GeoJSON.Geometry; point: boolean }
const shapeCache = new WeakMap<object, Shape[]>()
function shapesOf(fc: GeoJSON.FeatureCollection): Shape[] {
  let s = shapeCache.get(fc)
  if (!s) {
    s = []
    for (const f of fc.features) {
      const id = String(f.id ?? f.properties?.id ?? ''); if (!id || !f.geometry) continue
      s.push({ id, g: f.geometry.type === 'Point' ? f.geometry : forProjection(f.geometry), point: f.geometry.type === 'Point' })
    }
    shapeCache.set(fc, s)
  }
  return s
}
/** True when the figure is inside an anchor: within its radius of a point feature, or inside its (historical, inline) polygon. Modern outlines never count. */
export function inAnchor(fc: GeoJSON.FeatureCollection, a: Anchor, pos: FigurePos): boolean {
  const shapes = shapesOf(fc)
  return a.featureIds.some((id) => {
    const s = shapes.find((x) => x.id === id); if (!s) return false
    if (s.point) { const c = (s.g as GeoJSON.Point).coordinates; return geoDistance([c[0], c[1]], [pos.lon, pos.lat]) * 6371 <= a.radiusKm }
    return geoContains(s.g as never, [pos.lon, pos.lat])
  })
}
/** Feature ids at a point: containing polygons plus point features within NEAR_KM. */
export function featuresAt(fc: GeoJSON.FeatureCollection, pos: FigurePos): string[] {
  const out: string[] = []
  for (const s of shapesOf(fc)) {
    if (s.point) { const c = (s.g as GeoJSON.Point).coordinates; if (geoDistance([c[0], c[1]], [pos.lon, pos.lat]) * 6371 <= NEAR_KM) out.push(s.id) }
    else if (geoContains(s.g as never, [pos.lon, pos.lat])) out.push(s.id)
  }
  return out
}
const LOCALITY_RANK: Record<Locality, number> = { home: 0, sphere: 1, report: 2 }
const COLLECTIVE = (type: string) => type !== 'individual' && type !== 'aggregate'
export function figureAt(index: Index, fc: GeoJSON.FeatureCollection, pos: FigurePos, year: number, role: RoleId): FigureResult {
  const here = featuresAt(fc, pos), set = new Set(here), matches: FigureMatch[] = []
  // Where the figure is "at home": the anchors of each collective perspective alive in this year (src/lib/anchors.ts), never who merely wrote about it.
  const localKind = new Map<string, { kind: Locality; basis: { en: string; cs: string }; evidence: string[] }>()
  for (const p of index.atlas.perspectives) {
    if (!COLLECTIVE(p.type) || !perspectiveExistsAt(p, year, index.atlas)) continue
    const hits = anchorsFor(p.id, year).filter((a: Anchor) => inAnchor(fc, a, pos))
    const a = hits.find((h) => h.kind === 'home') ?? hits[0]
    if (a) localKind.set(p.id, { kind: a.kind, basis: a.basis, evidence: a.evidence })
  }
  for (const p of index.atlas.perspectives) {
    if (p.type === 'aggregate' || !perspectiveExistsAt(p, year, index.atlas)) continue
    const res = resolveKnowledge(index, p.id, year)
    const hit = [...res.features.values()].filter((f) => set.has(f.featureId) && f.cls !== 'no_evidence' && f.cls !== 'documented_unknown')
    hit.sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls))
    const loc = localKind.get(p.id)
    if (!hit.length && !loc) continue
    matches.push({ perspectiveId: p.id, best: hit[0]?.cls ?? 'no_evidence', featureIds: hit.map((h) => h.featureId).sort(), type: p.type, locality: loc?.kind ?? 'report', basis: loc?.basis, evidence: loc?.evidence })
  }
  // Local perspectives first (home, then sphere), then those that only wrote about the place; inside a group the strongest evidence leads.
  const rank = (m: FigureMatch) => LOCALITY_RANK[m.locality] * 100 + CLASS_ORDER.indexOf(m.best) * 10 + (m.type === 'individual' ? 5 : 0)
  matches.sort((a, b) => rank(a) - rank(b) || a.perspectiveId.localeCompare(b.perspectiveId))
  const scenarios = (index.atlas.scenarioIndex ?? []).filter((r) => SCENARIO_ROLE[r.id] === role && year >= r.validFrom && year <= r.validTo && set.has(r.regionFeatureId))
  const local = matches.filter((m) => m.locality !== 'report' && COLLECTIVE(m.type))
  const top = local[0]
  const status: FigureStatus = !top ? 'none' : top.locality === 'home' ? 'local' : 'sphere'
  return { here, matches, scenarios, collectiveOnly: role === 'commoner', status, ambiguous: !!top && local.filter((m) => m.locality === top.locality).length > 1, follow: top?.perspectiveId ?? null }
}
/** The perspective the timeline should follow: the best LOCAL collective perspective, or null when none is documented here and then. */
export function followPerspective(r: FigureResult): string | null { return r.follow }
export const formatPos = (p: FigurePos) => `${Math.abs(p.lat).toFixed(1)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon).toFixed(1)}° ${p.lon >= 0 ? 'E' : 'W'}`
export const parsePos = (v: string | null): FigurePos | null => {
  if (!v) return null
  const [lon, lat] = v.split(',').map(Number)
  return Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 85 ? { lon, lat } : null
}
export const encodePos = (p: FigurePos) => `${Math.round(p.lon * 100) / 100},${Math.round(p.lat * 100) / 100}`
