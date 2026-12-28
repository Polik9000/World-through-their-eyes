import { linkable, viewer, type Lens, type Link } from './comparison'
import { isValidYear, MIN_YEAR, MAX_YEAR } from './years'
import { encodePos, parsePos, type FigurePos } from './figure'
import { DEFAULT_ROLE, isRole, type RoleId } from './roles'
import { DEFAULT_EVIDENCE, isEvidence, isLocalId, type Evidence } from './local'

export type Mode = 'known' | 'recon' | 'actual' | 'transmission' | 'compare' | 'journey' | 'worldview'
export type JourneyView = 'both' | 'location' | 'knowledge'
export interface AppState {
  perspectiveId: string; year: number; mode: Mode; featureId: string | null; includeCommunity: boolean; includePossible: boolean
  comparisonSide: 'A' | 'B'
  observerB?: Lens | null; links?: Link[]
  compareB: string; yearB: number; linkDates: boolean; layout: 'side' | 'overlay'
  journeyId: string | null; journeyT: number | null; journeyView: JourneyView; journeySeg: string | null
  witness: string | null; modernView: boolean
  pairedView?: boolean; detailIndex?: number; alternatePlate?: boolean; plateStep?: number
  worldMapId: string | null; worldMapAnn: string | null
  persona: string | null; personaB: string | null
  scenario: string | null; scenarioB: string | null
  chain: string | null; chainStage: number
  story: string | null; storyStep: number
  /** the figure placed on the map (null = none) and primary role lens */
  figure: FigurePos | null; role: RoleId
  /** The observer's perspective chosen by hand: while set, moving the timeline does not switch it (placing or moving the figure clears it). */
  figureLock: string | null
  /** `reconstruction` (default): documented + modelled estimates, clearly distinguished. `attested`: only documented knowledge (strict research mode). */
  diffusion?: boolean
  evidence: Evidence
  access: import('./local').AccessScenario
}
export const DEFAULT_STATE: AppState = { observerB: null, links: [], diffusion: false, perspectiveId: 'latin-europe', year: 1491, mode: 'known', featureId: null, includeCommunity: false, includePossible: false, comparisonSide: 'A', compareB: 'han-china', yearB: 100, linkDates: true, layout: 'side', journeyId: null, journeyT: null, journeyView: 'both', journeySeg: null, witness: null, modernView: false, worldMapId: null, worldMapAnn: null, persona: null, personaB: null, scenario: null, scenarioB: null, chain: null, chainStage: 0, story: null, storyStep: 0, figure: null, figureLock: null, role: DEFAULT_ROLE, access: 'baseline', evidence: DEFAULT_EVIDENCE }

