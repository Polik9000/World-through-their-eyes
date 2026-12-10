import type { Atlas, KnowledgeClass } from './types'
import { buildIndex, claimStart, CLASS_ORDER, resolveKnowledge } from './resolve'
import { MIN_YEAR, MAX_YEAR } from './years'

/**
 * Dataset statistics. Everything here counts what THIS DATASET contains. None of it estimates what a civilisation knew:
 * the share of the Earth known by a perspective is deliberately not computed, because the spatial methodology (shapes that
 * are mostly modern reference outlines or approximations) would not support it.
 */
export type CoverageState = 'not_existing' | 'no_data' | 'data'
export interface CoverageCell { from: number; to: number; state: CoverageState; claims: number; passageChecked: number }
export interface CoverageRow { perspectiveId: string; name: string; type: string; cells: CoverageCell[] }

const LEVELS_CHECKED = ['passage_supports', 'expert_reviewed']
/** Years -> a continuous number safe for interval arithmetic (no year 0). */
const astro = (y: number) => (y < 0 ? y + 1 : y)

/**
 * Four different ranges, never conflated:
 *  - `app`: what the timeline control can show (a property of the application);
 *  - `claims`: the first and last claim start year actually present in the dataset (a property of the data);
 *  - `perspectives`: the earliest start and latest end of the MODELLED periods (when a perspective is represented here, which is a
 *    modelling choice and not evidence of what it knew);
 *  - `grid`: the period the coverage grid draws, derived from the two data ranges, so no published claim can fall outside it.
 * A cell that lies inside a modelled period but holds no claims is `no_data`: insufficient coverage in this dataset.
 */
export interface TimelineRanges { app: [number, number]; claims: [number, number] | null; perspectives: [number, number]; grid: [number, number] }
export function timelineRanges(atlas: Atlas, step = 400): TimelineRanges {
  const ps = atlas.perspectives.filter((p) => p.type !== 'aggregate')
  const starts = atlas.claims.filter((c) => ps.some((p) => p.id === c.perspectiveId)).map((c) => claimStart(c))
  const claims: [number, number] | null = starts.length ? [Math.min(...starts), Math.max(...starts)] : null
  const perspectives: [number, number] = ps.length ? [Math.min(...ps.map((p) => p.existsFrom)), Math.max(...ps.map((p) => p.existsTo))] : [MIN_YEAR, MAX_YEAR]
  const lo = Math.min(claims?.[0] ?? perspectives[0], perspectives[0]), hi = Math.max(claims?.[1] ?? perspectives[1], perspectives[1])
  // Round outwards on the no-year-0 scale so buckets stay aligned to 1..step, and cap to what the app can show.
  const from = Math.max(MIN_YEAR - ((MIN_YEAR % step) + step) % step, Math.floor(lo / step) * step)
  const to = Math.min(Math.ceil((MAX_YEAR + 1) / step) * step, Math.ceil((hi + 1) / step) * step)
  return { app: [MIN_YEAR, MAX_YEAR], claims, perspectives, grid: [from, to] }
}

/**
 * Coverage grid: for each perspective and period bucket, is the perspective not in existence ('not_existing': a real
 * property of history), in existence but without claims ('no_data': a limit of THIS dataset, not evidence of ignorance),
 * or documented ('data')? The two empty states are kept apart on purpose. Without explicit bounds the range is derived from
 * the data (see timelineRanges); it is never a hardcoded endpoint.
 */
