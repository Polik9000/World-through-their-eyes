import { isValidYear } from './years'

export type Mode = 'known' | 'recon' | 'actual' | 'transmission' | 'compare'
export interface AppState {
  perspectiveId: string; year: number; mode: Mode; featureId: string | null; includeCommunity: boolean; includePossible: boolean
  compareB: string; yearB: number; linkDates: boolean; layout: 'side' | 'overlay'
}
export const DEFAULT_STATE: AppState = { perspectiveId: 'latin-europe', year: 1491, mode: 'known', featureId: null, includeCommunity: false, includePossible: false, compareB: 'han-china', yearB: 100, linkDates: true, layout: 'side' }

const MODES: Mode[] = ['known', 'recon', 'actual', 'transmission', 'compare']
export function encodeState(s: AppState): string {
  const p = new URLSearchParams()
  p.set('p', s.perspectiveId); p.set('y', String(s.year)); p.set('m', s.mode)
  if (s.featureId) p.set('f', s.featureId)
  if (s.includeCommunity) p.set('c', '1')
  if (s.includePossible) p.set('pos', '1')
  if (s.mode === 'compare') { p.set('b', s.compareB); p.set('yb', String(s.yearB)); p.set('lk', s.linkDates ? '1' : '0'); p.set('lay', s.layout) }
  return p.toString()
}
export function decodeState(hash: string): Partial<AppState> {
  const p = new URLSearchParams(hash.replace(/^#/, ''))
  const out: Partial<AppState> = {}
  const y = parseInt(p.get('y') ?? '', 10), yb = parseInt(p.get('yb') ?? '', 10)
  if (p.get('p')) out.perspectiveId = p.get('p')!
  if (isValidYear(y)) out.year = y
  const m = p.get('m') as Mode
  if (MODES.includes(m)) out.mode = m
  if (p.get('f')) out.featureId = p.get('f')
  if (p.get('c') === '1') out.includeCommunity = true
  if (p.get('pos') === '1') out.includePossible = true
  if (p.get('b')) out.compareB = p.get('b')!
  if (isValidYear(yb)) out.yearB = yb
  if (p.get('lk')) out.linkDates = p.get('lk') === '1'
  if (p.get('lay') === 'overlay' || p.get('lay') === 'side') out.layout = p.get('lay') as 'side' | 'overlay'
  return out
}
