import type { AppState } from './urlstate'
import type { FigurePos, RoleId } from './figure'
import type { AccessScenario, Evidence } from './local'

export type Side = 'A' | 'B'
export interface Lens {
  figure: FigurePos | null
  figureLock: string | null
  role: RoleId
  access: AccessScenario
  evidence: Evidence
  diffusion: boolean
}
export type Viewer = Lens & { perspectiveId: string; year: number }
export const linkable = ['figure', 'role', 'access', 'evidence', 'diffusion'] as const
export type Link = typeof linkable[number]

export function viewer(s: AppState, side: Side): Viewer {
  const { figure, figureLock, role, access, evidence, diffusion, perspectiveId, year } = s
  if (side === 'A') return { figure, figureLock, role, access, evidence, diffusion: !!diffusion, perspectiveId, year }
  // Old links shared the lens but never the point.
  const lens = s.observerB ?? { figure: null, figureLock: null, role, access, evidence, diffusion: !!diffusion }
  return { ...lens, perspectiveId: s.compareB, year: s.linkDates ? year : s.yearB }
}

function pair(s: AppState, a: Viewer, b: Viewer): AppState {
  const { perspectiveId: compareB, year: yearB, ...observerB } = b
  return { ...s, ...a, compareB, yearB, observerB }
}

// Apply a whole transaction to the latest state. Linking copies from the
// current editor once, then edits propagate in either direction.
export function editViewer(s: AppState, side: Side, change: Partial<Viewer>, links = s.links ?? []): AppState {
  const source = { ...viewer(s, side), ...change }
  const target = viewer(s, side === 'A' ? 'B' : 'A')
  if (s.linkDates) target.year = source.year
  for (const key of links) {
    if (key === 'figure' && (source.figure?.lat !== target.figure?.lat || source.figure?.lon !== target.figure?.lon)) {
      target.figureLock = null
    }
    Object.assign(target, { [key]: source[key] })
  }
  return pair({ ...s, links }, ...sidePair(side, source, target))
}

const sidePair = (side: Side, source: Viewer, target: Viewer): [Viewer, Viewer] =>
  side === 'A' ? [source, target] : [target, source]

export function copyViewer(s: AppState, side: Side) {
  const v = viewer(s, side)
  return pair({ ...s, featureId: null }, v, v)
}

export function swapViewers(s: AppState) {
  return pair({ ...s, comparisonSide: s.comparisonSide === 'A' ? 'B' : 'A' }, viewer(s, 'B'), viewer(s, 'A'))
}