export function coverageGrid(atlas: Atlas, from?: number, to?: number, step = 400): CoverageRow[] {
  const r = timelineRanges(atlas, step).grid
  from = from ?? r[0]; to = to ?? r[1]
  const buckets: [number, number][] = []
  for (let a = astro(from); a < astro(to); a += step) buckets.push([a, a + step - 1])
  const back = (a: number) => (a <= 0 ? a - 1 : a)
  return atlas.perspectives.filter((p) => p.type !== 'aggregate').map((p) => {
    const mine = atlas.claims.filter((c) => c.perspectiveId === p.id)
    return {
      perspectiveId: p.id, name: p.shortName, type: p.type,
      cells: buckets.map(([a, b]) => {
        const exists = astro(p.existsFrom) <= b && astro(p.existsTo) >= a
        const inB = mine.filter((c) => astro(claimStart(c)) >= a && astro(claimStart(c)) <= b)
        return { from: back(a), to: back(b), state: (!exists ? 'not_existing' : inB.length ? 'data' : 'no_data') as CoverageState, claims: inB.length, passageChecked: inB.filter((c) => LEVELS_CHECKED.includes(c.verification.level)).length }
      }),
    }
  })
}

export interface AtlasStats {
  perspectives: number; byType: Record<string, number>; claims: number; sources: number; features: number; events: number; transmissions: number; reconstructions: number
  claimsByLevel: Record<string, number>; passageChecked: number; expertReviewed: number; sourcesByVerification: Record<string, number>
  claimsByKnowledgeType: Record<string, number>; misconceptions: number
  featuresByGeometryQuality: Record<string, number>; temporalRange: [number, number]
}
const tally = <T,>(xs: T[], f: (x: T) => string) => xs.reduce<Record<string, number>>((m, x) => { const k = f(x); m[k] = (m[k] ?? 0) + 1; return m }, {})

export function atlasStats(atlas: Atlas): AtlasStats {
  const levels = tally(atlas.claims, (c) => c.verification.level)
  return {
    perspectives: atlas.perspectives.length, byType: tally(atlas.perspectives, (p) => p.type), claims: atlas.claims.length, sources: atlas.sources.length, features: atlas.features.length,
    events: atlas.events.length, transmissions: atlas.transmissions.length, reconstructions: atlas.historicalGeometry.length,
    claimsByLevel: levels, passageChecked: (levels.passage_supports ?? 0) + (levels.expert_reviewed ?? 0), expertReviewed: levels.expert_reviewed ?? 0,
    sourcesByVerification: tally(atlas.sources, (s) => s.verification), claimsByKnowledgeType: tally(atlas.claims, (c) => c.knowledgeType),
    misconceptions: atlas.claims.filter((c) => c.knowledgeType === 'misconception').length,
    featuresByGeometryQuality: tally(atlas.features, (f) => f.geometryQuality ?? 'unlocated'),
    temporalRange: [Math.min(...atlas.perspectives.map((p) => p.existsFrom)), Math.max(...atlas.perspectives.map((p) => p.existsTo))],
  }
}

/** Documented features per class for one perspective at several years — "changes in documented knowledge over time". */
export function documentedOverTime(atlas: Atlas, perspectiveId: string, years: number[]): { year: number; counts: Record<KnowledgeClass, number>; features: number }[] {
  const index = buildIndex(atlas)
  return years.map((year) => {
    const r = resolveKnowledge(index, perspectiveId, year)
    const counts = Object.fromEntries(CLASS_ORDER.map((c) => [c, 0])) as Record<KnowledgeClass, number>
    for (const f of r.features.values()) if (f.status === 'documented' || f.status === 'inferred') counts[f.cls]++
    return { year, counts, features: r.features.size }
  })
}

/** Features documented for both perspectives at the given years, as a share of the union. A dataset-overlap measure, not a measure of shared knowledge. */
export function featureOverlap(atlas: Atlas, a: string, ya: number, b: string, yb: number): { both: number; onlyA: number; onlyB: number; jaccard: number } {
  const index = buildIndex(atlas)
  const ids = (p: string, y: number) => new Set([...resolveKnowledge(index, p, y).features.entries()].filter(([, f]) => f.status !== 'possible' && f.status !== 'lapsed' && f.cls !== 'documented_unknown').map(([k]) => k))
  const A = ids(a, ya), B = ids(b, yb)
  const both = [...A].filter((x) => B.has(x)).length
  const union = new Set([...A, ...B]).size
  return { both, onlyA: A.size - both, onlyB: B.size - both, jaccard: union ? both / union : 0 }
}