const MODES: Mode[] = ['known', 'recon', 'actual', 'transmission', 'compare', 'journey', 'worldview']
const JVIEWS: JourneyView[] = ['both', 'location', 'knowledge']
export function encodeState(s: AppState): string {
  const p = new URLSearchParams()
  p.set('p', s.perspectiveId); p.set('y', String(s.year)); p.set('m', s.mode)
  if (s.featureId) p.set('f', s.featureId)
  if (s.includeCommunity) p.set('c', '1')
  if (s.includePossible) p.set('pos', '1')
  if (s.mode === 'compare' && s.featureId && s.comparisonSide === 'B') p.set('bf', '1')
  if (s.mode === 'compare') {
    const b = viewer(s, 'B')
    p.set('b', s.compareB); p.set('yb', String(b.year)); p.set('lk', s.linkDates ? '1' : '0'); p.set('lay', s.layout)
    if (b.figure) {
      p.set('fgb', encodePos(b.figure))
      if (b.figureLock) p.set('fgpb', b.figureLock)
    }
    // Explicit defaults distinguish independent B from legacy shared settings.
    p.set('rlb', b.role)
    p.set('accessb', b.access)
    p.set('evb', b.evidence)
    p.set('kdb', b.diffusion ? '1' : '0')
    if (s.links?.length) p.set('sync', s.links.join(','))
  }
  if (s.mode === 'journey' && s.journeyId) {
    p.set('j', s.journeyId)
    if (s.journeyT != null) p.set('jt', String(Math.round(s.journeyT * 100) / 100))
    if (s.journeyView !== 'both') p.set('jv', s.journeyView)
    if (s.journeySeg) p.set('js', s.journeySeg)
  }
  if (s.mode === 'worldview') {
    if (s.witness) p.set('wv', s.witness)
    if (s.pairedView) p.set('wvm', '2')
    else if (s.modernView) p.set('wvm', '1')
    if (s.detailIndex) p.set('wvd', String(s.detailIndex + 1))
    if (s.alternatePlate) p.set('wvx', '1')
    if (s.plateStep != null) p.set('wvs', String(s.plateStep + 1))
  }
  if (s.worldMapId) { p.set('wm', s.worldMapId); if (s.worldMapAnn) p.set('wa', s.worldMapAnn) }
  if (s.persona) { p.set('pe', s.persona); if (s.personaB) p.set('peb', s.personaB) }
  if (s.scenario) { p.set('sc', s.scenario); if (s.scenarioB) p.set('scb', s.scenarioB) }
  if (s.chain) { p.set('ch', s.chain); if (s.chainStage > 0) p.set('chs', String(s.chainStage)) }
  if (s.story) { p.set('st', s.story); if (s.storyStep) p.set('ss', String(s.storyStep)) }
  if (s.diffusion) p.set('kd','1')
  if (s.access && s.access !== 'baseline') p.set('access',s.access)
  if (s.evidence !== DEFAULT_EVIDENCE) p.set('ev', s.evidence)
  if (s.figure) { p.set('fg', encodePos(s.figure)); if (s.role !== DEFAULT_ROLE) p.set('rl', s.role); if (s.figureLock) p.set('fgp', s.figureLock) }
  else if (s.mode === 'compare' && s.role !== DEFAULT_ROLE) p.set('rl', s.role)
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
  if (out.mode === 'compare' && out.featureId && p.get('bf') === '1') out.comparisonSide = 'B'
  if (p.get('b')) out.compareB = p.get('b')!
  if (isValidYear(yb)) out.yearB = yb
  if (p.get('lk')) out.linkDates = p.get('lk') === '1'
  if (p.get('lay') === 'overlay' || p.get('lay') === 'side') out.layout = p.get('lay') as 'side' | 'overlay'
  if (p.get('j')) out.journeyId = p.get('j')!
  const jt = parseFloat(p.get('jt') ?? ''); if (Number.isFinite(jt) && jt >= MIN_YEAR && jt <= MAX_YEAR) out.journeyT = jt
  const jv = p.get('jv') as JourneyView; if (JVIEWS.includes(jv)) out.journeyView = jv
  if (p.get('js')) out.journeySeg = p.get('js')
  if (out.mode === 'worldview') {
    const witness = p.get('wv')
    if (witness && /^[a-z0-9-]{1,60}$/.test(witness)) out.witness = witness
    out.modernView = p.get('wvm') === '1'
    if (p.get('wvm') === '2') out.pairedView = true
    if (/^[1-3]$/.test(p.get('wvd') ?? '')) out.detailIndex = Number(p.get('wvd')) - 1
    if (p.get('wvx') === '1') out.alternatePlate = true
    if (/^[1-7]$/.test(p.get('wvs') ?? '')) out.plateStep = Number(p.get('wvs')) - 1
  }
  if (p.get('wm')) out.worldMapId = p.get('wm'); if (p.get('wa')) out.worldMapAnn = p.get('wa')
  if (p.get('pe')) out.persona = p.get('pe'); if (p.get('peb')) out.personaB = p.get('peb')
  if (p.get('ch') && /^[a-z0-9-]+$/.test(p.get('ch')!)) { out.chain = p.get('ch'); const n = parseInt(p.get('chs') ?? '0', 10); out.chainStage = Number.isInteger(n) && n >= 0 && n < 50 ? n : 0 }
  if (p.get('sc')) out.scenario = p.get('sc'); if (p.get('scb')) out.scenarioB = p.get('scb')
  if (p.get('st')) { out.story = p.get('st'); const n = parseInt(p.get('ss') ?? '0', 10); out.storyStep = Number.isInteger(n) && n >= 0 ? n : 0 }
  // Source locks are meaningful only with their matching documentary ID.
  // Local locks are checked against the dated candidates after data load.
  const validLock = (id: string | null, perspective: string) =>
    id && /^[a-z0-9:~_-]{1,90}$/i.test(id) && (isLocalId(id) || id === perspective) ? id : null
  const fg = parsePos(p.get('fg'))
  if (fg) {
    out.figure = fg
    const lock = validLock(p.get('fgp'), out.perspectiveId ?? DEFAULT_STATE.perspectiveId)
    if (lock) out.figureLock = lock
  }
  if (fg || out.mode === 'compare') {
    const role = p.get('rl')
    if (isRole(role)) out.role = role
  }
  if (p.get('kd') === '1') out.diffusion = true
  const access = p.get('access')
  if (access === 'connected' || access === 'restricted') out.access = access
  const ev = p.get('ev'); if (isEvidence(ev)) out.evidence = ev
  if (out.mode === 'compare') {
    const figure = parsePos(p.get('fgb')), lock = p.get('fgpb')
    const role = p.get('rlb'), accessB = p.get('accessb'), evidence = p.get('evb')
    out.observerB = {
      figure, figureLock: figure && validLock(lock, out.compareB ?? DEFAULT_STATE.compareB),
      role: isRole(role) ? role : out.role ?? DEFAULT_ROLE,
      access: accessB === 'restricted' || accessB === 'connected' || accessB === 'baseline' ? accessB : out.access ?? 'baseline',
      evidence: isEvidence(evidence) ? evidence : out.evidence ?? DEFAULT_EVIDENCE,
      diffusion: p.has('kdb') ? p.get('kdb') === '1' : !!out.diffusion,
    }
    const sync = p.get('sync')?.split(',')
    out.links = linkable.filter(k => sync?.includes(k))
  }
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

/**
 * A scenario side is carried in the URL as one string. Template: "t~templateId~year~literacy~networks~travel" (networks "*" = the template's
 * defaults; lists are comma separated). Documented individual: "p~perspectiveId~year". Unknown ids decode fine and are answered by the engine as unsupported.
 */
export type ScenarioSideState = { kind: 't'; templateId: string; year: number; literacy: 'literate' | 'not_literate' | 'unspecified'; networks: string[] | null; travel: string[] } | { kind: 'p'; perspectiveId: string; year: number }
export function encodeScenarioSide(s: ScenarioSideState): string {
  if (s.kind === 'p') return ['p', s.perspectiveId, s.year].join('~')
  return ['t', s.templateId, s.year, s.literacy, s.networks === null ? '*' : s.networks.join(','), s.travel.join(',')].join('~')
}
export function decodeScenarioSide(v: string | null): ScenarioSideState | null {
  if (!v) return null
  const [k, id, y, lit, nets, travel] = v.split('~')
  const year = parseInt(y, 10)
  if (!id || !isValidYear(year)) return null
  if (k === 'p') return { kind: 'p', perspectiveId: id, year }
  if (k !== 't') return null
  const literacy = lit === 'literate' || lit === 'not_literate' || lit === 'unspecified' ? lit : 'unspecified'
  const list = (x: string | undefined) => (x ? x.split(',').filter(Boolean) : [])
  return { kind: 't', templateId: id, year, literacy, networks: nets === undefined || nets === '*' ? null : list(nets), travel: list(travel) }
}
