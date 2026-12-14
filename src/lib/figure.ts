// "Figure on the map" engine. The user drops a figure at a place and moves the timeline; the role is one shared set of
// lenses that applies everywhere. Pure and deterministic: it only re-groups what the resolver already knows, and it says
// plainly when the atlas has no evidence for the chosen place, year and role. It never invents a perspective.
import { geoContains, geoDistance } from 'd3-geo'
import { forProjection } from '../components/World'
import { CLASS_ORDER, perspectiveExistsAt, resolveKnowledge, type Index } from './resolve'
import type { KnowledgeClass, ScenarioIndexEntry } from './types'

export const ROLES = ['commoner', 'merchant', 'official', 'scholar'] as const
export type RoleId = (typeof ROLES)[number]
export const DEFAULT_ROLE: RoleId = 'commoner'
export const isRole = (v: unknown): v is RoleId => ROLES.includes(v as RoleId)
/** Which researched scenario templates serve which shared role. Scenario role ids come from data/scenarios.json. */
const SCENARIO_ROLE: Record<string, RoleId> = { 'red-sea-merchant-mariner': 'merchant', 'florentine-factor-bardi': 'merchant', 'mexica-pochteca': 'merchant', 'song-trade-inspector': 'official', 'roman-reader-pliny': 'scholar' }
/** Places closer than this to a point feature (settlement, island) count as "here". */
export const NEAR_KM = 300
export interface FigurePos { lon: number; lat: number }
export interface FigureMatch { perspectiveId: string; best: KnowledgeClass; featureIds: string[]; type: string }
export interface FigureResult {
  here: string[]
  /** Perspectives with documented knowledge of this place in this year, strongest evidence first. */
  matches: FigureMatch[]
  /** Researched role scenarios that fit the role, the place and the year. */
  scenarios: ScenarioIndexEntry[]
  /** True when the role is `commoner`: only collective evidence exists, never an ordinary person's own account. */
  collectiveOnly: boolean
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
/** Feature ids at a point: containing polygons plus point features within NEAR_KM. */
export function featuresAt(fc: GeoJSON.FeatureCollection, pos: FigurePos): string[] {
  const out: string[] = []
  for (const s of shapesOf(fc)) {
    if (s.point) { const c = (s.g as GeoJSON.Point).coordinates; if (geoDistance([c[0], c[1]], [pos.lon, pos.lat]) * 6371 <= NEAR_KM) out.push(s.id) }
    else if (geoContains(s.g as never, [pos.lon, pos.lat])) out.push(s.id)
  }
  return out
}
export function figureAt(index: Index, fc: GeoJSON.FeatureCollection, pos: FigurePos, year: number, role: RoleId): FigureResult {
  const here = featuresAt(fc, pos), set = new Set(here), matches: FigureMatch[] = []
  for (const p of index.atlas.perspectives) {
    if (p.type === 'aggregate' || !perspectiveExistsAt(p, year, index.atlas)) continue
    const res = resolveKnowledge(index, p.id, year)
    const hit = [...res.features.values()].filter((f) => set.has(f.featureId) && f.cls !== 'no_evidence' && f.cls !== 'documented_unknown')
    if (!hit.length) continue
    hit.sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls))
    matches.push({ perspectiveId: p.id, best: hit[0].cls, featureIds: hit.map((h) => h.featureId).sort(), type: p.type })
  }
  // role lens: the individual perspectives are named people, so they only stay for roles that have a researched scenario
  const rank = (m: FigureMatch) => CLASS_ORDER.indexOf(m.best) * 10 + (m.type === 'individual' ? 5 : 0)
  matches.sort((a, b) => rank(a) - rank(b) || a.perspectiveId.localeCompare(b.perspectiveId))
  const scenarios = (index.atlas.scenarioIndex ?? []).filter((r) => SCENARIO_ROLE[r.id] === role && year >= r.validFrom && year <= r.validTo && set.has(r.regionFeatureId))
  return { here, matches, scenarios, collectiveOnly: role === 'commoner' }
}
/** The perspective the timeline should follow: the best collective match (civilisation, community or group) when one exists. */
export function followPerspective(r: FigureResult): string | null {
  return (r.matches.find((m) => m.type !== 'individual') ?? r.matches[0])?.perspectiveId ?? null
}
export const formatPos = (p: FigurePos) => `${Math.abs(p.lat).toFixed(1)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon).toFixed(1)}° ${p.lon >= 0 ? 'E' : 'W'}`
export const parsePos = (v: string | null): FigurePos | null => {
  if (!v) return null
  const [lon, lat] = v.split(',').map(Number)
  return Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 85 ? { lon, lat } : null
}
export const encodePos = (p: FigurePos) => `${Math.round(p.lon * 100) / 100},${Math.round(p.lat * 100) / 100}`
