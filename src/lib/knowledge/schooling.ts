// Access to a possible source in this decade, not a person's lifetime attainment.
// A gap withdraws the estimate. It is not evidence that anybody forgot anything.
import type { ReconTier } from '../resolve'
import type { RoleId } from '../roles'
import type { AccessRow, KnowledgeModel } from './model'

export interface SchoolStep { from: number; tier: ReconTier; row: AccessRow }
export interface SchoolReach { possible?: SchoolStep; probable?: SchoolStep }

/** Use only the requested decade. Oldest input (asOf) may be from the preceding nine years. */
export function figuresAt(model: KnowledgeModel, area: string, year: number): AccessRow | null {
  const data = model.access[area]
  if (!data || year < (data.from ?? -Infinity)) return null
  const row = data.series.find(r => r.decade <= year && year < r.decade + 10)
  if (!row || (row.asOf != null && (row.asOf > row.decade || row.decade - row.asOf > 9))) return null
  return row
}

/** Every role, including enhanced access, goes through the same quality ceiling.
 * Radio is an optional scenario input only. No receiver counts ship in the atlas. */
export function schoolReach(model: KnowledgeModel, area: string, role: RoleId, year: number, connected = false): SchoolReach {
  const row = figuresAt(model, area, year)
  if (!row) return {}
  const data = model.access[area], [some, most] = model.params.schoolShare[connected ? 'scholar' : role]
  const remote = data.partial && role === 'commoner' && !connected
  const radio = row.decade >= 1920 && (row.radioHigh ?? row.radio ?? 0) >= model.params.radioPerHundred
  if (remote ? row.high < most : row.high < some && !radio) return {}
  const step = (tier: ReconTier): SchoolStep => ({ from: Math.max(data.from ?? row.decade, row.decade), tier, row })
  const possible = step('hypothetical')
  if (data.partial || row.borrowed || row.missing || row.incompleteSchool || row.basis === 'literacy') return { possible }
  const both = row.decade >= 1920 && (row.radio ?? 0) >= model.params.radioPerHundred && row.low >= some
  return row.low >= most || both ? { possible, probable: step('probable') } : { possible }
}
