import World, { home, detailCamera, overviewCamera, type WorldCamera } from './components/World'
import { Folio } from './components/Folio'
import { CLASS_KEYS, PALETTE } from './lib/palette'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapView, { type JourneyMapView, type MapViewState, type TxView } from './components/MapView'
import JourneyPanel from './components/JourneyPanel'
import Timeline, { YearField, type StripBar } from './components/Timeline'
import PerspectivePanel from './components/PerspectivePanel'
import InfoPanel from './components/InfoPanel'
import Legend from './components/Legend'
import SearchBox from './components/SearchBox'
import Gallery from './components/Gallery'
import { lazy, Suspense } from 'react'
const StoryPanel = lazy(() => import('./components/StoryPanel'))
const PersonaPanel = lazy(() => import('./components/PersonaPanel'))
const ScenarioPanel = lazy(() => import('./components/ScenarioPanel'))
const ChainPanel = lazy(() => import('./components/ChainPanel'))
const WorldMapViewer = lazy(() => import('./components/WorldMapViewer'))
import About from './components/About'
import FigurePanel from './components/FigurePanel'
import { loadCsDict, setDataLocale, translate, type Dict } from './lib/l10n'
import { figureAt, figureChangeYears, formatPos, ROLES, type FigurePos, type RoleId } from './lib/figure'
import { buildObserver, isLocalId, localIdOf, areaFeatureId, observerChangeYears, observerFromId, perspectiveFor, zoneIdOf, type LocalCtx, type Observer } from './lib/local'
import { activeAt, areaOf, cultureStrip, locate, nearestHabitable, txt, zoneOf } from './lib/settlement'
import type { Feature, Perspective } from './lib/types'
import CoveragePanel from './components/CoveragePanel'
import CompareSummary from './components/CompareSummary'
import CompareKey from './components/CompareKey'
import { loadAll, loadJourneys, type Loaded } from './lib/data'
import { knownStopIds, reachedStopIds, stepFrom } from './lib/journey'
import { isEarthReferenced, type Journey } from './lib/types'
import { buildIndex, changeYears, compareResolutions, resolveKnowledge, type Resolution } from './lib/resolve'
import { styleCompare, styleResolution, labelFor, labelsForStyles } from './lib/styles'
import CosmologyDiagram from './components/CosmologyDiagram'
import { catalogOf } from './lib/coverage'
import { bare, firstView, openView, preferences, savedView, VIEW_KEY } from './lib/preferences'
import { DEFAULT_STATE, decodeState, encodeState, type AppState, type Mode } from './lib/urlstate'
import type { Theme } from './lib/palette'
import type { Key } from './i18n'
import { LANGS, makeT, type Lang } from './i18n'
import { MAX_YEAR, MIN_YEAR, addYears, formatYear, setYearLocale, fromAstronomical, toAstronomical } from './lib/years'
import type { FeatureStyle } from './lib/palette'

const MODES: { id: Mode; key: 'modeKnown' | 'modeReconstruction' | 'modeActual' | 'modeTransmission' | 'modeCompare' | 'modeJourney'; hint: 'modeKnownHint' | 'modeReconHint' | 'modeActualHint' | 'modeTransHint' | 'modeCompareHint' | 'modeJourneyHint' }[] = [
  { id: 'known', key: 'modeKnown', hint: 'modeKnownHint' }, { id: 'recon', key: 'modeReconstruction', hint: 'modeReconHint' }, { id: 'actual', key: 'modeActual', hint: 'modeActualHint' },
  { id: 'transmission', key: 'modeTransmission', hint: 'modeTransHint' }, { id: 'compare', key: 'modeCompare', hint: 'modeCompareHint' }, { id: 'journey', key: 'modeJourney', hint: 'modeJourneyHint' },
]
const EMPTY = new Map<string, FeatureStyle>()
const fade = (m: Map<string, FeatureStyle>, k: number) => new Map([...m].map(([id, s]) => [id, { ...s, opacity: s.opacity * k }]))

