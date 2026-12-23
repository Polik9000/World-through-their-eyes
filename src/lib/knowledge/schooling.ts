// Who could have met a map of the world after 1800? The older model gave every occupation a fixed head start in years and let news travel at a fixed speed.
// Neither number has a source. Here the question is put to national figures instead: how many adults had been to school (before 1870: could read), and how
// many radio receivers there were. The figures say how many people had a chance, never what one person knew.
// Sources, regions and gaps: data/knowledge/modern-access.json and docs/MODERN.md.
import type { ReconTier } from '../resolve'
import type { RoleId } from '../roles'
import type { AccessRow, KnowledgeModel } from './model'

/** First year of the schooling series. Older figures are literacy estimates. */
export const SCHOOL_SERIES_FROM = 1870
export type SchoolBasis = 'school' | 'literacy' | 'radio' | 'both' | 'backcast'
export interface SchoolStep { from: number; tier: ReconTier; basis: SchoolBasis; row: AccessRow }
/** The first years in which the figures support a hypothesis and a probable estimate. */
export interface SchoolReach { possible?: SchoolStep; probable?: SchoolStep }

const cache = new WeakMap<KnowledgeModel, Map<string, SchoolReach>>()
/**
 * A step is never taken back: where a later figure is lower, that is because further countries of the area entered the statistics.
 * `connected`: somebody with access to print and a port of call is put on a level with a scholar.
 */
export function schoolReach(model: KnowledgeModel, area: string, role: RoleId, connected = false): SchoolReach {
  let m = cache.get(model)
  if (!m) cache.set(model, m = new Map())
  const as = connected ? 'scholar' : role, key = `${area}:${as}`
  let hit = m.get(key)
  if (!hit) m.set(key, hit = compute(model, area, as))
  return hit
}
function compute(model: KnowledgeModel, area: string, role: RoleId): SchoolReach {
  const data = model.access[area], P = model.params
  if (!data) return {}
  const [some, most] = P.schoolShare[role]
  // National figures mostly describe other people when the area is only a remote part of the country. Its ordinary inhabitants need more than that.
  const remote = !!data.partial && role === 'commoner'
  let possible: SchoolStep | undefined, probable: SchoolStep | undefined
  // The strongest country decides what is possible, the weakest what is probable.
  for (const row of data.series) {
    const kind = row.basis === 'literacy' ? 'literacy' : 'school', from = row.decade < SCHOOL_SERIES_FROM ? Math.max(row.decade, P.literacyFrom) : row.decade
    if (from > row.decade + 9) continue
    const radio = (row.radio ?? 0) >= P.radioPerHundred, someRadio = (row.radioHigh ?? row.radio ?? 0) >= P.radioPerHundred
    const step = (tier: ReconTier, basis: SchoolBasis): SchoolStep => ({ from, tier, basis, row })
    if (remote) {
      if (row.high >= most && someRadio) possible ??= step('hypothetical', 'both')
      // The stronger estimate waits until the adults themselves have grown up with both.
      if (possible && row.low >= most && radio && from - possible.from >= P.witnessYears) probable ??= step('probable', 'both')
      continue
    }
    if (row.high >= some) possible ??= step('hypothetical', kind)
    else if (someRadio) possible ??= step('hypothetical', 'radio')
    // A borrowed figure, or one that leaves out a country of the area, cannot carry more than a hypothesis.
    if (row.borrowed || row.missing) continue
    if (row.low >= most) probable ??= step('probable', kind)
    else if (row.low >= some && radio) probable ??= step('probable', 'both')
  }
  // Adults of 1870 went to school long before. Where most of them had, some people a generation earlier must have too.
  const base = data.series.find(r => r.decade === SCHOOL_SERIES_FROM), from = Math.max(SCHOOL_SERIES_FROM - P.schoolBackcastYears, data.from ?? -Infinity)
  if (!remote && base && base.high >= most && from < (possible?.from ?? SCHOOL_SERIES_FROM)) possible = { from, tier: 'hypothetical', basis: 'backcast', row: base }
  return { possible, probable }
}
/** The latest figures up to a year, for the explanation. */
export const figuresAt = (model: KnowledgeModel, area: string, year: number): AccessRow | null =>
  model.access[area]?.series.filter(r => r.decade <= year).at(-1) ?? null
