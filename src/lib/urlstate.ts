import { isValidYear, MIN_YEAR, MAX_YEAR } from './years'

export type Mode = 'known' | 'recon' | 'actual' | 'transmission' | 'compare' | 'journey'
export type JourneyView = 'both' | 'location' | 'knowledge'
export interface AppState {
  perspectiveId: string; year: number; mode: Mode; featureId: string | null; includeCommunity: boolean; includePossible: boolean
  compareB: string; yearB: number; linkDates: boolean; layout: 'side' | 'overlay'
  journeyId: string | null; journeyT: number | null; journeyView: JourneyView; journeySeg: string | null
  worldMapId: string | null; worldMapAnn: string | null
  persona: string | null; personaB: string | null
  story: string | null; storyStep: number
}
export const DEFAULT_STATE: AppState = { perspectiveId: 'latin-europe', year: 1491, mode: 'known', featureId: null, includeCommunity: false, includePossible: false, compareB: 'han-china', yearB: 100, linkDates: true, layout: 'side', journeyId: null, journeyT: null, journeyView: 'both', journeySeg: null, worldMapId: null, worldMapAnn: null, persona: null, personaB: null, story: null, storyStep: 0 }

const MODES: Mode[] = ['known', 'recon', 'actual', 'transmission', 'compare', 'journey']
const JVIEWS: JourneyView[] = ['both', 'location', 'knowledge']
export function encodeState(s: AppState): string {
  const p = new URLSearchParams()
  p.set('p', s.perspectiveId); p.set('y', String(s.year)); p.set('m', s.mode)
  if (s.featureId) p.set('f', s.featureId)
  if (s.includeCommunity) p.set('c', '1')
  if (s.includePossible) p.set('pos', '1')
  if (s.mode === 'compare') { p.set('b', s.compareB); p.set('yb', String(s.yearB)); p.set('lk', s.linkDates ? '1' : '0'); p.set('lay', s.layout) }
  if (s.mode === 'journey' && s.journeyId) {
    p.set('j', s.journeyId)
    if (s.journeyT != null) p.set('jt', String(Math.round(s.journeyT * 100) / 100))
    if (s.journeyView !== 'both') p.set('jv', s.journeyView)
    if (s.journeySeg) p.set('js', s.journeySeg)
  }
  if (s.worldMapId) { p.set('wm', s.worldMapId); if (s.worldMapAnn) p.set('wa', s.worldMapAnn) }
  if (s.persona) { p.set('pe', s.persona); if (s.personaB) p.set('peb', s.personaB) }
  if (s.story) { p.set('st', s.story); if (s.storyStep) p.set('ss', String(s.storyStep)) }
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
  if (p.get('j')) out.journeyId = p.get('j')!
  const jt = parseFloat(p.get('jt') ?? ''); if (Number.isFinite(jt) && jt >= MIN_YEAR && jt <= MAX_YEAR) out.journeyT = jt
  const jv = p.get('jv') as JourneyView; if (JVIEWS.includes(jv)) out.journeyView = jv
  if (p.get('js')) out.journeySeg = p.get('js')
  if (p.get('wm')) out.worldMapId = p.get('wm'); if (p.get('wa')) out.worldMapAnn = p.get('wa')
  if (p.get('pe')) out.persona = p.get('pe'); if (p.get('peb')) out.personaB = p.get('peb')
  if (p.get('st')) { out.story = p.get('st'); const n = parseInt(p.get('ss') ?? '0', 10); out.storyStep = Number.isInteger(n) && n >= 0 ? n : 0 }
  return out
}

/** A persona is carried in the URL as "perspective,year,community(0|1),homeFeature". */
export function encodePersona(q: { perspectiveId: string; year: number; includeCommunity: boolean; homeFeatureId?: string | null }): string {
  return [q.perspectiveId, q.year, q.includeCommunity ? 1 : 0, q.homeFeatureId ?? ''].join(',')
}
export function decodePersona(v: string | null): { perspectiveId: string; year: number; includeCommunity: boolean; homeFeatureId: string | null } | null {
  if (!v) return null
  const [perspectiveId, y, c, h] = v.split(',')
  const year = parseInt(y, 10)
  if (!perspectiveId || !isValidYear(year)) return null
  return { perspectiveId, year, includeCommunity: c === '1', homeFeatureId: h || null }
}
