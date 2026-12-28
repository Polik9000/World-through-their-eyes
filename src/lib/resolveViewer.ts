import { makeT, type Lang } from '../i18n'
import type { Viewer } from './comparison'
import type { Loaded } from './data'
import { figureAt, type FigureResult } from './figure'
import { buildObserver, isLocalId, perspectiveFor, zoneIdOf, type LocalCtx, type Observer } from './local'
import { msg } from './messages'
import { resolveKnowledge, type Index, type Resolution, type ResolveOptions } from './resolve'
import { activeAt, zoneOf } from './settlement'
import type { Perspective } from './types'
import { formatYear, MAX_YEAR, MIN_YEAR } from './years'

export const NONE_ID = 'local:none'
export interface ResolvedViewer {
  ctx: LocalCtx | null
  result: FigureResult | null
  lock: string | null
  point: boolean
  obs: Observer | null
  persp?: Perspective
  res: Resolution
}

/** One path for the atlas and both comparison panes. A missing person is
 * an empty view, even when the previous named perspective still exists. */
export function resolveViewer(v: Viewer, data: Loaded | null, index: Index | null,
  lang: Lang, opts: ResolveOptions, reports = true, journey = false): ResolvedViewer {
  const { year, role, evidence, figure, figureLock, perspectiveId } = v
  const empty = { year, perspectiveId, exists: false, features: new Map() }
  if (!data || !index) return { ctx: null, result: null, lock: null, point: false, obs: null, res: empty }
  const ctx = { index, S: data.settlement, geometry: data.geometry, access: v.access, classic: !v.diffusion }
  const pick = figureLock && isLocalId(figureLock) ? zoneIdOf(figureLock) : null
  const result = figure && figureAt(ctx, data.land, figure, year, role, evidence, lang, pick, reports)
  const lock = result && (pick ? result.candidates.some(z => z.id === pick) : figureLock === perspectiveId && index.perspectives.has(perspectiveId)) ? figureLock : null
  const point = !!result && !journey && (!lock || isLocalId(lock))
  const base = { ctx, result, lock, point, obs: null }
  const local = (obs: Observer) => ({ ...base, obs, res: obs.resolution, persp: obs.perspective })
  if (point) {
    if (result.observer) return local(result.observer)
    const t = makeT(lang)
    return { ...base, res: { ...empty, exists: true, perspectiveId: NONE_ID },
      persp: { id: NONE_ID, type: 'community', name: t('fgNoPerspName'), shortName: t('fgNoPerspShort'),
        existsFrom: MIN_YEAR, existsTo: MAX_YEAR, existenceNote: '', description: '' } }
  }
  if (isLocalId(perspectiveId)) {
    const z = zoneOf(ctx.S, zoneIdOf(perspectiveId))
    if (!z) return { ...base, res: empty }
    if (activeAt(z, year)) return local(buildObserver(ctx, z, year, role, evidence, lang))
    const persp = perspectiveFor(z, ctx.S, lang)
    const reason = msg('notModelledFor', { name: persp.name, from: formatYear(z.from), to: formatYear(z.to) })
    return { ...base, persp, res: { ...empty, reason } }
  }
  return { ...base, res: resolveKnowledge(index, perspectiveId, year, opts), persp: index.perspectives.get(perspectiveId) }
}