export default function App() {
  const [dataRaw, setData] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [s, setS] = useState<AppState>(() => bare(location.hash) ? firstView : { ...DEFAULT_STATE, ...decodeState(location.hash) })
  const [theme, setTheme] = useState<Theme>(() => preferences.getItem('wtte-theme') === 'light' ? 'light' : 'dark')
  const [lang, setLang] = useState<Lang>(() => preferences.getItem('wtte-lang') === 'cs' || (!preferences.getItem('wtte-lang') && navigator.language.toLowerCase().startsWith('cs')) ? 'cs' : 'en')
  // Czech text for the whole dataset: the dictionary is fetched once; until it arrives the English text shows.
  const [csDict, setCsDict] = useState<Dict | null>(null)
  useEffect(() => { if (lang === 'cs' && !csDict) loadCsDict().then(setCsDict).catch(() => {}) }, [lang, csDict])
  const data = useMemo<Loaded | null>(() => dataRaw && lang === 'cs' && csDict ? { ...dataRaw, atlas: translate(dataRaw.atlas, csDict) } : dataRaw, [dataRaw, lang, csDict])
  const [placing, setPlacing] = useState(false)
  const [sheet, setSheet] = useState<'none' | 'persp' | 'info'>(()=>decodeState(location.hash).featureId?'info':'none')
  const [panel, setPanel] = useState<'persp' | 'discover' | 'layers' | 'settings' | 'time' | 'roles' | 'help' | null>(null)
  const [detailHidden, setDetailHidden] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const [cam, setCam] = useState<WorldCamera>(home)
  const [projection, setProjection] = useState<'world' | 'detail' | 'globe'>(() => preferences.getItem('wtte-projection') === 'detail' ? 'detail' : 'world')
  const [evidenceLevel, setEvidenceLevel] = useState(0)
  useEffect(()=>{preferences.setItem('wtte-projection',projection==='world'?'world':'detail')},[projection])
  const displayYear = (year: number) => lang === 'cs' ? Math.abs(year) + (year < 0 ? ' př. n. l.' : ' n. l.') : formatYear(year)
  // The perspective catalogue is opened contextually instead of occupying a permanent sidebar.
  const [legendOpen, setLegendOpen] = useState(false)
  const [gallery, setGallery] = useState(false), [about, setAbout] = useState(false), [coverage, setCoverage] = useState(false)
  const [storyMenu, setStoryMenu] = useState(false)
  const [intro, setIntro] = useState(() => !preferences.getItem('wtte-intro') && !location.hash.replace('#', '').replace('/', ''))
  const [bannerOpen, setBannerOpen] = useState(() => preferences.getItem('wtte-banner') !== 'closed')
  // Bottom sheet on phones: peek (name only) / half / full. Ignored on wide screens, where the record is a side column.
  const narrow = () => window.matchMedia('(max-width: 899px)').matches
  const [snap, setSnap] = useState<'peek' | 'half' | 'full'>(() => (narrow() ? 'peek' : 'half'))
  const sheetDrag = useRef<{ y: number; id: number } | null>(null)
  const [fog, setFog] = useState(false), [globe, setGlobe] = useState(false)
  const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(50)
  const [txSel, setTxSel] = useState<string | null>(null)
  const [journeys, setJourneys] = useState<Journey[] | null>(null)
  const [jspeed, setJspeed] = useState(1)
  const [view, setView] = useState<MapViewState | undefined>()
  const [fit, setFit] = useState(0)
  const [noWebGL, setNoWebGL] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  setYearLocale(lang); setDataLocale(lang)
  const t = useMemo(() => makeT(lang), [lang])

  const known = useCallback((id: string) => !!dataRaw?.atlas.perspectives.some(p => p.id === id), [dataRaw])
  useEffect(() => {
    let cancelled = false
    loadAll().then(loaded => {
      if (cancelled) return
      setS(openView(location.hash, id => loaded.atlas.perspectives.some(p => p.id === id)))
      setData(loaded)
    }).catch(e => { if (!cancelled) setError(String(e)) })
    return () => { cancelled = true }
  }, [])
  useEffect(() => {
    if (!dataRaw || playing) return
    const value = savedView(s, known)
    if (value && value !== preferences.getItem(VIEW_KEY)) preferences.setItem(VIEW_KEY, value)
  }, [known, dataRaw, playing, s])
  useEffect(() => { document.documentElement.dataset.theme = theme; preferences.setItem('wtte-theme', theme) }, [theme])
  useEffect(() => { document.documentElement.lang = lang; preferences.setItem('wtte-lang', lang) }, [lang])
  // While a journey plays the URL is not rewritten every frame; it is updated when playback pauses.
  const routeKey = (x: AppState) => JSON.stringify([x.perspectiveId,x.mode,x.featureId,x.compareB,x.layout,x.journeyId,x.journeySeg,x.worldMapId,x.worldMapAnn,x.persona,x.personaB,x.scenario,x.scenarioB,x.chain,x.chainStage,x.story,x.storyStep,x.role])
  const lastRoute = useRef('')
  useEffect(() => {
    const restore = () => { const next = openView(location.hash, known)
      lastRoute.current = routeKey(next); setPlaying(false); setIntro(false); setPanel(null); setDetailHidden(false); setSheet(next.featureId ? 'info' : 'none'); setS(next) }
    window.addEventListener('popstate',restore); window.addEventListener('hashchange',restore)
    return () => {window.removeEventListener('popstate',restore);window.removeEventListener('hashchange',restore)}
  },[known])
  useEffect(() => { if (!dataRaw || playing) return
    const key = routeKey(s), hash = '#' + encodeState(s)
    if (location.hash !== hash) {
      // Do not trap Back on an unsupported projection or comparison.
      const recovering = noWebGL && s.mode === 'known' && decodeState(location.hash).mode !== 'known'
      history[!recovering && lastRoute.current && key !== lastRoute.current ? 'pushState' : 'replaceState'](null,'',hash)
    }
    lastRoute.current=key
  },[s,playing,dataRaw,noWebGL])
  useEffect(() => {setEvidenceLevel(0);setDetailHidden(false)},[s.featureId])
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 4500); return () => clearTimeout(id) }, [toast])
  // The same hash navigation can dispatch both popstate and hashchange.
  // Keep the fallback active even if a second event restores the failed mode.
  useEffect(() => {
    if (!noWebGL || (projection === 'world' && s.mode === 'known')) return
    setPlaying(false)
    setTxSel(null)
    setProjection('world')
    setGlobe(false)
    setS(old => ({ ...old, mode: 'known' }))
    setToast(t('webglFallback'))
  }, [noWebGL, projection, s, t])
  const patch = useCallback((p: Partial<AppState>) => setS((o) => ({ ...o, ...p })), [])
  const setYear = useCallback((y: number) => setS((o) => {
    const yy = Math.max(MIN_YEAR, Math.min(MAX_YEAR, y))
    return { ...o, year: yy, ...(o.mode === 'journey' ? { journeyT: yy } : {}), ...(o.linkDates ? { yearB: yy } : {}) }
  }), [])
  // Journey time is fractional; the knowledge year is its integer part.
  const setJT = useCallback((t: number) => setS((o) => ({ ...o, journeyT: t, year: Math.floor(t), ...(o.linkDates ? { yearB: Math.floor(t) } : {}) })), [])

  const index = useMemo(() => (data ? buildIndex(data.atlas) : null), [data])
  const claimsById = useMemo(() => new Map((data?.atlas.claims ?? []).map((c) => [c.id, c])), [data])
  useEffect(() => { if (s.mode === 'journey' && !journeys) loadJourneys().then(setJourneys).catch((e) => setError(String(e))) }, [s.mode, journeys])
  const journey = useMemo(() => (s.mode === 'journey' && journeys ? journeys.find((j) => j.id === s.journeyId) ?? null : null), [s.mode, journeys, s.journeyId])
  useEffect(() => { if (journey) setFit((n) => n + 1) }, [journey?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // Entering Journey mode (or opening a link to it) picks the traveller of the current perspective, else the first journey.
  useEffect(() => {
    if (s.mode !== 'journey' || !journeys || !data) return
    const cur = journeys.find((j) => j.id === s.journeyId)
    // A malformed link never leaves the journey in a broken state: unknown segment ids are dropped and the time is clamped into the journey.
    const segOk = !s.journeySeg || !!cur?.segments.some((x) => x.id === s.journeySeg)
    const inRange = !!cur && s.journeyT != null && s.journeyT >= cur.startYear && s.journeyT <= cur.endYear
    if (cur && inRange && segOk && s.perspectiveId === cur.perspectiveId && s.year === Math.floor(s.journeyT!)) return
    const j = cur ?? journeys.find((x) => x.perspectiveId === s.perspectiveId) ?? journeys[0]
    if (!j) return
    const t = Math.min(j.endYear, Math.max(j.startYear, s.journeyT ?? j.startYear))
    setS((o) => ({ ...o, journeyId: j.id, journeyT: t, perspectiveId: j.perspectiveId, year: Math.floor(t), journeySeg: j.segments.some((x) => x.id === o.journeySeg) ? o.journeySeg : null }))
  }, [s.mode, journeys, data, s.journeyId, s.journeyT, s.perspectiveId, s.journeySeg, s.year])
  const opts = useMemo(() => ({ includeCommunity: s.includeCommunity, includePossible: s.includePossible }), [s.includeCommunity, s.includePossible])
  const yearB = s.linkDates ? s.year : s.yearB
  // ---- who is looking: the perspective is DERIVED, never stored and patched by an effect ----------------------------------------------------------------
  // With a figure on the map (and no hand-made choice of a documented perspective) the perspective is the local person at that place, year and role.
  // Where no one lived (open sea, ice, not yet settled, beyond the model's range) there is NO perspective: the map says so and shows nothing of the previous one.
  const localCtx = useMemo<LocalCtx | null>(() => (index && data ? { index, S: data.settlement, geometry: data.geometry, access: s.access } : null), [index, data, s.access])
  const lock = s.figure ? s.figureLock : null
  const lockDoc = lock && !isLocalId(lock) ? lock : null
  const figureRes = useMemo(() => (localCtx && data && s.figure ? figureAt(localCtx, data.land, s.figure, s.year, s.role, s.evidence, lang, lock && isLocalId(lock) ? zoneIdOf(lock) : null, !playing) : null), [localCtx, data, s.figure, s.year, s.role, s.evidence, lang, lock, playing])
  const lockLocalOk = !!lock && isLocalId(lock) && !!figureRes?.candidates.some((z) => z.id === zoneIdOf(lock))
  // A hand-made choice only holds while it is the perspective on the map (documented) or still applies here and now (local).
  useEffect(() => { if (s.figureLock && (!s.figure || (lockDoc && lockDoc !== s.perspectiveId) || (isLocalId(s.figureLock) && figureRes && !lockLocalOk))) setS((o) => (o.figureLock ? { ...o, figureLock: null } : o)) }, [s.figureLock, s.figure, s.perspectiveId, figureRes, lockDoc, lockLocalOk])
  // Journey mode shows a traveller's own route; a documented perspective chosen by hand is not the figure's view either.
  const figureDrives = !!s.figure && s.mode !== 'journey' && !lockDoc
  const NONE_ID = 'local:none'
  const nonePerspective = useMemo<Perspective>(() => ({ id: NONE_ID, type: 'community', name: t('fgNoPerspName'), shortName: t('fgNoPerspShort'), existsFrom: MIN_YEAR, existsTo: MAX_YEAR, existenceNote: '', description: '' }), [t])
  const pidA = figureDrives ? (figureRes?.observer?.id ?? NONE_ID) : lockDoc ?? s.perspectiveId
  // One side of the map (A, or B in compare): a documented perspective, a local person of a society, or nobody.
  const resolveSide = useCallback((id: string, year: number, given: Observer | null): { res: Resolution; persp?: Perspective; obs: Observer | null } => {
    if (!index || !data || !localCtx) return { res: { perspectiveId: id, year, exists: false, features: new Map() }, obs: null }
    if (given) return { res: given.resolution, persp: given.perspective, obs: given }
    if (id === NONE_ID) return { res: { perspectiveId: id, year, exists: true, features: new Map() }, persp: nonePerspective, obs: null }
    if (isLocalId(id)) {
      const zone = zoneOf(data.settlement, zoneIdOf(id))
      if (!zone) return { res: { perspectiveId: id, year, exists: false, reason: 'Unknown perspective', features: new Map() }, obs: null }
      const persp = perspectiveFor(zone, data.settlement, lang)
      if (!activeAt(zone, year)) return { res: { perspectiveId: id, year, exists: false, reason: `${persp.name} is only modelled for ${formatYear(zone.from)} – ${formatYear(zone.to)}`, features: new Map() }, persp, obs: null }
      const obs = buildObserver(localCtx, zone, year, s.role, s.evidence, lang)
      return { res: obs.resolution, persp: obs.perspective, obs }
    }
    return { res: resolveKnowledge(index, id, year, opts), persp: data.atlas.perspectives.find((p) => p.id === id), obs: null }
  }, [index, data, localCtx, nonePerspective, opts, lang, s.role, s.evidence])
  const sideA = useMemo(() => resolveSide(pidA, s.year, figureDrives ? figureRes?.observer ?? null : null), [resolveSide, pidA, s.year, figureDrives, figureRes])
  const sideB = useMemo(() => (s.mode === 'compare' ? resolveSide(s.compareB, yearB, null) : null), [resolveSide, s.mode, s.compareB, yearB])
  const resA = index ? sideA.res : null, resB = sideB?.res ?? null
  // Only the modes that draw the chosen perspective's own knowledge are the figure's view; in journey and actual the map is something else.
  const observerView = s.mode === 'known' || s.mode === 'recon' || s.mode === 'transmission' || s.mode === 'compare'
  const noPerspective = figureDrives && !figureRes?.observer
  // Placing or moving the figure hands control back to the observer: any manual choice is cleared, and a running comparison keeps A as the figure.
  const placeFigure = useCallback((p: FigurePos) => { setPlacing(false); setS((o) => ({ ...o, figure: p, figureLock: null })) }, [])
  // A place where nobody lived (open sea, ice sheet) keeps the figure where the person put it, so that such places can be explored; the move to the nearest inhabited place is offered, never forced.
  const [undoMove, setUndoMove] = useState<{ from: FigurePos; msg: string } | null>(null)
  useEffect(() => { if (!undoMove) return; const id = setTimeout(() => setUndoMove(null), 9000); return () => clearTimeout(id) }, [undoMove])
  const moveToNearest = useCallback((n: FigurePos & { km: number }) => {
    const from = s.figure; if (!from) return
    setUndoMove({ from, msg: t('fgMoved').replace('{from}', formatPos(from)).replace('{to}', formatPos(n)).replace('{km}', String(n.km)) })
    setS((o) => ({ ...o, figure: { lon: n.lon, lat: n.lat }, figureLock: null }))
  }, [s.figure, t])
  // Knowledge areas of the reconstruction layer are map features too: they get a name (in the interface language) and an approximate-region record.
  const names = useMemo(() => new Map<string, string>([...(data?.atlas.features ?? []).map((f) => [f.id, f.modernName] as [string, string]), ...(data?.settlement.areas ?? []).map((a) => [areaFeatureId(a.id), txt(a.name, lang)] as [string, string])]), [data, lang])
  const featureMap = useMemo(() => {
    const m = new Map<string, Feature>((data?.atlas.features ?? []).map((f) => [f.id, f]))
    for (const a of data?.settlement.areas ?? []) m.set(areaFeatureId(a.id), { id: areaFeatureId(a.id), modernName: txt(a.name, lang), geometryRef: areaFeatureId(a.id), geometryQuality: 'approximate_region', geometryNotes: '' } as unknown as Feature)
    return m
  }, [data, lang])
  const cat = useMemo(() => catalogOf(data?.geometry ?? { features: [] }), [data])
  const cmp = useMemo(() => (resA && resB ? compareResolutions(resA, resB) : null), [resA, resB])
  // Styles are memoised: during journey playback the page re-renders every frame, and feature-state must not be rewritten each time.
  const vis = useMemo(() => {
    if (!resA || !data) return null
    const cmpMode = s.mode === 'compare', ov = cmpMode && s.layout === 'overlay' && resB
    let stylesA = EMPTY, stylesB = EMPTY, labelsA = new Map<string, string>(), labelsB = new Map<string, string>()
    if (s.mode === 'known' || s.mode === 'recon' || s.mode === 'transmission' || (s.mode === 'journey' && s.journeyView !== 'location')) { stylesA = styleResolution(resA, theme, featureMap, cat); labelsA = labelsForStyles(stylesA, labelFor(resA, names)) }
    if (s.mode === 'recon' || s.mode === 'transmission') stylesA = fade(stylesA, s.mode === 'recon' ? 0.55 : 0.4)
    if (cmpMode && resB) {
      if (ov) { const c = styleCompare(resA, resB, theme, cat); stylesA = c.styles; labelsA = labelsForStyles(c.styles, labelFor(resA, names), labelFor(resB, names)) }
      else { stylesA = styleResolution(resA, theme, featureMap, cat); labelsA = labelsForStyles(stylesA, labelFor(resA, names)); stylesB = styleResolution(resB, theme, featureMap, cat); labelsB = labelsForStyles(stylesB, labelFor(resB, names)) }
    }
    return { stylesA, stylesB, labelsA, labelsB }
  }, [resA, resB, data, s.mode, s.layout, s.journeyView, theme, featureMap, names, cat])
  const perspective = sideA.persp
  // Years at which the picture changes for this perspective (documented claims, or for a figure: the societies, exchange networks and records at that place).
  const yearsOf = useCallback((id: string): number[] => {
    if (!index || !localCtx || !data) return []
    if (figureDrives && s.figure) return figureChangeYears(localCtx, data.land, s.figure, s.role)
    if (isLocalId(id)) { const z = id === NONE_ID ? undefined : zoneOf(data.settlement, zoneIdOf(id)); return z ? observerChangeYears(localCtx, z) : [] }
    return changeYears(index, id)
  }, [index, localCtx, data, figureDrives, s.figure, s.role])
  // First year with documented claims inside the modelled period: before it the map is empty because nothing is recorded, not because nothing was known.
  const firstEvidence = useMemo(() => { if (!index || !perspective || figureDrives) return null; const cy = yearsOf(perspective.id).filter((c) => c >= perspective.existsFrom && c <= perspective.existsTo); return cy[0] ?? null }, [index, perspective, yearsOf, figureDrives])
  // A figure stays where it is while time runs over the whole range of the model: the society changes, not the place.
  const playFrom = figureDrives && data ? data.settlement.range.from : perspective ? Math.max(MIN_YEAR, perspective.existsFrom, firstEvidence ?? perspective.existsFrom) : MIN_YEAR
  // Perspectives that do have evidence in the chosen year: offered when the current one shows an empty map.
  const emptyMap = !!resA && (!resA.exists || resA.features.size === 0) && !figureDrives
  const alternatives = useMemo(() => {
    if (!index || !data || !emptyMap || s.mode === 'actual') return []
    return data.atlas.perspectives.filter((p) => p.type !== 'aggregate' && p.id !== pidA && p.existsFrom <= s.year && s.year <= p.existsTo)
      .map((p) => ({ p, n: resolveKnowledge(index, p.id, s.year, opts).features.size })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 4).map((x) => x.p)
  }, [index, data, emptyMap, s.year, pidA, s.mode, opts])
  // Whose people lived at the figure's place over the centuries (colour strip under the timeline).
  const strip = useMemo<StripBar[]>(() => {
    if (!data || !s.figure || !figureDrives) return []
    return cultureStrip(data.settlement, data.land, s.figure).map((g) => {
      const z = g.zoneId ? zoneOf(data.settlement, g.zoneId) : undefined
      const area = z?.generic ? areaOf(data.settlement, z.areaIds[0]) : undefined
      return { from: g.from, to: g.to, id: g.zoneId, certainty: g.certainty, generic: g.generic, name: z ? (area ? txt(area.name, lang) : txt(z.name, lang)) : t('fgNoPerspShort'), current: s.year >= g.from && s.year <= g.to }
    })
  }, [data, s.figure, figureDrives, s.year, lang, t])
  const tlRef = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = tlRef.current; if (!el) return; const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--tl-h', el.offsetHeight + 'px')); ro.observe(el); return () => ro.disconnect() })
  // Entering compare: collapse the legend, and never default pane B to a perspective that does not exist at that date.
  useEffect(() => { if (s.mode === 'compare') setLegendOpen(false); else if(s.mode==='transmission') setLegendOpen(true) }, [s.mode])
  useEffect(() => {
    if (!data || s.mode !== 'compare') return
    const ok = (id: string) => { if (isLocalId(id)) { const z = zoneOf(data.settlement, zoneIdOf(id)); return !!z && activeAt(z, yearB) } const q = data.atlas.perspectives.find((x) => x.id === id); return !!q && q.existsFrom <= yearB && yearB <= q.existsTo }
    if (ok(s.compareB) && s.compareB !== pidA) return
    const alt = data.atlas.perspectives.find((x) => x.type !== 'aggregate' && x.id !== pidA && ok(x.id))
    if (alt) patch({ compareB: alt.id })
    // deliberately only on entering compare: later explicit choices of B are respected (pane shows "not modelled")
  }, [data, s.mode]) // eslint-disable-line

  // ---- selecting perspectives: out-of-range selections jump to a year inside the modelled period, and say so ----
  const goTo = useCallback((id: string, year?: number, auto = false) => {
    if (!data || !index) return
    const p = data.atlas.perspectives.find((x) => x.id === id)
    if(!p) return
    let y = year ?? s.year
    const jEntry = s.mode === 'journey' ? data.atlas.journeyIndex?.find((e) => e.perspectiveId === id) : undefined
    if (jEntry) y = Math.floor(jEntry.startYear)
    if (y < p.existsFrom || y > p.existsTo) {
      const cy = changeYears(index, id).filter((c) => c >= p.existsFrom && c <= p.existsTo)
      const target = y < p.existsFrom ? (cy[0] ?? p.existsFrom) : (cy[cy.length - 1] ?? p.existsTo)
      setToast(t('p6JumpedToast').replace('{name}', p.shortName).replace('{from}', displayYear(p.existsFrom)).replace('{to}', displayYear(p.existsTo)).replace('{year}', displayYear(target)))
      y = target
    }
    setTxSel(null)
    setS((o) => ({ ...o, perspectiveId: id, year: y, ...(o.linkDates ? { yearB: y } : {}), featureId: null, ...(auto ? { figureLock: null } : { figureLock: o.figure ? id : null }),
      ...(o.mode === 'journey' ? (jEntry ? { journeyId: jEntry.id, journeyT: jEntry.startYear, journeySeg: null } : { mode: 'known' as Mode, journeyId: null, journeyT: null, journeySeg: null }) : {}) }))
    setSheet('none'); setPanel(null); setCam(home); setDetailHidden(false); setFit((n) => n + 1)
  }, [data, index, s.year, s.mode, t, lang])

  // A year typed into the field that lies outside the current perspective switches to one that exists then (the one with most evidence), and says so.
  const typedYear = useCallback((y: number) => {
    const p = data?.atlas.perspectives.find((x) => x.id === pidA)
    // A figure's perspective follows the year by itself: any year of the model is fine, nothing to switch.
    if (!data || !index || !p || figureDrives || (y >= p.existsFrom && y <= p.existsTo)) { setYear(y); return }
    const best = data.atlas.perspectives.filter((x) => x.type !== 'aggregate' && x.existsFrom <= y && y <= x.existsTo)
      .map((x) => ({ x, n: resolveKnowledge(index, x.id, y, opts).features.size })).sort((a, b) => b.n - a.n)[0]
    if (!best) { setYear(y); return }
    setToast(t('yearSwitched').replace('{year}', displayYear(y)).replace('{from}', p.shortName).replace('{to}', best.x.shortName))
    goTo(best.x.id, y, true)
  }, [data, index, pidA, figureDrives, opts, setYear, goTo, t, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- events ----
  const relevantEvents = useMemo(() => {
    if (!data || !perspective) return { rel: new Set<string>(), list: [] as typeof data extends null ? never : Loaded['atlas']['events'] }
    const ids = perspective.type === 'aggregate' ? new Set(perspective.members) : new Set([perspective.id, ...(sideA.obs?.documentedFrom ?? [])])
    const rel = new Set(data.atlas.events.filter((e) => !e.perspectiveIds || e.perspectiveIds.some((x) => ids.has(x))).map((e) => e.id))
    return { rel, list: [...data.atlas.events].sort((a, b) => a.year - b.year) }
  }, [data, perspective, sideA])
  const stepEvent = useCallback((dir: 1 | -1) => {
    if (s.mode === 'journey' && journey) { setJT(stepFrom(journey, s.journeyT ?? journey.startYear, dir)); return }
    // With a figure, "next" is the next change at that place: a society begins or ends, an exchange network or a record appears.
    if (figureDrives && localCtx && data && s.figure) {
      const ys = figureChangeYears(localCtx, data.land, s.figure, s.role), toA = toAstronomical
      const nx = dir === 1 ? ys.find((y) => toA(y) > toA(s.year)) : [...ys].reverse().find((y) => toA(y) < toA(s.year))
      if (nx != null) setYear(nx)
      return
    }
    const pool = relevantEvents.list.filter((e) => relevantEvents.rel.has(e.id))
    const cand = dir === 1 ? pool.filter((e) => e.year > s.year) : pool.filter((e) => e.year < s.year).reverse()
    if (cand[0]) setYear(cand[0].year)
  }, [relevantEvents, s.year, setYear, s.mode, journey, s.journeyT, setJT, figureDrives, localCtx, data, s.figure, s.role])

  // ---- playback ----
  const yearRef = useRef(s.year); yearRef.current = s.year
  // Playback runs over the range of the perspective it was started on. A placed figure may switch the perspective mid-play;
  // that must neither restart nor pull the year back, so the range is read once per start. Playback begins at the first
  // year that has documented evidence (earlier years are an empty map).
  const rangeRef = useRef({ lo: MIN_YEAR, hi: MAX_YEAR }); rangeRef.current = { lo: playFrom, hi: figureDrives && data ? data.settlement.range.to : perspective ? Math.min(MAX_YEAR, perspective.existsTo) : MAX_YEAR }
  useEffect(() => {
    if (!playing || s.mode === 'journey') return
    const { lo, hi } = rangeRef.current
    let acc = toAstronomical(yearRef.current < lo || yearRef.current >= hi ? lo : yearRef.current)
    let last = performance.now(), raf = 0, shown = fromAstronomical(Math.floor(acc))
    const tick = (now: number) => {
      acc += speed * ((now - last) / 1000); last = now
      const y = fromAstronomical(Math.floor(acc))
      if (y >= hi) { setYear(hi); setPlaying(false); return }
      if (y !== shown) { shown = y; setYear(y) }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, setYear, s.mode])
  const jtRef = useRef(0); jtRef.current = s.journeyT ?? 0
  useEffect(() => {
    if (!playing || s.mode !== 'journey' || !journey) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { // no animation: jump from stop to stop
      const id = setInterval(() => { const nt = stepFrom(journey, jtRef.current, 1); setJT(nt); if (nt >= journey.endYear) setPlaying(false) }, 1600)
      return () => clearInterval(id)
    }
    if (jtRef.current >= journey.endYear) { jtRef.current = journey.startYear; setJT(journey.startYear) }
    let last = performance.now(), raf = 0
    const tick = (now: number) => {
      const nt = Math.min(journey.endYear, jtRef.current + jspeed * ((now - last) / 1000)); last = now; jtRef.current = nt; setJT(nt)
      if (nt >= journey.endYear) { setPlaying(false); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, s.mode, journey, jspeed, setJT])

  // ---- keyboard shortcuts ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('dialog, [role=dialog], input, select, textarea, [contenteditable], [data-testid=equal-earth]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === ',') stepEvent(-1)
      else if (e.key === '.') stepEvent(1)
      else if (e.key.toLowerCase() === 'p') setPlaying((v) => !v)
      else if (e.key === 'Escape') { setPanel(null); setDetailHidden(true); setSheet('none'); setTxSel(null) }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [stepEvent])

  if (error) return <div className="splash" role="alert"><p>{t('loadError')}</p><button onClick={() => location.reload()}>{t('retry')}</button></div>
  if (data && index && resA && !perspective) return <div className="splash" role="alert"><p>{t('unknownPerspective')}</p><button onClick={() => { location.hash = ''; location.reload() }}>{t('resetView')}</button></div>
  if (!data || !index || !resA || !perspective) return <div className="splash" role="status">{t('loading')}</div>

  const atlas = data.atlas
  const compare = s.mode === 'compare'
  const figNotice = !s.figure || !figureRes ? null : !observerView ? t('fgNoticeMode') : lockDoc ? t('fgNoticeLocked').replace('{name}', perspective.shortName).replace('{year}', displayYear(s.year)) : null
  const overlay = compare && s.layout === 'overlay' && resB
  const { stylesA, stylesB, labelsA, labelsB } = vis!
  const memberIds = perspective.type === 'aggregate' ? perspective.members! : [perspective.id]
  const hist = s.mode === 'recon' ? atlas.historicalGeometry.filter((h) => memberIds.includes(h.perspectiveId) && s.year >= h.validFrom && s.year <= h.validTo) : []
  const tx: TxView[] = s.mode === 'transmission' ? atlas.transmissions.filter((x) => x.perspectiveIds.some((id) => memberIds.includes(id))).map((x) => ({ t: x, year: s.year })) : []
  const onSelect = (id: string | null) => { setPanel(null); setQuiet(false); setDetailHidden(false); setTxSel(null); patch({ featureId: id }); if (id) { setSheet('info'); setSnap(narrow() ? 'peek' : 'half') } }
  const onSelectTx = (id: string) => { setTxSel(id); setSheet('info') }
  const changeMode = (m: Mode) => { setPlaying(false); setTxSel(null); setDetailHidden(false); patch({ mode: m, ...(m !== 'journey' ? {} : {}) }); setFit((n) => n + 1) }
  const jt = s.journeyT ?? journey?.startYear ?? 0
  const jStopOf = journey?.stops.find((x) => x.featureId === s.featureId)
  const jmv: JourneyMapView | null = journey ? {
    j: journey, t: jt, showRoute: s.journeyView !== 'knowledge', selectedSeg: s.journeySeg, selectedStop: jStopOf?.id ?? null,
    reached: reachedStopIds(journey, jt), known: knownStopIds(journey, claimsById, jt),
    stopLabel: (presence, disputed) => `${t(`pres_${presence}` as Key)}${disputed ? ` · ${t('jDisputed')}` : ''}`, travellerLabel: `${perspective.shortName}, ${Math.round(jt)}`,
  } : null
  const onJourneySeg = (id: string) => { setDetailHidden(false); setTxSel(null); patch({ journeySeg: id, featureId: null }); setSheet('info') }
  const onJourneyStop = (id: string) => { const st = journey?.stops.find((x) => x.id === id); if (st) { setDetailHidden(false); setTxSel(null); patch({ featureId: st.featureId, journeySeg: null }); setSheet('info') } }
  const reach = figureDrives && sideA.obs?.positionBased && s.evidence === 'reconstruction' && s.figure && observerView ? { lon: s.figure.lon, lat: s.figure.lat, km: sideA.obs.reachKm } : null
  const onWebGLUnavailable = () => setNoWebGL(true)
  const mapProps = { onWebGLUnavailable, reach, figure: s.figure, placing, onFigure: placeFigure, figureLabel: t('fgFigure'), fog, globe, data, theme, selectedId: s.featureId, onSelect, onSelectTx, hist: hist.filter(isEarthReferenced), tx, view, onView: setView, fitToken: fit, journey: jmv, onJourneySeg, onJourneyStop }
  const modeHint = t(MODES.find((m) => m.id === s.mode)!.hint)
  const jumpYear = (() => { const cy = changeYears(index, perspective.id).filter((c) => c >= perspective.existsFrom && c <= perspective.existsTo); return s.year < perspective.existsFrom ? cy[0] ?? perspective.existsFrom : cy[cy.length - 1] ?? perspective.existsTo })()
  const share = async () => { try { await navigator.clipboard.writeText(location.href); setToast(t('copied')) } catch { setToast(location.href) } }
  const reasonText = (r: Resolution, p: typeof perspective) => (r.reason?.includes('only modelled for') ? t('notModelledFor').replace('{name}', p.shortName).replace('{from}', displayYear(p.existsFrom)).replace('{to}', displayYear(p.existsTo)) : r.reason ?? '')
  const perspB = sideB?.persp ?? perspective

  const dismissIntro = () => {setIntro(false);preferences.setItem('wtte-intro','1')}
  const open = (next: typeof panel) => {dismissIntro();setPlaying(false);setPanel(next)}
  const quickStart = (p: Partial<AppState>) => {dismissIntro();setPanel(null);setQuiet(false);setDetailHidden(false);setSheet('info');setCam(home);setPlaying(false);patch({featureId:null,figure:null,figureLock:null,...p})}
  const askRomeChina = () => quickStart({perspectiveId:'han-china',year:100,mode:'compare',compareB:'rome',yearB:100,linkDates:true,layout:'overlay'})
  const askPolo = () => quickStart({perspectiveId:'marco-polo',year:1280,mode:'journey',journeyId:'marco-polo-1271-1295',journeyT:1280})
  const goMode = (mode: Mode) => {setPanel(null);dismissIntro();setDetailHidden(false);changeMode(mode)}
  const chooseProjection = (next: typeof projection) => {
    const pane = document.querySelector('.maps .pane')?.getBoundingClientRect()
    const size = {width: pane?.width ?? 1000, height: pane?.height ?? 600}
    if (next === 'world' && projection !== 'world' && view) setCam(overviewCamera(view,size))
    if (next !== 'world' && projection === 'world') {setView(detailCamera(cam,size));setFit(0)}
    setGlobe(next === 'globe');setProjection(next)
  }
  const world = noWebGL || (s.mode === 'known' && projection === 'world')
  const current = resA.features.get(s.featureId ?? ''), selected = featureMap.get(s.featureId ?? '')
  const primary = current?.primary.claim
  const showInfo = (s.mode === 'journey' && !detailHidden) || !!txSel || (!detailHidden && (!!selected || sheet === 'info'))
  const panelTitle = {persp:t('perspectives'),discover:t('p6Discover'),layers:t('p6MapLayers'),settings:t('p6AtlasTools'),time:t('p6TimeEvidence'),roles:t('p6ThroughYourEyes'),help:t('p6ReadingTheAtlas')}
  const askThule = () => {dismissIntro();setPanel(null);setQuiet(false);setDetailHidden(false);setSheet('info');setCam(home);setPlaying(false);patch({figure:null,figureLock:null,perspectiveId:'greek',year:-300,mode:'known',featureId:'thule',...(s.linkDates?{yearB:-300}:{})})}
  const closeInfo = () => {setDetailHidden(true);setSheet('none');setTxSel(null)}
  const info = () => {setDetailHidden(false);setEvidenceLevel(2);setSheet('info');setSnap('half')}
  const cycleSnap = (dir: 1 | -1 | 0) => { const order = ['peek', 'half', 'full'] as const, i = order.indexOf(snap)
    if (dir === 0) setSnap(order[(i + 1) % 3 === 0 ? 1 : (i + 1) % 3]) // tap: peek -> half -> full -> half
    else if (dir === -1 && i === 0) closeInfo()
    else setSnap(order[Math.max(0, Math.min(2, i + dir))]) }
  const cite = async () => {
    const date = new Intl.DateTimeFormat(lang === 'cs' ? 'cs-CZ' : 'en-GB', { dateStyle: 'long' }).format(new Date())
    const what = compare ? t('citeWhatCompare').replace('{a}', perspective.name).replace('{ya}', displayYear(s.year)).replace('{b}', perspB.name).replace('{yb}', displayYear(yearB))
      : selected && primary ? t('citeWhatPlace').replace('{place}', primary.historicalName || selected.modernName).replace('{name}', perspective.name).replace('{year}', displayYear(s.year))
      : t('citeWhatMap').replace('{name}', perspective.name).replace('{year}', displayYear(s.year))
    const text = t('citeText').replace('{what}', what).replace('{url}', location.href).replace('{date}', date)
    try { await navigator.clipboard.writeText(text); setToast(t('citeCopied')) } catch { setToast(text) }
  }
  return (
    <div className={`app phase6 no-sidebar${showInfo?' with-detail':''}${quiet?' quiet':''}${compare?' is-compare':''}`} data-theme={theme}>
      <a className="skip" href="#main-map" onClick={e=>{e.preventDefault();document.getElementById('main-map')?.focus()}}>{t('p6SkipToMap')}</a>
      <header className="mast">
        <h1 className="wordmark"><span aria-hidden="true">✧</span> World Through Their Eyes</h1>
        <nav aria-label={t('p6MainNavigation')}>
          <button onClick={()=>{setPanel(null);dismissIntro();changeMode('known')}}>Atlas</button>
          <button data-testid="open-discover" onClick={()=>open('discover')}>{panelTitle.discover}</button>
        </nav>
        <div className="utility">
          <div className="lang-switch" role="group" aria-label={t('langSwitch')}>{LANGS.map((l) => <button key={l.id} aria-pressed={lang === l.id} lang={l.id} onClick={() => setLang(l.id)} title={l.label}>{l.id.toUpperCase()}</button>)}</div>
          <button className="icon-btn" data-testid="open-intro" aria-label={t('introOpenHelp')} title={t('introOpenHelp')} onClick={() => { setPlaying(false); setPanel(null); preferences.removeItem('wtte-intro'); setIntro(true) }}>?</button>
          <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`${t('theme')}: ${theme === 'dark' ? t('light') : t('dark')}`} title={t('theme')}>{theme === 'dark' ? '☼' : '☾'}</button>
          <button className="icon-btn" aria-label={panelTitle.settings} data-testid="open-settings" onClick={()=>open('settings')}>☰</button>
        </div>
      </header>
      {bannerOpen && <div className="banner" role="note"><span className="banner-long">{t('draftBanner')}</span><span className="banner-short" title={t('draftBanner')}>{t('bannerShort')}</span><button className="banner-x" aria-label={t('bannerClose')} onClick={() => { preferences.setItem('wtte-banner', 'closed'); setBannerOpen(false) }}>×</button></div>}
      <main className="main">
        <section className={`stage${placing ? ' placing' : ''}`} data-reliability={sideA.obs?.reliability ?? ''} id="main-map" tabIndex={-1}>
          <div className="chart-head">
            <div className="figure-bar" data-has={!!s.figure} role="group" aria-label={t('fgFigure')}>
              <label><small>{t('fgRole')}</small><select data-testid="role-select" value={s.role} title={t('fgRoleHint')} onChange={(e) => patch({ role: e.target.value as RoleId })}>{ROLES.map((r) => <option key={r} value={r}>{t(`fgRole_${r}` as Key)}</option>)}</select></label>
              <button data-testid="figure-place" aria-pressed={placing} onClick={() => { dismissIntro(); setPlacing((v) => !v) }}>{placing ? '✕' : '☺'} {s.figure ? t('fgMove') : t('fgPlace')}</button>
            </div>
            <div className="perspective-title"><small>{t('p6HistoricalPerspective')}</small><button data-testid="choose-perspective" onClick={()=>open('persp')}>{perspective.shortName} <span>⌄</span></button></div>
            <button className="yearlink" data-testid="expand-time" onClick={()=>s.mode==='journey'?info():open('time')}>{displayYear(s.year)}</button>
            <div className="head-tools"><button className="icon-btn tool-btn" data-testid="open-layers" onClick={()=>open('layers')} aria-label={t(MODES.find(m=>m.id===s.mode)!.key)} title={t(MODES.find(m=>m.id===s.mode)!.key)}>◫<span className="tool-label">{t(MODES.find(m=>m.id===s.mode)!.key)}</span></button>
            <button className="icon-btn tool-btn" aria-pressed={compare} onClick={()=>goMode(compare?'known':'compare')} aria-label={compare?t('p6EndComparison'):t('compare')} title={compare?t('p6EndComparison'):t('compare')}>⇄<span className="tool-label">{compare?t('p6EndComparison'):t('compare')}</span></button>
            <button className="icon-btn tool-btn" data-testid="open-index" onClick={info} aria-label={s.featureId?t('p6Record'):t('overview')} title={s.featureId?t('p6Record'):t('overview')}>≣<span className="tool-label">{s.featureId?t('p6Record'):t('overview')}</span></button></div>
          </div>
          {figNotice && <div className="fig-notice" role="status" data-testid="figure-notice" data-kind={!observerView ? 'mode' : 'locked'}>{figNotice}</div>}
          {compare && (
            <div className="compare-bar" role="group" aria-label={t('compare')}>
              <label>{t('perspectiveB')}
                <select value={s.compareB} onChange={(e) => patch({ compareB: e.target.value })} data-testid="compare-b"><optgroup label={t('cmpDocumented')}>{atlas.perspectives.filter((p) => p.type !== 'aggregate').map((p) => <option key={p.id} value={p.id}>{p.shortName}</option>)}</optgroup>
                  <optgroup label={t('cmpLocal')}>{data.settlement.zones.filter((z) => !z.generic && activeAt(z, yearB)).sort((a, b) => txt(a.name, lang).localeCompare(txt(b.name, lang), lang)).map((z) => <option key={z.id} value={localIdOf(z.id)}>{txt(z.name, lang)}</option>)}</optgroup></select>
              </label>
              <label className="chk"><input type="checkbox" checked={s.linkDates} onChange={(e) => patch({ linkDates: e.target.checked, yearB: s.year })} /> {t('linkDates')}</label>
              {!s.linkDates && <span><span className="lbl">B:</span> <YearField t={t} year={s.yearB} onYear={(y) => patch({ yearB: y })} id="year-b" /></span>}
              <span className="seg" role="group" aria-label={t('p6Layout')}>
                <button className={s.layout === 'side' ? 'on' : ''} aria-pressed={s.layout === 'side'} onClick={() => patch({ layout: 'side' })}>{t('sideBySide')}</button>
                <button className={s.layout === 'overlay' ? 'on' : ''} aria-pressed={s.layout === 'overlay'} onClick={() => patch({ layout: 'overlay' })}>{t('overlay')}</button>
              </span>
              <span className="note">A = {perspective.shortName}, B = {perspB.shortName}</span>
              <span className="cmp-actions"><button className="linkish" onClick={() => void share()}>{t('share')}</button><button className="linkish" data-testid="cite-compare" onClick={() => void cite()}>{t('citeBtn')}</button></span>
            </div>
          )}
          {s.figure && figureRes && !quiet && <FigurePanel t={t} atlas={atlas} settlement={data.settlement} pos={s.figure} yearLabel={displayYear(s.year)} role={s.role} evidence={s.evidence} result={figureRes} lang={lang} mode={s.mode} manual={lock}
            onFollow={(id) => goTo(id)} onPick={(zoneId) => patch({ figureLock: localIdOf(zoneId) })} onAuto={() => patch({ figureLock: null })} onEvidence={(e) => patch({ evidence: e })} onRemove={() => patch({ figure: null, figureLock: null })}
            onAccess={(access) => patch({access})} onNearest={moveToNearest}
            onScenario={(id) => patch({ scenario: 't~' + id + '~' + s.year + '~' + (id === 'roman-reader-pliny' ? 'literate' : 'unspecified') + '~*~', scenarioB: null })} />}
          <div className={`maps${compare && !overlay ? ' two' : ''}`}>
            <div className="pane">
              {compare && !overlay && <div className="pane-title">A · {perspective.shortName} · {displayYear(s.year)}</div>}
              {world ? <World reach={reach} data={data} styles={stylesA} labels={labelsA} selected={s.featureId} onSelect={onSelect} cam={cam} onCam={setCam} lang={lang} title={perspective.name} frameKey={s.figure ? 'figure' : perspective.id} figure={s.figure} placing={placing} onFigure={placeFigure} figureLabel={t('fgFigure')} /> : <MapView {...mapProps} actual={s.mode === 'actual'} styles={stylesA} labels={labelsA} ariaLabel={t('p6MapAria').replace('{name}', perspective.name).replace('{year}', formatYear(s.year))} testId="map-a" />}
              {!resA.exists && s.mode !== 'actual' && (
                <div className="empty-state" role="status"><h2>{t('notExistTitle')}</h2><p>{reasonText(resA, perspective)}</p><button onClick={() => goTo(perspective.id, jumpYear)}>{t('jumpTo')} {formatYear(jumpYear)}</button>
                  {alternatives.length > 0 && <><p className="note">{t('tryPerspective')}</p><div className="alt-persp">{alternatives.map((p) => <button key={p.id} className="alt" onClick={() => goTo(p.id, s.year)}>{p.shortName}</button>)}</div></>}</div>
              )}
              {resA.exists && resA.features.size === 0 && !noPerspective && figureDrives && s.mode !== 'actual' && s.mode !== 'journey' && (
                <div className="empty-state soft" role="status" data-testid="no-evidence"><h2>{t('yearEmptyTitle')}</h2><p>{s.evidence === 'attested' ? t('fgAttestedEmpty') : t('fgReconEmpty')}</p></div>
              )}
              {resA.exists && resA.features.size === 0 && !figureDrives && s.mode !== 'actual' && s.mode !== 'journey' && (
                <div className="empty-state soft" role="status" data-testid="no-evidence"><h2>{t('yearEmptyTitle')}</h2>
                  <p>{(firstEvidence != null ? t('noEvidenceText') : t('noEvidenceAtAll')).replace('{name}', perspective.shortName).replace('{year}', displayYear(s.year)).replace('{first}', firstEvidence != null ? displayYear(firstEvidence) : '')}</p>
                  {firstEvidence != null && <button onClick={() => setYear(firstEvidence)}>{t('jumpTo')} {displayYear(firstEvidence)}</button>}
                  {alternatives.length > 0 && <><p className="note">{t('tryPerspective')}</p><div className="alt-persp">{alternatives.map((p) => <button key={p.id} className="alt" onClick={() => goTo(p.id, s.year)}>{p.shortName}</button>)}</div></>}</div>
              )}
            </div>
            {!noWebGL && compare && !overlay && resB && (
              <div className="pane">
                <div className="pane-title">B · {perspB.shortName} · {displayYear(yearB)}</div>
                <MapView {...mapProps} reach={null} actual={false} styles={stylesB} labels={labelsB} hist={[]} tx={[]} ariaLabel={t('p6MapAria').replace('{name}', perspB.name).replace('{year}', formatYear(yearB))} testId="map-b" />
                {!resB.exists && <div className="empty-state" role="status"><h2>{t('notExistTitle')}</h2><p>{reasonText(resB, perspB)}</p></div>}
              </div>
            )}
          </div>
          {compare && resA && <CompareKey t={t} theme={theme} overlay={!!overlay} nameA={perspective.shortName} nameB={perspB.shortName} yearA={displayYear(s.year)} yearB={displayYear(yearB)} entries={cmp} resA={resA} resB={resB} stylesA={stylesA} stylesB={stylesB} />}
          {compare && cmp && <CompareSummary t={t} entries={cmp} names={names} />}
          <div className="map-tools">
            {!world&&<button onClick={() => setFit((n) => n + 1)}>{t('fitKnown')}</button>}
            {s.mode==='known'&&<button data-testid="projection-world" aria-pressed={world} onClick={()=>chooseProjection('world')}>{t('p6OverviewMap')}</button>}
            {s.mode==='known'&&<button data-testid="projection-detail" aria-pressed={projection==='detail'} onClick={()=>chooseProjection('detail')}>{t('p6Detail')}</button>}
            {!world&&<button aria-pressed={fog} onClick={() => setFog((v) => !v)} title={t('fogHint')} data-testid="toggle-fog">{t('fog')}</button>}
            <button aria-pressed={globe} onClick={() => s.mode==='known'?chooseProjection(globe?'detail':'globe'):setGlobe(v=>!v)} title={t('globeHint')} data-testid="toggle-globe">{t('globe')}</button>
            <button data-testid="focus-map" aria-pressed={quiet} aria-label={t('p6FocusMap')} onClick={()=>setQuiet(v=>!v)}>{quiet?'↙':'⛶'}</button>
          </div>
          {!compare && <Legend t={t} theme={theme} mode={s.mode} open={legendOpen} onToggle={() => setLegendOpen((v) => !v)} layout={s.layout} estimates={{ probable: [...resA.features.values()].some((f) => f.tier === 'probable'), hypothetical: [...resA.features.values()].some((f) => f.tier === 'hypothetical') }} />}
          {s.mode === 'recon' && (
            <div className="recon-panel" role="region" aria-label={t('modeReconstruction')}>
              {hist.length === 0 ? <p>{t('reconNone')}</p> : hist.map((h) => (
                <div key={h.id} className="recon-item" data-space={h.coordinateSpace}><strong>{h.title}</strong> <span className="badge">{h.kind.replace(/_/g, ' ')}</span>{h.diagram && <CosmologyDiagram d={h.diagram} title={h.title} />}<p>{h.basis}</p><p className="note warn">{h.caveat}</p></div>
              ))}
              <button className="linkish" onClick={() => setGallery(true)}>{t('gallery')} →</button>
            </div>
          )}
          {toast && <div className="toast" role="status">{toast}</div>}
          {undoMove && <div className="toast toast-undo" role="status" data-testid="move-toast">{undoMove.msg} <button className="linkish" data-testid="move-undo" onClick={() => { setS((o) => ({ ...o, figure: undoMove.from, figureLock: null })); setUndoMove(null) }}>{t('fgUndo')}</button></div>}
          {placing && <div className="figure-hint" role="status" data-testid="figure-hint">{t('fgPlacing')}</div>}
          <div className="map-key"><div className="keyline">{s.mode==='known'&&CLASS_KEYS.filter(key=>[...resA.features.values()].some(f=>f.cls===key&&f.status!=='reconstructed')).map(key=><span key={key}><i style={{background:PALETTE[theme][key]}}/>{t(('cls_'+key) as Key)}</span>)}{s.mode==='known'&&[...resA.features.values()].some(f=>f.status==='reconstructed')&&<span data-testid="keyline-estimate"><i style={{background:PALETTE[theme].recon,opacity:.6,outline:'1px dashed '+PALETTE[theme].recon}}/>{t('legendRecon').replace(/:.*/,'')}</span>}</div><div className="mapnote"><span>{s.mode==='known'?t('p6GreyLandNoRelevantEvidence'):modeHint}</span><button onClick={info}>{t('p6Index')} ({resA.features.size}) ↗</button></div></div>
        </section>

        {showInfo&&<aside className={`infopanel dossier snap-${snap}${sheet === 'info' || (selected && !detailHidden) ? ' open' : ''}`} aria-label={t('p6HistoricalEvidence')}>
          <button className="sheet-handle" aria-label={t('sheetHandle')} title={t('sheetHandle')}
            onPointerDown={(e) => { sheetDrag.current = { y: e.clientY, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerUp={(e) => { const d = sheetDrag.current; sheetDrag.current = null; if (!d) return; const dy = e.clientY - d.y; if (Math.abs(dy) < 12) cycleSnap(0); else cycleSnap(dy < 0 ? 1 : -1) }}
            onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); cycleSnap(1) } else if (e.key === 'ArrowDown') { e.preventDefault(); cycleSnap(-1) } }}><i aria-hidden="true" /></button>
          <div className="dossier-top"><span>{s.mode==='journey'?t('modeJourney'):selected?(primary?.historicalName||selected.modernName):t('p6AtlasRecord')}</span><span className="dossier-actions"><button className="linkish" onClick={() => void share()}>{t('share')}</button><button className="linkish" data-testid="cite" onClick={() => void cite()}>{t('citeBtn')}</button><button className="sheet-close" onClick={closeInfo} aria-label={t('close')}>×</button></span></div>
          {s.mode==='known'&&selected&&primary&&current&&<article className="reading" data-testid="evidence-preview"><h2>{primary.historicalName||selected.modernName}</h2><p className="note">{perspective.shortName} · {displayYear(s.year)}</p><div className="reading-tabs" role="group" aria-label={t('p6EvidenceDetail')}>{[t('p6Discover19'),t('p6Explain'),t('p6Research')].map((x,i)=><button key={x} data-testid={'evidence-level-'+i} aria-pressed={evidenceLevel===i} onClick={()=>setEvidenceLevel(i)}>{x}</button>)}</div><p className="note">{t(('cls_'+current.cls) as Key)} · {t(('conf_'+primary.confidence) as Key)} · {t(('cver_'+primary.verification.level) as Key)}</p>{lang==='cs'&&<small>{t('p6DataCommentEnglish')}</small>}<p lang="en" className="lead">{primary.description}</p>{current.status==='reconstructed'?<p className="note warn" data-testid="recon-warning">{t('fgReconWarn').replace('{tier}',current.tier==='probable'?t('fgTierProbable'):t('fgTierHypothetical'))}</p>:current.status!=='documented'&&<p className="note warn">{current.status}</p>}{selected.geometryNotes&&<p className="note">{selected.geometryNotes}</p>}{evidenceLevel>=1&&<><p>{primary.howKnown||primary.interpretationNotes||primary.verification.passageNote}</p>{!primary.isReconstruction&&<p className="note">{t('p6FirstAttestation')}: {displayYear(primary.firstDocumentedYear)} · {t('p6EvidenceDate')}: {displayYear(primary.evidenceYear)}</p>}{primary.citations.map((c,i)=><p key={i}><cite>{atlas.sources.find(x=>x.id===c.sourceId)?.title}</cite> — {c.locator}</p>)}</>}{evidenceLevel<2&&<button onClick={()=>setEvidenceLevel(evidenceLevel+1)}>{evidenceLevel===0?t('p6WhereDidThisAccountCome'):t('p6FullRecordAndCitations')} →</button>}</article>}
          {s.mode === 'journey' && !journey && <p className="note" role="status">{t('jLoading')}</p>}
          {s.mode === 'journey' && journey && (
            <JourneyPanel t={t} atlas={atlas} journey={journey} claims={claimsById} time={jt} view={s.journeyView} onView={(v) => patch({ journeyView: v })}
              playing={playing} onPlay={setPlaying} speed={jspeed} onSpeed={setJspeed} onTime={setJT} onPrev={() => stepEvent(-1)} onNext={() => stepEvent(1)}
              selectedSeg={s.journeySeg} onSeg={(id) => patch({ journeySeg: id })} selectedStop={jStopOf?.id ?? null} onStop={(id) => patch({ featureId: id ? journey.stops.find((x) => x.id === id)?.featureId ?? null : null })} />
          )}
          {(s.mode !== 'journey' || (s.featureId && !jStopOf)) && (s.mode!=='known'||!selected||!primary||evidenceLevel===2) && <InfoPanel background={sideA.obs?.backgroundRefs} t={t} theme={theme} atlas={atlas} index={index} res={resA} year={s.year} perspectiveId={pidA} persp={perspective} members={sideA.obs ? sideA.obs.documentedFrom : undefined} features={featureMap} featureId={s.featureId} txId={txSel}
            onFeature={(id) => { setTxSel(null); patch({ featureId: id }) }} onTx={setTxSel} onYear={setYear} onPerspective={(id, y) => goTo(id, y)} onGallery={() => setGallery(true)} />}
        </aside>}
      </main>

      {s.mode!=='journey'&&<footer className="tl-wrap clock" ref={tlRef}>
        <button className="clock-label" onClick={()=>open('time')}>{t('p6Timeline')} ⌃</button>
        <Timeline t={t} year={s.year} onYear={setYear} perspective={perspective} events={relevantEvents.list} relevant={relevantEvents.rel} playing={playing} onPlay={setPlaying} speed={speed} onSpeed={setSpeed} onPrev={() => stepEvent(-1)} onNext={() => stepEvent(1)} hideSpeed onTyped={typedYear} strip={strip} />
      </footer>}
      {intro && !panel && !s.story && !s.persona && !s.scenario && !s.chain && !s.worldMapId && !storyMenu && (
<>
        <div className="welcome-scrim" onClick={dismissIntro} aria-hidden="true" />
        <aside className="question welcome" role="region" aria-label={t('introTitle')} data-testid="intro">
          <button className="q-close" aria-label={t('close')} data-testid="intro-skip" onClick={dismissIntro}>×</button>
          <h2>{t('introHeading')}</h2>
          <p>{t('introLead')}</p>
          <ol><li>{t('introStep1')}</li><li>{t('introStep2')}</li><li>{t('introStep3')}</li></ol>
          <div className="welcome-actions"><button className="primary" onClick={askThule}>{t('introTry')} →</button><button className="textlink" onClick={dismissIntro}>{t('introExplore')}</button></div>
        </aside></>)}
      {panel&&<Folio title={panelTitle[panel]} closeLabel={t('close')} onClose={()=>setPanel(null)}>
        {panel==='persp'&&<PerspectivePanel t={t} atlas={atlas} year={s.year} selected={lockDoc ?? s.perspectiveId} onSelect={id=>goTo(id)} includeCommunity={s.includeCommunity} includePossible={s.includePossible} onCommunity={v=>patch({includeCommunity:v})} onPossible={v=>patch({includePossible:v})}/>}
        {panel==='layers'&&<div className="modes" role="group" aria-label={panelTitle.layers}>{MODES.map(m=><button key={m.id} data-mode={m.id} className={s.mode===m.id?'on':''} aria-pressed={s.mode===m.id} onClick={()=>goMode(m.id)}>{t(m.key)}<small>{t(m.hint)}</small></button>)}</div>}
        {panel==='discover'&&<><div className="editorial"><small>{t('p6HistoricalQuestion')}</small><h3>{t('p6HowFarNorthDidThe')}</h3><button onClick={askThule}>{t('p6ExploreThule')} →</button></div>
          <section className="first-visit" data-testid="first-visit" aria-labelledby="fv-title"><h3 id="fv-title">{t('fvTitle')}</h3><p>{t('fvLead')}</p>
            <div className="fv-actions"><button data-testid="fv-compare" onClick={askRomeChina}>{t('fvCompare')} →</button><button data-testid="fv-journey" onClick={askPolo}>{t('fvJourney')} →</button></div>
            <p className="note">{t('fvEvidence')}</p><p className="note">{t('fvStatus')}</p></section>
          <div className="contents">
          <button onClick={()=>open('persp')}>{t('perspectives')} ↗</button>
          <button data-testid="open-stories" onClick={()=>{setPanel(null);setStoryMenu(true)}}>{t('stButton')} ↗</button>
          <button onClick={()=>goMode('journey')}>{t('modeJourney')} ↗</button>
          <button data-testid="open-gallery" onClick={()=>{setPanel(null);setGallery(true)}}>{t('gallery')} ↗</button>
          <button data-testid="open-wm" onClick={()=>{setPanel(null);patch({worldMapId:atlas.worldMapIndex?.[0]?.id??null,worldMapAnn:null})}}>{t('wmButton')} ↗</button>
          <button data-testid="open-scenarios" onClick={()=>open('roles')}>{panelTitle.roles} ↗</button>
          <button data-testid="open-chains" onClick={()=>{setPanel(null);patch({chain:atlas.chainIndex?.[0]?.id??'tupaia-to-endeavour',chainStage:0})}}>{t('kcButton')} ↗</button>
          <button onClick={()=>goMode('transmission')}>{t('modeTransmission')} ↗</button>
        </div></>}
        {panel==='roles'&&<><p>{t('p6ChooseARoleToExplore')}</p><div className="contents">{atlas.scenarioIndex?.map(r=><button key={r.id} data-testid={`role-${r.id}`} onClick={()=>{const years:Record<string,number>={'roman-reader-pliny':80,'red-sea-merchant-mariner':80,'florentine-factor-bardi':1340,'song-trade-inspector':1225,'mexica-pochteca':1500};setPanel(null);patch({scenario:'t~'+r.id+'~'+(years[r.id]??Math.round((r.validFrom+r.validTo)/2))+'~'+(r.id==='roman-reader-pliny'?'literate':'unspecified')+'~*~',scenarioB:null})}}>{r.title}<small>{displayYear(r.validFrom)} – {displayYear(r.validTo)}</small></button>)}
          <button data-testid="open-persona" onClick={()=>{setPanel(null);patch({persona:'medieval-peasants,1250,0,'})}}>{t('p6EarlierPersonalEvidenceIndex')}</button></div></>}
        {panel==='settings'&&<div className="contents"><SearchBox t={t} atlas={atlas} perspectiveId={s.perspectiveId} onPick={onSelect}/><button data-testid="open-coverage" onClick={()=>{setPanel(null);setCoverage(true)}}>{t('coveragePanel')}</button><button onClick={()=>{setPanel(null);setAbout(true)}}>{t('about')}</button><button onClick={()=>{setPanel(null);void share()}}>{t('share')}</button><button onClick={()=>open('help')}>{panelTitle.help}</button><label>{t('language')} <select value={lang} onChange={e=>setLang(e.target.value as Lang)}>{LANGS.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}</select></label></div>}
        {panel==='help'&&<><p>{t('introLead')}</p><ol><li>{t('introStep1')}</li><li>{t('introStep2')}</li><li>{t('introStep3')}</li></ol><p>{t('p6ChooseAPerspectiveAboveThe')}</p><button onClick={askThule}>{t('p6TryTheThuleQuestion')} →</button></>}
        {panel==='time'&&<><YearField t={t} year={s.year} onYear={setYear} onTyped={typedYear} id="expanded-year"/><p>{t('p6ModelledPeriod')}: {displayYear(perspective.existsFrom)} – {displayYear(perspective.existsTo)}</p><h3>{t('p6AttestationYearsInTheDataset')}</h3><p className="note">{t('p6TheDateOfASource')}</p><div className="dates">{yearsOf(perspective.id).map(y=><button key={y} aria-pressed={s.year===y} onClick={()=>setYear(y)}>{displayYear(y)}</button>)}</div><h3>{t('p6HistoricalEvents')}</h3><div className="contents">{relevantEvents.list.filter(x=>relevantEvents.rel.has(x.id)).map(e=><button key={e.id} onClick={()=>setYear(e.year)}>{e.title}<small>{displayYear(e.year)}</small></button>)}</div><label>{t('speed')} <select value={speed} onChange={e=>setSpeed(+e.target.value)}>{[10,25,50,100,250].map(v=><option key={v} value={v}>{v} {t('yearsPerSecond')}</option>)}</select></label></>}
      </Folio>}
      {(storyMenu || s.story) && <Suspense fallback={null}><StoryPanel t={t} atlas={atlas} storyId={storyMenu ? null : s.story} step={s.storyStep}
        onOpen={(id) => { setStoryMenu(false); patch({ story: id, storyStep: 0 }) }}
        onStep={(story, n) => { const st = story.steps[n].state; setTxSel(null); setS((o) => ({ ...o, figure: null, figureLock: null, story: story.id, storyStep: n, mode: (st.mode as Mode) ?? 'known', perspectiveId: st.perspectiveId ?? o.perspectiveId, year: st.year ?? o.year, featureId: st.featureId ?? null,
          worldMapId: st.worldMapId ?? null, worldMapAnn: st.worldMapAnn ?? null, persona: st.persona ?? null, personaB: st.personaB ?? null })); setFit((x) => x + 1) }}
        onClose={() => { setStoryMenu(false); patch({ story: null, storyStep: 0 }) }} /></Suspense>}
      {s.persona && <Suspense fallback={null}><PersonaPanel t={t} atlas={atlas} persona={s.persona} personaB={s.personaB} onChange={(p, b) => patch({ persona: p, personaB: b })} onClose={() => patch({ persona: null, personaB: null })} onScenarios={() => patch({ persona: null, personaB: null, scenario: 't~red-sea-merchant-mariner~70~unspecified~*~', scenarioB: null })} /></Suspense>}
      {s.chain && <Suspense fallback={null}><ChainPanel t={t} atlas={atlas} chain={s.chain} stage={s.chainStage} onChange={(c, n) => patch({ chain: c, chainStage: n })} onShowFeature={(id) => { patch({ chain: null, chainStage: 0, featureId: id }); setSheet('info') }} onClose={() => patch({ chain: null, chainStage: 0 })} /></Suspense>}
      {s.scenario && <Suspense fallback={null}><ScenarioPanel t={t} atlas={atlas} land={data.land} scenario={s.scenario} scenarioB={s.scenarioB} onChange={(a, b) => patch({ scenario: a, scenarioB: b })} onClose={() => patch({ scenario: null, scenarioB: null })} /></Suspense>}
      {s.worldMapId && <Suspense fallback={null}><WorldMapViewer t={t} atlas={atlas} mapId={s.worldMapId} annId={s.worldMapAnn} onChange={(m, an) => patch({ worldMapId: m, worldMapAnn: an })}
        onShowOnMap={(id) => { patch({ worldMapId: null, worldMapAnn: null, featureId: id }); setSheet('info') }} onClose={() => patch({ worldMapId: null, worldMapAnn: null })} /></Suspense>}
      {gallery && <Gallery t={t} atlas={atlas} perspectiveId={s.perspectiveId} onClose={() => setGallery(false)} onViewer={id=>{setGallery(false);patch({worldMapId:id,worldMapAnn:null})}} />}
      {coverage && <CoveragePanel t={t} atlas={atlas} onClose={() => setCoverage(false)} />}
      {about && <About t={t} atlas={atlas} onClose={() => setAbout(false)} />}
    </div>
  )
}
