// "Figure on the map" engine. The user drops a figure at a place and moves the timeline; the figure is a local person of that place, year and role.
// Pure and deterministic. Who the person is comes from the settlement layer (src/lib/settlement.ts), never from who merely wrote about the place,
// and what they probably knew from src/lib/local.ts. Where nobody lived (open sea, ice, not yet settled, beyond the model's range) the result says so:
// no unrelated perspective is ever substituted.
import { geoContains, geoDistance, geoBounds } from 'd3-geo'
import { forProjection } from '../components/World'
import { CLASS_ORDER, perspectiveExistsAt, resolveKnowledge, type Index } from './resolve'
import type { KnowledgeClass, ScenarioIndexEntry } from './types'
import { canonicalPoint, candidatesAt, cultureStrip, locate, nearestHabitable, type Land, type Located, type Pos, type Zone } from './settlement'
import { buildObserver, observerChangeYears, type Evidence, type LocalCtx, type Observer } from './local'
import { DEFAULT_ROLE, ROLES, isRole, type RoleId } from './roles'
import type { Lang } from '../i18n'

export { DEFAULT_ROLE, ROLES, isRole }
export type { RoleId }
/** Which researched scenario templates serve which shared role. Scenario role ids come from data/scenarios.json. */
const SCENARIO_ROLE: Record<string, RoleId> = { 'red-sea-merchant-mariner': 'merchant', 'florentine-factor-bardi': 'merchant', 'mexica-pochteca': 'merchant', 'song-trade-inspector': 'official', 'roman-reader-pliny': 'scholar' }
/** Place features closer than this to a point feature (settlement, island) count as "here" (names and scenarios only; never a perspective). */
export const NEAR_KM = 300
export type FigurePos = Pos
export interface FigureReport { perspectiveId: string; best: KnowledgeClass; featureIds: string[]; type: string }
export interface FigureResult {
  here: string[]
  located: Located
  /** The zone whose person the figure is: the person's choice among candidates, else the model's best. Null when nobody lived here. */
  zone: Zone | null
  /** Every society that could apply at this place and year, best first (the figure is one of them). */
  candidates: Zone[]
  /** Two named societies of equal standing share this place: the person should choose. */
  ambiguous: boolean
  /** The person's local view; null when no perspective can be given. */
  observer: Observer | null
  /** Researched role scenarios that fit the role, the place and the year. */
  scenarios: ScenarioIndexEntry[]
  /** Perspectives (societies and travellers) that wrote about features at this place: sources about the place, not its people. */
  reports: FigureReport[]
  /** The nearest place with a local perspective, offered when this one has none. */
  nearest?: (Pos & { km: number }) | null
}
type Shape = { id: string; g: GeoJSON.Geometry; point: boolean; bounds: ReturnType<typeof geoBounds> | null }
const shapeCache = new WeakMap<object, Shape[]>()
function shapesOf(fc: GeoJSON.FeatureCollection): Shape[] {
  let s = shapeCache.get(fc)
  if (!s) {
    s = []
    for (const f of fc.features) {
      const id = String(f.id ?? f.properties?.id ?? ''); if (!id || !f.geometry || id.startsWith('area-')) continue
      const point = f.geometry.type === 'Point'
      const g = point ? f.geometry : forProjection(f.geometry)
      // Spherical bounds include great-circle extrema and antimeridian crossings.
      s.push({ id, g, point, bounds: point ? null : geoBounds(g as never) })
    }
    shapeCache.set(fc, s)
  }
  return s
}
/** Feature ids at a point: containing polygons plus point features within NEAR_KM. */
export function featuresAt(fc: GeoJSON.FeatureCollection, pos: FigurePos): string[] {
  const out: string[] = []
  for (const s of shapesOf(fc)) {
    if (s.point) { const c = (s.g as GeoJSON.Point).coordinates; if (geoDistance([c[0], c[1]], [pos.lon, pos.lat]) * 6371 <= NEAR_KM) out.push(s.id) }
    else {
      const [[west,south],[east,north]] = s.bounds!
      if (pos.lat < south || pos.lat > north) continue
      if (west <= east ? (pos.lon < west || pos.lon > east) : (pos.lon < west && pos.lon > east)) continue
      if (geoContains(s.g as never, [pos.lon, pos.lat])) out.push(s.id)
    }
  }
  return out
}
// A timeline drag reuses one coordinate for many years. Cache only the most
// recent point for each immutable geometry, never a user's trail of locations.
const lastPoint = new WeakMap<object, { lon: number; lat: number; ids: string[] }>()
function localFeatures(fc: GeoJSON.FeatureCollection, pos: FigurePos): string[] {
  const cached = lastPoint.get(fc)
  if (cached && cached.lon === pos.lon && cached.lat === pos.lat) return cached.ids.slice()
  const ids = featuresAt(fc, pos)
  lastPoint.set(fc, { ...pos, ids })
  return ids.slice()
}
export function figureAt(ctx: LocalCtx, land: Land, pos: FigurePos, year: number, role: RoleId, evidence: Evidence, lang: Lang | string, pick?: string | null, withReports = true): FigureResult {
  pos = canonicalPoint(pos)
  const { index, S, geometry } = ctx
  const here = localFeatures(geometry, pos), set = new Set(here)
  const located = locate(S, land, pos, year)
  const candidates = located.status === 'ok' ? candidatesAt(S, pos, year) : []
  // A manual choice among the candidates (zone id) is honoured while it is still a candidate; otherwise the model's best.
  const picked = pick ? candidates.find((z) => z.id === pick) : undefined
  const zone = located.status === 'ok' ? picked ?? located.primary : null
  const observer = zone ? buildObserver(ctx, zone, year, role, evidence, lang, pos) : null
  const reports: FigureReport[] = []
  // The sources-about-this-place list costs a resolution of every perspective: skipped while the timeline plays (a year changes many times a second).
  for (const p of withReports ? index.atlas.perspectives : []) {
    if (p.type === 'aggregate' || !perspectiveExistsAt(p, year, index.atlas)) continue
    const hit = [...resolveKnowledge(index, p.id, year).features.values()].filter((f) => set.has(f.featureId) && f.cls !== 'no_evidence' && f.cls !== 'documented_unknown')
    if (!hit.length) continue
    hit.sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls))
    reports.push({ perspectiveId: p.id, best: hit[0].cls, featureIds: hit.map((h) => h.featureId).sort(), type: p.type })
  }
  reports.sort((a, b) => CLASS_ORDER.indexOf(a.best) - CLASS_ORDER.indexOf(b.best) || a.perspectiveId.localeCompare(b.perspectiveId))
  const scenarios = (index.atlas.scenarioIndex ?? []).filter((r) => SCENARIO_ROLE[r.id] === role && year >= r.validFrom && year <= r.validTo && set.has(r.regionFeatureId))
  const ambiguous = located.status === 'ok' && located.ambiguous && !picked
  const nearest = located.status === 'ok' || located.status === 'out_of_range' ? undefined : nearestHabitable(S, land, pos, year)
  return { here, located, zone, candidates, ambiguous, observer, scenarios, reports, nearest }
}
/** Years at which the picture at a fixed place changes: a society begins or ends there, or its exchange networks and records do. Sorted, no year 0. */
export function figureChangeYears(ctx: LocalCtx, land: Land, pos: FigurePos, role?: RoleId, evidence?: Evidence): number[] {
  pos = canonicalPoint(pos)
  const ys = new Set<number>()
  for (const seg of cultureStrip(ctx.S, land, pos)) {
    ys.add(seg.from)
    const z = seg.zoneId ? ctx.S.zones.find((q) => q.id === seg.zoneId) : undefined
    if (z) for (const y of observerChangeYears(ctx, z, pos, role, evidence)) if (y >= seg.from && y <= seg.to) ys.add(y)
  }
  return [...ys].filter((y) => y !== 0 && y >= ctx.S.range.from && y <= ctx.S.range.to).sort((a, b) => a - b)
}
export const formatPos = (p: FigurePos) => `${Math.abs(p.lat).toFixed(1)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon).toFixed(1)}° ${p.lon >= 0 ? 'E' : 'W'}`
export const parsePos = (v: string | null): FigurePos | null => {
  if (!v) return null
  const parts = v.split(',')
  if (parts.length !== 2 || parts.some(p => !p.trim())) return null
  const [lon, lat] = parts.map(Number)
  return Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 85 ? { lon, lat } : null
}
// A rounded URL can move a coastal observer across the land mask on reload.
export const encodePos = (p: FigurePos) => `${p.lon},${p.lat}`
