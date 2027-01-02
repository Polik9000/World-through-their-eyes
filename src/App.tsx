import ItinerImport from './components/ItinerImport'
import RouteCatalogue from './components/RouteCatalogue'
import { loadDatedRoads, roadsAtYear, networks, surveys, surveyView, type Network, type Route } from './lib/roads'
import { analytics } from './lib/analytics'
import { Privacy, PrivacyPrompt, useConsent } from './components/Privacy'
import { AtlasPanel, Icon } from './components/AtlasPanel'
import { examples, ObserverExamples, type Example } from './components/ObserverExamples'
import ContactReader from './components/ContactReader'
import Coordinates from './components/Coordinates'
import World, { home, portraitCamera, detailCamera, overviewCamera, type WorldCamera } from './components/World'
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
const Worldview = lazy(() => import('./components/Worldview'))
const StoryPanel = lazy(() => import('./components/StoryPanel'))
const PersonaPanel = lazy(() => import('./components/PersonaPanel'))
const ScenarioPanel = lazy(() => import('./components/ScenarioPanel'))
const ChainPanel = lazy(() => import('./components/ChainPanel'))
const WorldMapViewer = lazy(() => import('./components/WorldMapViewer'))
import About from './components/About'
import EvidencePreview from './components/EvidencePreview'
import { KnowledgeGap } from './components/KnowledgeStory'
import { horizons, isHorizon } from './lib/modern'
import FigurePanel from './components/FigurePanel'
import { loadCsDict, setDataLocale, translate, type Dict } from './lib/l10n'
import { figureChangeYears, formatPos, ROLES, type FigurePos, type RoleId } from './lib/figure'
import { isLocalId, localIdOf, areaFeatureId, observerChangeYears, zoneIdOf } from './lib/local'
import { areaOf, cultureStrip, txt, zoneOf } from './lib/settlement'
import type { Feature } from './lib/types'
import CoveragePanel from './components/CoveragePanel'
import { CompareDock, CompareGap, CompareHeader, CompareScope, comparisonView } from './components/CompareControls'
import CompareKey from './components/CompareKey'
import { loadAll, loadJourneysRaw, type Loaded } from './lib/data'
import { knownStopIds, reachedStopIds, stepFrom } from './lib/journey'
import { isEarthReferenced, type Journey } from './lib/types'
import { buildIndex, changeYears, compareResolutions, resolveKnowledge, type Resolution } from './lib/resolve'
import { atlasOpacity } from './lib/atlasWash'
import { simpleAtlas, atlasInk, styleCompare, styleResolution, labelFor, labelsForStyles } from './lib/styles'
import CosmologyDiagram from './components/CosmologyDiagram'
import { catalogOf } from './lib/coverage'
import { bare, firstView, openView, preferences, savedView, VIEW_KEY } from './lib/preferences'
import { existingView } from './lib/existingView'
import { editViewer, viewer, type Side } from './lib/comparison'
import { NONE_ID, resolveViewer, type ResolvedViewer } from './lib/resolveViewer'
import ObserverEditor from './components/ObserverEditor'
import { DEFAULT_STATE, decodeState, encodeState, type AppState, type Mode } from './lib/urlstate'
import type { Theme } from './lib/palette'
import type { Key } from './i18n'
import { LANGS, makeT, type Lang } from './i18n'
import { MAX_YEAR, MIN_YEAR, addYears, formatYear, setYearLocale, fromAstronomical, toAstronomical } from './lib/years'
import type { FeatureStyle } from './lib/palette'

const MODES: { id: Mode; key: 'modeKnown' | 'modeReconstruction' | 'modeActual' | 'modeTransmission' | 'modeCompare' | 'modeJourney' | 'modeWorldview'; hint: 'modeKnownHint' | 'modeReconHint' | 'modeActualHint' | 'modeTransHint' | 'modeCompareHint' | 'modeJourneyHint' | 'modeWorldviewHint' }[] = [
  { id: 'known', key: 'modeKnown', hint: 'modeKnownHint' }, { id: 'recon', key: 'modeReconstruction', hint: 'modeReconHint' }, { id: 'actual', key: 'modeActual', hint: 'modeActualHint' },
  { id: 'transmission', key: 'modeTransmission', hint: 'modeTransHint' }, { id: 'compare', key: 'modeCompare', hint: 'modeCompareHint' }, { id: 'journey', key: 'modeJourney', hint: 'modeJourneyHint' },
  { id: 'worldview', key: 'modeWorldview', hint: 'modeWorldviewHint' },
]
const EMPTY = new Map<string, FeatureStyle>()
const NO_LAYERS: never[] = []
const fade = (m: Map<string, FeatureStyle>, k: number) => new Map([...m].map(([id, s]) => [id, { ...s, opacity: s.opacity * k }]))

export default function App() {
  const consent = useConsent()
  const [privacy, setPrivacy] = useState(false)
  const [dataRaw, setData] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [s, setS] = useState<AppState>(() => bare(location.hash) ? firstView : { ...DEFAULT_STATE, ...decodeState(location.hash) })
  const [pro, setPro] = useState(() => preferences.getItem('wtte-pro') === '1')
  const simple = !pro && s.mode === 'known'
  useEffect(() => { preferences.setItem('wtte-pro', pro ? '1' : '0') }, [pro])
  const [theme, setTheme] = useState<Theme>(() => preferences.getItem('wtte-theme') === 'dark' ? 'dark' : 'light')
  const [lang, setLang] = useState<Lang>(() => preferences.getItem('wtte-lang') === 'cs' || (!preferences.getItem('wtte-lang') && navigator.language.toLowerCase().startsWith('cs')) ? 'cs' : 'en')
  // Czech text for the whole dataset: the dictionary is fetched once; until it arrives the English text shows.
  const [csDict, setCsDict] = useState<Dict | null>(null)
  useEffect(() => { if (lang === 'cs' && !csDict) loadCsDict().then(setCsDict).catch(() => {}) }, [lang, csDict])
  const data = useMemo<Loaded | null>(() => dataRaw && lang === 'cs' && csDict ? { ...dataRaw, atlas: translate(dataRaw.atlas, csDict) } : dataRaw, [dataRaw, lang, csDict])
  const [editor, setEditor] = useState<Side | null>(null)
  const [placeSide, setPlaceSide] = useState<Side>('A')
  const [placing, setPlacing] = useState(false)
  const [sheet, setSheet] = useState<'none' | 'persp' | 'info'>(()=>decodeState(location.hash).featureId?'info':'none')
  const [panel, setPanel] = useState<'persp' | 'discover' | 'contacts' | 'layers' | 'settings' | 'time' | 'roles' | 'help' | null>(null)
  const [detailHidden, setDetailHidden] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const [cam, setCam] = useState<WorldCamera>(home)
  const [automatic, setAutomatic] = useState(() => preferences.getItem('wtte-auto') !== '0' && preferences.getItem('wtte-projection') !== 'detail')
  const [projection, setProjection] = useState<'world' | 'detail' | 'globe'>(() => preferences.getItem('wtte-projection') === 'detail' ? 'detail' : 'world')
  const [evidenceLevel, setEvidenceLevel] = useState(0)
  useEffect(() => {
    preferences.setItem('wtte-auto', automatic ? '1' : '0')
    preferences.setItem('wtte-projection', projection !== 'world' && !automatic ? 'detail' : 'world')
  }, [projection, automatic])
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
  const [modernScale, setModernScale] = useState(false)
  useEffect(() => { if (s.year < 1800) setModernScale(false) }, [s.year])
  const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(50)
  const [txSel, setTxSel] = useState<string | null>(null)
  const [rawJourneys, setJourneys] = useState<Journey[] | null>(null)
  const journeys = useMemo(() => rawJourneys && lang === 'cs' && csDict
    ? translate(rawJourneys, csDict) : rawJourneys, [rawJourneys, lang, csDict])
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
      const opened = openView(location.hash, id => loaded.atlas.perspectives.some(p => p.id === id))
      const found = existingView(opened, loaded)
      if (intro && bare(location.hash) && !preferences.getItem(VIEW_KEY)) {
        const {lon,lat,year,role} = examples[3]
        setS({...DEFAULT_STATE, perspectiveId:'rome', year, yearB:year, role, figure:{lon,lat}})
        setCam(portraitCamera(lon,lat))
        setData(loaded)
        return
      }
      if (found !== opened) setToast(makeT(lang)('linkUnknown'))
      setS(comparisonView(found, loaded, !!decodeState(location.hash).compareB))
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
  const routeKey = (x: AppState) => JSON.stringify([x.perspectiveId,x.mode,x.featureId,x.comparisonSide,x.compareB,x.layout,x.journeyId,x.journeySeg,x.witness,x.modernView,x.pairedView,x.worldMapId,x.worldMapAnn,x.persona,x.personaB,x.scenario,x.scenarioB,x.chain,x.chainStage,x.story,x.storyStep,x.role])
  const lastRoute = useRef('')
  useEffect(() => {
    const restore = () => {
      const opened = openView(location.hash, known), restored = dataRaw ? existingView(opened, dataRaw) : opened
      if (restored !== opened) setToast(t('linkUnknown'))
      const next = dataRaw ? comparisonView(restored, dataRaw, !!decodeState(location.hash).compareB) : restored
      setImported(undefined); setEditor(null); lastRoute.current = routeKey(next); setPlaying(false); setQuiet(false); setPlacing(false); setTxSel(null); setIntro(false); setPanel(null); setDetailHidden(false); setSheet(next.featureId ? 'info' : 'none'); setS(next) }
    window.addEventListener('popstate',restore); window.addEventListener('hashchange',restore)
    return () => {window.removeEventListener('popstate',restore);window.removeEventListener('hashchange',restore)}
  },[known, dataRaw, t])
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
    if (!noWebGL || s.mode === 'worldview') return
    const supportsSvg = s.mode === 'compare' || s.mode === 'known'
    if (projection === 'world' && supportsSvg && !globe) return
    setPlaying(false)
    setTxSel(null)
    setProjection('world')
    setGlobe(false)
    if (!supportsSvg) setS(old => ({ ...old, mode: 'known' }))
    setToast(t('webglFallback'))
  }, [noWebGL, projection, s.mode, globe, t])
  const patch = useCallback((p: Partial<AppState>) => setS((o) => ({ ...o, ...p })), [])
  const setYear = useCallback((y: number, playback = false) => {
    if (!playback) analytics.year(y)
    if (intro) { setIntro(false); preferences.setItem('wtte-intro','1') }
    setS((o) => {
      const yy = Math.max(MIN_YEAR, Math.min(MAX_YEAR, y))
      return { ...o, year: yy, ...(o.mode === 'journey' ? { journeyT: yy } : {}), ...(o.linkDates ? { yearB: yy } : {}) }
    })
  }, [intro])
  // Journey time is fractional; the knowledge year is its integer part.
  const setJT = useCallback((t: number) => setS((o) => ({ ...o, journeyT: t, year: Math.floor(t), ...(o.linkDates ? { yearB: Math.floor(t) } : {}) })), [])

  const index = useMemo(() => (data ? buildIndex(data.atlas) : null), [data])
  const claimsById = useMemo(() => new Map((data?.atlas.claims ?? []).map((c) => [c.id, c])), [data])
  useEffect(() => {
    if (s.mode !== 'journey' || journeys) return
    let current = true
    loadJourneysRaw().then(rows => { if (current) setJourneys(rows) }).catch(() => {
      if (!current) return
      setToast(t('loadError'))
      setS(prev => prev.mode === 'journey' ? { ...prev, mode: 'known', journeyId: null } : prev)
    })
    return () => { current = false }
  }, [s.mode, journeys, t])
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
  const sideA = useMemo(() => resolveViewer(viewer(s, 'A'), data, index, lang, opts, !playing, s.mode === 'journey'),
    [data,index,lang,opts,playing,s.mode,s.perspectiveId,s.year,s.figure,s.figureLock,s.role,s.access,s.diffusion,s.evidence])
  const sideB = useMemo(() => s.mode === 'compare' ? resolveViewer(viewer(s, 'B'), data, index, lang, opts, !playing) : null,
    [data,index,lang,opts,playing,s.mode,s.compareB,s.observerB,yearB])
  const { ctx: localCtx, lock, result: figureRes, point: figureDrives } = sideA
  const lockDoc = lock && !isLocalId(lock) ? lock : null
  const pidA = sideA.res.perspectiveId
  // An expired local choice must not silently return when travelling back in time.
  useEffect(() => {
    if (!data) return
    if (s.figureLock !== lock) patch({ figureLock: lock })
    if (sideB && s.observerB && sideB.lock !== s.observerB.figureLock) patch({ observerB: { ...s.observerB, figureLock: sideB.lock } })
  }, [data, lock, sideB, s.figureLock, s.observerB, patch])
  const resA = index ? sideA.res : null, resB = sideB?.res ?? null
  // Only the modes that draw the chosen perspective's own knowledge are the figure's view; in journey and actual the map is something else.
  const observerView = s.mode === 'known' || s.mode === 'recon' || s.mode === 'transmission' || s.mode === 'compare'
  const noPerspective = figureDrives && !figureRes?.observer
  // Placing or moving the figure hands control back to the observer: any manual choice is cleared, and the other side is preserved unless explicitly linked.
  const placeFigure = useCallback((p: FigurePos, side: Side = 'A') => {
    if (dataRaw) analytics.place(dataRaw, p)
    setIntro(false); preferences.setItem('wtte-intro','1')
    setPlacing(false); setPlaying(false); setPanel(null); setTxSel(null); setSheet('none')
    setS(o => o.mode === 'compare'
      ? editViewer({ ...o, featureId: null, comparisonSide: side }, side, { figure: p, figureLock: null })
      : { ...o, figure: p, figureLock: null, featureId: null, comparisonSide: 'A' })
  }, [dataRaw])
  // A place where nobody lived (open sea, ice sheet) keeps the figure where the person put it, so that such places can be explored; the move to the nearest inhabited place is offered, never forced.
  const [undoMove, setUndoMove] = useState<{ from: FigurePos; msg: string } | null>(null)
  useEffect(() => { if (!undoMove) return; const id = setTimeout(() => setUndoMove(null), 9000); return () => clearTimeout(id) }, [undoMove])
  const moveToNearest = useCallback((n: FigurePos & { km: number }) => {
    const from = s.figure; if (!from) return
    if (dataRaw) analytics.place(dataRaw, n)
    setUndoMove({ from, msg: t('fgMoved').replace('{from}', formatPos(from)).replace('{to}', formatPos(n)).replace('{km}', String(n.km)) })
    setS((o) => ({ ...o, figure: { lon: n.lon, lat: n.lat }, figureLock: null }))
  }, [s.figure, t, dataRaw])
  // Knowledge areas of the reconstruction layer are map features too: they get a name (in the interface language) and an approximate-region record.
  const names = useMemo(() => new Map<string, string>([...(data?.atlas.features ?? []).map((f) => [f.id, f.modernName] as [string, string]), ...[...(data?.settlement.areas ?? []), ...horizons].map((a) => [areaFeatureId(a.id), txt(a.name, lang)] as [string, string])]), [data, lang])
  const featureMap = useMemo(() => {
    const m = new Map<string, Feature>((data?.atlas.features ?? []).map((f) => [f.id, f]))
    for (const a of [...(data?.settlement.areas ?? []), ...horizons]) {
      const id = areaFeatureId(a.id)
      m.set(id, { id, kind: 'region', modernName: txt(a.name, lang), geometry: { type: 'inline' }, geometryQuality: 'approximate_region' })
    }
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
    if (simple) stylesA = simpleAtlas(stylesA, resA, theme)
    return { stylesA, stylesB, labelsA, labelsB }
  }, [resA, resB, data, s.mode, s.layout, s.journeyView, theme, featureMap, names, cat, simple])
  const perspective = sideA.persp
  // Years at which the picture changes for this perspective (documented claims, or for a figure: the societies, exchange networks and records at that place).
  const localYears = useMemo(() => figureDrives && localCtx && data && s.figure
    ? figureChangeYears(localCtx, data.land, s.figure, s.role, s.evidence) : undefined,
    [figureDrives, localCtx, data, s.figure, s.role, s.evidence])
  const yearsOf = useCallback((id: string): number[] => {
    if (!index || !localCtx || !data) return []
    if (localYears) return localYears
    if (isLocalId(id)) { const z = id === NONE_ID ? undefined : zoneOf(data.settlement, zoneIdOf(id)); return z ? observerChangeYears(localCtx, z, undefined, s.role, s.evidence) : [] }
    return changeYears(index, id)
  }, [index, localCtx, data, localYears, s.role, s.evidence])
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
  const segments = useMemo(() => data && s.figure && figureDrives
    ? cultureStrip(data.settlement, data.land, s.figure) : [], [data, s.figure, figureDrives])
  const strip = useMemo<StripBar[]>(() => {
    if (!data || !s.figure || !figureDrives) return []
    return segments.map((g) => {
      const z = g.zoneId ? zoneOf(data.settlement, g.zoneId) : undefined
      const area = z?.generic ? areaOf(data.settlement, z.areaIds[0]) : undefined
      return { from: g.from, to: g.to, id: g.zoneId, certainty: g.certainty, generic: g.generic, name: z ? (area ? txt(area.name, lang) : txt(z.name, lang)) : t('fgNoPerspShort'), current: s.year >= g.from && s.year <= g.to }
    })
  }, [data, s.figure, figureDrives, segments, s.year, lang, t])
  const tlRef = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = tlRef.current; if (!el) return; const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--tl-h', el.offsetHeight + 'px')); ro.observe(el); return () => ro.disconnect() })
  // Fit the union once on entry or a layout change. Keep the viewport while scrubbing or dragging.
  useEffect(() => {
    if (s.mode === 'compare') { setLegendOpen(false); setFit(n => n + 1); setCam(home) }
    else if (s.mode === 'transmission') setLegendOpen(true)
  }, [s.mode, s.layout])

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
      ...(o.mode === 'worldview' ? { mode: 'known' as Mode } : {}),
      ...(o.mode === 'journey' ? (jEntry ? { journeyId: jEntry.id, journeyT: jEntry.startYear, journeySeg: null } : { mode: 'known' as Mode, journeyId: null, journeyT: null, journeySeg: null }) : {}) }))
    setSheet('none'); setPanel(null); setCam(home); setDetailHidden(false); setFit((n) => n + 1)
  }, [data, index, s.year, s.mode, t, lang])

  // A year typed into the field that lies outside the current perspective switches to one that exists then (the one with most evidence), and says so.
  const typedYear = useCallback((y: number) => {
    const p = data?.atlas.perspectives.find((x) => x.id === pidA)
    // A figure's perspective follows the year by itself: any year of the model is fine, nothing to switch.
    if (s.mode === 'compare' || !data || !index || !p || figureDrives || (y >= p.existsFrom && y <= p.existsTo)) { setYear(y); return }
    const best = data.atlas.perspectives.filter((x) => x.type !== 'aggregate' && x.existsFrom <= y && y <= x.existsTo)
      .map((x) => ({ x, n: resolveKnowledge(index, x.id, y, opts).features.size })).sort((a, b) => b.n - a.n)[0]
    if (!best) { setYear(y); return }
    setToast(t('yearSwitched').replace('{year}', displayYear(y)).replace('{from}', p.shortName).replace('{to}', best.x.shortName))
    analytics.year(y)
    goTo(best.x.id, y, true)
  }, [s.mode, data, index, pidA, figureDrives, opts, setYear, goTo, t, lang]) // eslint-disable-line react-hooks/exhaustive-deps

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
    if (localYears) {
      const ys = localYears, toA = toAstronomical
      const nx = dir === 1 ? ys.find((y) => toA(y) > toA(s.year)) : [...ys].reverse().find((y) => toA(y) < toA(s.year))
      if (nx != null) setYear(nx)
      return
    }
    const pool = relevantEvents.list.filter((e) => relevantEvents.rel.has(e.id))
    const cand = dir === 1 ? pool.filter((e) => e.year > s.year) : pool.filter((e) => e.year < s.year).reverse()
    if (cand[0]) setYear(cand[0].year)
  }, [relevantEvents, s.year, setYear, s.mode, journey, s.journeyT, setJT, localYears])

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
      if (y >= hi) { setYear(hi, true); setPlaying(false); return }
      if (y !== shown) { shown = y; setYear(y, true) }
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
      if (s.mode === 'worldview') return
      if (e.key === ',') stepEvent(-1)
      else if (e.key === '.') stepEvent(1)
      else if (e.key.toLowerCase() === 'p') setPlaying((v) => !v)
      else if (e.key === 'Escape') { setPlacing(false); setQuiet(false); setPanel(null); setDetailHidden(true); setSheet('none'); setTxSel(null) }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [stepEvent, s.mode])

  const [roadIds, setRoadIds] = useState<string[]>([])
  const [dated,setDated] = useState<Route[]>()
  const [roadAttempt, retryRoads] = useState(0)
  const [roadError,setRoadError] = useState(false)
  const [roadLimit,setRoadLimit] = useState(20)
  const [imported,setImported] = useState<Network>()
  const survey = s.mode==='known' && s.roads ? imported ?? surveys.find(n=>n.id===s.network) : undefined
  const filteredSurvey = useMemo(()=>survey && surveyView(survey,s.evidence==='attested'),[survey,s.evidence])
  const annual = !!s.roads && s.mode==='known' && !survey
  const needsData = annual && s.evidence!=='attested' && s.year>=-300 && s.year<=400
  useEffect(()=>{
    if (!needsData || dated) return
    let current=true
    setRoadError(false)
    loadDatedRoads().then(rows=>{if(current)setDated(rows)}).catch(()=>{if(current)setRoadError(true)})
    return ()=>{current=false}
  },[needsData,dated,roadAttempt])
  const network = useMemo(()=>filteredSurvey ?? (annual ? roadsAtYear(s.year,s.evidence==='attested',dated??[]) : undefined),
    [filteredSurvey,annual,s.year,s.evidence,dated])
  const selectRoads = (id?:string,local?:Network) => {
    setImported(local)
    patch({roads:true,network:id})
  }
  const activeNetwork = network
  const roadLang = lang === 'cs' ? 0 : 1
  const focusRoads = () => {
    if (!activeNetwork?.routes.length) return
    let west=180,east=-180,south=90,north=-90
    for (const r of activeNetwork.routes) for (const [x,y] of r.path) {
      west=Math.min(west,x); east=Math.max(east,x); south=Math.min(south,y); north=Math.max(north,y)
    }
    const pane = document.querySelector('.maps .pane')?.getBoundingClientRect()
    const scale = Math.min((pane?.width || window.innerWidth)*0.68/(east-west),
      (pane?.height || window.innerHeight)*0.45/(north-south))
    setProjection('detail')
    setFit(0)
    setView({center:[(west+east)/2,(south+north)/2], zoom:Math.min(8,Math.log2(scale*360/512))})
    setPanel(null)
  }
  useEffect(() => {
    setRoadIds([])
    setRoadLimit(20)
  }, [network])
  useEffect(()=>{ if (survey && !noWebGL) focusRoads() },[survey,noWebGL])

  // Two thresholds prevent switching back and forth near the boundary.
  // Wait for a pause in zooming and never replace the canvas during a drag.
  useEffect(() => {
    if (survey || !automatic || s.mode !== 'known' || noWebGL || projection === 'globe' || placing || panel) return
    if (projection === 'world' && cam.k < 9) return
    if (projection === 'detail' && !view) return
    const id = window.setTimeout(() => {
      const pane = document.querySelector('.maps .pane')
      if (!pane || pane.matches(':active') || pane.querySelector(':active')) return
      const size = pane.getBoundingClientRect()
      if (projection === 'world') {
        setView(detailCamera(cam, size))
        setFit(0)
        setProjection('detail')
      } else if (projection === 'detail' && view) {
        const next = overviewCamera(view, size)
        if (next.k < 6) { setCam(next); setProjection('world') }
      }
    }, 260)
    return () => clearTimeout(id)
  }, [survey, automatic, s.mode, noWebGL, globe, placing, panel, projection, cam, view])

  if (error) return <div className="splash" role="alert"><p>{t('loadError')}</p><button onClick={() => location.reload()}>{t('retry')}</button></div>
  if (data && index && resA && !perspective) return <div className="splash" role="alert"><p>{t('unknownPerspective')}</p><button onClick={() => { location.hash = ''; location.reload() }}>{t('resetView')}</button></div>
  if (!data || !index || !resA || !perspective) return <div className="splash" role="status">{t('loading')}</div>

  const atlas = data.atlas
  const worldview = s.mode === 'worldview'
  const compare = s.mode === 'compare'
  const figNotice = !s.figure || !figureRes ? null : !observerView ? t('fgNoticeMode') : lockDoc ? t('fgNoticeLocked').replace('{name}', perspective.shortName).replace('{year}', displayYear(s.year)) : null
  const overlay = compare && s.layout === 'overlay' && resB
  const { stylesA, stylesB, labelsA, labelsB } = vis!
  const memberIds = perspective.type === 'aggregate' ? perspective.members! : [perspective.id]
  const hist = s.mode === 'recon' ? atlas.historicalGeometry.filter((h) => memberIds.includes(h.perspectiveId) && s.year >= h.validFrom && s.year <= h.validTo) : []
  const tx: TxView[] = s.mode === 'transmission' ? atlas.transmissions.filter((x) => x.perspectiveIds.some((id) => memberIds.includes(id))).map((x) => ({ t: x, year: s.year })) : []
  const onSelect = (id: string | null, side: 'A' | 'B' = 'A') => {
    if(id) dismissIntro()
    const bOnly = overlay && id && !resA.features.has(id) && resB?.features.has(id)
    setPanel(null); setQuiet(false); setDetailHidden(false); setTxSel(null); patch({ featureId: id, comparisonSide: bOnly ? 'B' : side }); if (id) { setSheet('info'); setSnap('half') } }
  const onSelectTx = (id: string) => { setTxSel(id); setSheet('info') }
  const changeMode = (m: Mode) => {
    if (m !== s.mode && (m === 'compare' || m === 'worldview' || m === 'journey')) analytics.feature(m)
    if (m === 'compare') {
      setPlaying(false); setTxSel(null); setDetailHidden(false); setSheet('none'); setQuiet(false)
      setS(o => comparisonView({ ...o, mode: m, featureId: null, comparisonSide: 'A' }, data, o.mode === 'compare'))
      return
    }
    setPlaying(false); setPlacing(false); setTxSel(null); setDetailHidden(false); setSheet('none')
    patch({ mode: m, ...(compare && isLocalId(s.perspectiveId) && !s.figure ? { perspectiveId: DEFAULT_STATE.perspectiveId } : {}), comparisonSide: 'A', featureId: null,
      // Re-evaluate the current figure or named author on a new visit.
      ...(m === 'worldview' && s.mode !== m ? { witness:null, detailIndex:0, plateStep:undefined,
        alternatePlate:false, modernView:false, pairedView:false } : {}) })
    setFit(n => n + 1)
  }
  const jt = s.journeyT ?? journey?.startYear ?? 0
  const jStopOf = journey?.stops.find((x) => x.featureId === s.featureId)
  const jmv: JourneyMapView | null = journey ? {
    j: journey, t: jt, showRoute: s.journeyView !== 'knowledge', selectedSeg: s.journeySeg, selectedStop: jStopOf?.id ?? null,
    reached: reachedStopIds(journey, jt), known: knownStopIds(journey, claimsById, jt),
    stopLabel: (presence, disputed) => `${t(`pres_${presence}` as Key)}${disputed ? ` · ${t('jDisputed')}` : ''}`, travellerLabel: `${perspective.shortName}, ${Math.round(jt)}`,
  } : null
  const onJourneySeg = (id: string) => { setSnap('half'); setDetailHidden(false); setTxSel(null); patch({ journeySeg: id, featureId: null }); setSheet('info') }
  const onJourneyStop = (id: string) => { const st = journey?.stops.find((x) => x.id === id); if (st) { setSnap('half'); setDetailHidden(false); setTxSel(null); patch({ featureId: st.featureId, journeySeg: null }); setSheet('info') } }
  const reach = figureDrives && sideA.obs?.positionBased && s.evidence === 'reconstruction' && s.figure && observerView ? { lon: s.figure.lon, lat: s.figure.lat, km: sideA.obs.reachKm } : null
  const onWebGLUnavailable = () => { setNoWebGL(true); setToast(t('webglFallback')) }
  const bViewer = viewer(s, 'B')
  const reachB = sideB?.obs?.positionBased && bViewer.figure && bViewer.evidence === 'reconstruction'
    ? { ...bViewer.figure, km: sideB.obs.reachKm } : null
  const beginPlacement = (side: Side) => {
    setEditor(null); setPlaying(false); setPlaceSide(side); setPlacing(!placing || placeSide !== side)
    setDetailHidden(true); setSheet('none')
  }
  const editSide = (side: Side) => { setPlaying(false); setPlacing(false); setEditor(side) }
  const bProps = { side: 'B' as const, reach: reachB, figure: bViewer.figure, placing: placing && placeSide === 'B',
    onFigure: (pos: FigurePos) => placeFigure(pos, 'B'), figureLabel: 'B · ' + t('fgFigure') }
  const aProps = { side: compare ? 'A' as const : undefined, reach, figure: s.figure, placing: placing && (!compare || placeSide === 'A'),
    onFigure: placeFigure, figureLabel: (compare ? 'A · ' : '') + t('fgFigure') }
  const primaryProps = !overlay ? aProps : placing && placeSide === 'B'
    ? { ...bProps, partner: aProps } : { ...aProps, partner: bProps }
  const mapProps = { network: activeNetwork, onRoad: activeNetwork ? (ids: string[]) => {
    setRoadIds(ids)
    setPanel('layers')
  } : undefined, onWebGLUnavailable, ...primaryProps, fog, globe: s.mode === 'known' ? projection === 'globe' : globe, data, theme, selectedId: s.featureId, onSelect, onSelectTx, hist: hist.length ? hist.filter(isEarthReferenced) : NO_LAYERS, tx: tx.length ? tx : NO_LAYERS, view, onView: setView, fitToken: fit, journey: jmv, onJourneySeg, onJourneyStop }
  const modeHint = t(MODES.find((m) => m.id === s.mode)!.hint)
  const jumpYear = (() => { const cy = changeYears(index, perspective.id).filter((c) => c >= perspective.existsFrom && c <= perspective.existsTo); return s.year < perspective.existsFrom ? cy[0] ?? perspective.existsFrom : cy[cy.length - 1] ?? perspective.existsTo })()
  const share = async () => {
    const url = new URL(location.href)
    url.hash = encodeState(s)
    setPlaying(false)
    try { await navigator.clipboard.writeText(url.href); analytics.copied(); setToast(t('copied')) } catch { setToast(url.href) }
  }
  const reasonText = (r: Resolution, p: typeof perspective) => (r.reason ? t('notModelledFor').replace('{name}', p.shortName).replace('{from}', displayYear(p.existsFrom)).replace('{to}', displayYear(p.existsTo)) : '')
  const perspB = sideB?.persp ?? perspective

  const dismissIntro = () => {setIntro(false);preferences.setItem('wtte-intro','1')}
  const open = (next: typeof panel) => {dismissIntro();setPlaying(false);setPanel(next)}
  const quickStart = (p: Partial<AppState>) => {
    if (p.mode === 'compare' || p.mode === 'journey') analytics.feature(p.mode)
    if (p.year) analytics.year(p.year)
    dismissIntro();setPanel(null);setQuiet(false);setDetailHidden(false);setSheet(p.mode==='compare'?'none':'info');setCam(home);setPlaying(false);patch({comparisonSide:'A',featureId:null,figure:null,figureLock:null,...p})}
  const askRomeChina = () => quickStart({observerB:null,links:[],perspectiveId:'han-china',year:100,mode:'compare',compareB:'rome',yearB:100,linkDates:true,layout:'overlay'})
  const askPolo = () => quickStart({perspectiveId:'marco-polo',year:1280,mode:'journey',journeyId:'marco-polo-1271-1295',journeyT:1280})
  const goMode = (mode: Mode) => {setPanel(null);setQuiet(false);setPlacing(false);dismissIntro();setDetailHidden(false);changeMode(mode)}
  const chooseProjection = (next: typeof projection) => {
    const pane = document.querySelector('.maps .pane')?.getBoundingClientRect()
    const size = {width: pane?.width ?? 1000, height: pane?.height ?? 600}
    if (next === 'world' && projection !== 'world' && view) setCam(overviewCamera(view,size))
    if (next !== 'world' && projection === 'world') {setView(detailCamera(cam,size));setFit(0)}
    if (next === 'globe') analytics.feature('globe')
    setGlobe(next === 'globe');setProjection(next)
  }
  const pickProjection = (next: typeof projection | 'auto') => {
    setAutomatic(next === 'auto')
    if (next === 'auto') {
      if (projection === 'globe') chooseProjection('detail')
    } else chooseProjection(next)
    setPanel(null)
  }
  const proSwitch = <label className="map-option">
    <input type="checkbox" role="switch" data-testid="map-pro" checked={pro} onChange={e=>setPro(e.target.checked)}/>
    <span><strong>{t('proMap')}</strong><small>{t('proExplain')}</small></span>
  </label>
  const world = noWebGL || (s.mode === 'known' && projection === 'world')
  const tones = simple ? new Set(Array.from(stylesA.values(), style => style.tone)) : null
  const readB = compare && s.comparisonSide === 'B' && !!sideB?.persp
  const record = readB ? sideB : sideA
  const recordPerspective = readB ? perspB : perspective
  // Explain explicit exclusions before the more general caveat about time windows.
  const modelGapHint = !record.obs ? undefined
    : record.obs.evidence === 'attested' ? 'estimateFiltered'
    : record.obs.access === 'restricted' ? 'reportsFiltered'
    : !record.obs.positionBased ? readB ? 'cmpRegionHint' : 'cmpRegionHintA' : 'traceEnd'
  // The explanation of an estimate looks at the same place in other years and through other eyes.
  const story = { ctx: record.ctx!, land: data.land, names, playing, pick: record.lock && isLocalId(record.lock) ? zoneIdOf(record.lock) : null }
  const missing = (v: ResolvedViewer | null) => {
    const loc = v?.point && v.result?.located
    if (loc && loc.status !== 'ok') return t(loc.status === 'ocean' ? 'fgOcean' : loc.status === 'uninhabited' ? 'fgUnsettled' : 'fgNoPerspTitle')
  }
  const caption = (side: Side, v: ResolvedViewer) => {
    const who = viewer(s, side)
    return [side, v.persp?.shortName, displayYear(who.year), ...(v.obs ? [t(`fgRole_${who.role}`),
      who.evidence === 'attested' ? t('fgEvAttested') : who.diffusion ? 'β' : ''] : [])].filter(Boolean).join(' · ')
  }
  const setBYear = (yearB: number) => { analytics.year(yearB); patch({ linkDates: false, yearB }) }
  const chooseRole = (role: RoleId) => { analytics.role(role); dismissIntro(); patch({role}) }
  const openGallery = () => { analytics.feature('gallery'); setGallery(true) }
  const toggleGlobe = () => { if (!globe) analytics.feature('globe'); setGlobe(!globe) }
  const current = record.res.features.get(s.featureId ?? ''), selected = featureMap.get(s.featureId ?? '')
  const primary = current?.primary.claim
  const showInfo = (s.mode === 'journey' && !detailHidden) || !!txSel || (!detailHidden && (!!selected || sheet === 'info'))
  const panelTitle = {contacts:t('contactTitle'),persp:t('perspectives'),discover:t('p6Discover'),layers:t('p6MapLayers'),settings:t('p6AtlasTools'),time:t('p6TimeEvidence'),roles:t('p6ThroughYourEyes'),help:t('p6ReadingTheAtlas')}
  const startObserver = ({lon,lat,year,role}: Example) => {
    analytics.place(data, {lon,lat})
    analytics.year(year)
    analytics.role(role)
    dismissIntro(); setPanel(null); setSheet('none'); setQuiet(false); setDetailHidden(false)
    setCam(year<1800 ? portraitCamera(lon,lat) : home); setPlaying(false); setProjection('world'); setGlobe(false)
    setModernScale(year>=1800); setTxSel(null); setPlacing(false); setEditor(null)
    setS({ ...DEFAULT_STATE, mode:'known', perspectiveId:'rome', year, yearB:year, role, figure:{lon,lat} })
  }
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
  const pinDetails = <>
          {!compare && figNotice && <div className="fig-notice" role="status" data-testid="figure-notice" data-kind={!observerView ? 'mode' : 'locked'}>{figNotice}</div>}
          {!compare && s.figure && figureRes && !quiet && <FigurePanel onInspect={id=>{setPlaying(false); onSelect(id); setSnap('half')}} t={t} atlas={atlas} settlement={data.settlement} pos={s.figure} yearLabel={displayYear(s.year)} role={s.role} evidence={s.evidence} result={figureRes} lang={lang} mode={s.mode} manual={lock}
            onFollow={(id) => goTo(id)} onPick={(zoneId) => patch({ figureLock: localIdOf(zoneId) })} onAuto={() => patch({ figureLock: null })} onEvidence={(e) => patch({ evidence: e })} onRemove={() => patch({ figure: null, figureLock: null })}
            diffusion={!!s.diffusion} onDiffusion={diffusion => patch({diffusion})}
            onAccess={(access) => patch({access})} onNearest={moveToNearest}
            onScenario={(id) => patch({ scenario: 't~' + id + '~' + s.year + '~' + (id === 'roman-reader-pliny' ? 'literate' : 'unspecified') + '~*~', scenarioB: null })} />}
  </>
  const togglePlacement = () => {
    dismissIntro()
    setPlaying(false)
    closeInfo()
    if (!placing && intro) setCam(home)
    setPlacing(v=>!v)
  }
  return (
    <div data-map-style={simple?'simple':'full'} className={`app phase6 edition no-sidebar${showInfo?' with-detail':''}${quiet?' quiet':''}${compare?' is-compare':''}${s.mode==='journey'?' is-journey':''}`} data-view={s.mode} data-theme={theme}>
      <a className="skip" href="#main-map" onClick={e=>{e.preventDefault();document.getElementById('main-map')?.focus()}}>{t('p6SkipToMap')}</a>
      <header className="mast">
        <h1 className="wordmark" aria-label="World Through Their Eyes"><img src="./eye.svg" width="44" height="34" alt=""/><span>World Through Their Eyes</span></h1>
        <nav aria-label={t('p6MainNavigation')}>
          <div className="head-tools">
            <button aria-label="Atlas" aria-current={s.mode==='known'?'page':undefined} onClick={()=>goMode('known')}><Icon name="atlas"/>Atlas</button>
            <button aria-label={t('modeWorldview')} data-testid="figure-worldview" aria-current={worldview?'page':undefined}
              onClick={()=>goMode('worldview')}><Icon name="sphere"/>{t('atlasVision')}</button>
            <button aria-label={t('compare')} data-testid="nav-compare" aria-current={compare?'page':undefined}
              onClick={()=>goMode('compare')}><Icon name="compare"/>{t('compare')}</button>
          </div>
          <button data-testid="open-discover" onClick={()=>open('discover')}><Icon name="compass"/>{t('atlasDiscover')}</button>
        </nav>
        <div className="utility">
          <button className="mast-share" aria-label={t('share')} title={t('share')} onClick={()=>void share()}><Icon name="share"/></button>
          <div className="lang-switch" role="group" aria-label={t('langSwitch')}>{LANGS.map((l) => <button key={l.id} aria-pressed={lang === l.id} lang={l.id} onClick={() => setLang(l.id)} title={l.label}>{l.id.toUpperCase()}</button>)}</div>
          <button className="icon-btn" data-testid="open-intro" aria-label={t('introOpenHelp')} title={t('introOpenHelp')} onClick={()=>open('help')}>?</button>
          <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`${t('theme')}: ${theme === 'dark' ? t('light') : t('dark')}`} title={t('theme')}>{theme === 'dark' ? '☼' : '☾'}</button>
          <button className="icon-btn" aria-label={panelTitle.settings} data-testid="open-settings" onClick={()=>open('settings')}><Icon name="menu"/></button>
        </div>
      </header>
      <div className="atlas-notices">
        {bannerOpen && <div className="banner" role="region" aria-label={t('draftBanner')}><span title={t('draftBanner')}>{t('atlasDraft')}</span><button className="banner-x" aria-label={t('bannerClose')} onClick={() => { preferences.setItem('wtte-banner', 'closed'); setBannerOpen(false) }}>×</button></div>}
        {consent.status === 'pending' && !privacy && <PrivacyPrompt {...consent} t={t} open={()=>{setPlaying(false);setPrivacy(true)}}/>}
      </div>
      {privacy && <Privacy {...consent} t={t} close={()=>setPrivacy(false)}/>}
      <main className="main">
        {worldview ? <section className="worldview-stage" id="main-map" tabIndex={-1}>
          <div className="worldview-tools">
            <button type="button" onClick={()=>goMode('known')} data-testid="wv-return"><Icon name="atlas"/> {t('atlasGeography')}</button>
            <span className="return-context">{perspective.shortName} · {displayYear(s.year)}{s.figure && ' · '+t(`fgRole_${s.role}`)}</span>
            <button type="button" onClick={()=>open('layers')} data-testid="open-layers">{t('p6MapLayers')} ▾</button>
            <button type="button" onClick={()=>void share()}>{t('share')}</button>
          </div>
          <div className="worldview-body">
            <Suspense fallback={<p role="status">{t('loading')}</p>}>
              <Worldview data={data} lang={lang} state={s} onChange={patch}
                onInspect={(featureId:string)=>{setPlaying(false); patch({mode:'known'}); onSelect(featureId)}}
                author={figureDrives ? null : pidA} name={perspective.shortName} observer={figureRes?.observer ?? null}
                onVisit={(figure,year)=>{
                  analytics.place(data, figure); analytics.year(year)
                  setPlaying(false); setModernScale(false); setProjection('world'); setGlobe(false); setCam(home)
                  patch({ mode:'known', figure, figureLock:null, year, ...(s.linkDates ? { yearB:year } : {}), featureId:null })
                }} />
            </Suspense>
          </div>
          {toast && <div className="toast" role="status">{toast}</div>}
        </section> : <>
        <section data-observer={s.mode==='known' && !!sideA.obs && !figNotice && !showInfo} className={`stage${placing ? ' placing' : ''}`} data-reliability={sideA.obs?.reliability ?? ''} id="main-map" tabIndex={-1}>
          {compare ? <CompareHeader t={t} s={s} patch={patch} data={data} lang={lang} a={perspective} b={perspB}
            pause={() => setPlaying(false)} openA={() => open('persp')} time={() => open('time')} layers={() => open('layers')}
            editSide={editSide} placing={placing ? placeSide : null} place={beginPlacement} exit={() => goMode('known')} />
          : s.mode==='known' ? quiet ?
              <button className="focus-perspective" data-testid="choose-perspective" onClick={()=>open('persp')}>{perspective.shortName} ⌄</button>
            : <AtlasPanel t={t} lang={lang} intro={intro} dismiss={dismissIntro} start={startObserver}
              perspective={perspective.shortName} change={()=>open('persp')} role={s.role}
              setRole={chooseRole} placing={placing} place={togglePlacement} pin={s.figure}
              res={resA} names={names} attested={s.evidence==='attested'} index={()=>{dismissIntro();info()}}
              inspect={id=>{dismissIntro();setPlaying(false);onSelect(id);setSnap('half')}}>
              {pinDetails}
            </AtlasPanel>
          : <div className="chart-head">
            <div className="figure-bar" data-has={!!s.figure} role="group" aria-label={t('fgFigure')}>
              <label><small>{t('fgRole')}</small><select data-testid="role-select" value={s.role} title={t('fgRoleHint')} onChange={e => chooseRole(e.target.value as RoleId)}>{ROLES.map((r) => <option key={r} value={r}>{t(`fgRole_${r}` as Key)}</option>)}</select></label>
              <button data-testid="figure-place" aria-pressed={placing} onClick={() => { dismissIntro(); setPlaying(false); if (s.mode === 'actual' || s.mode === 'journey') changeMode('known'); setPlacing(!placing) }}>{placing ? '✕' : <svg width="16" height="19" viewBox="0 0 16 19" aria-hidden="true" style={{verticalAlign:'middle'}} fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="4.3" r="3.1"/><path d="M2 17v-2a6 6 0 0 1 12 0v2Z"/></svg>} {s.figure ? t('fgMove') : t('fgPlace')}</button>
            </div>
            <div className="perspective-title"><small>{t('p6HistoricalPerspective')}</small><button data-testid="choose-perspective" onClick={()=>open('persp')}>{perspective.shortName} <span>⌄</span></button></div>
            <button className="yearlink" data-testid="expand-time" onClick={()=>s.mode==='journey'?info():open('time')}>{displayYear(s.year)}</button>
            <div className="mode-actions"><button className="icon-btn tool-btn" data-testid="open-layers" onClick={()=>open('layers')} aria-label={t(MODES.find(m=>m.id===s.mode)!.key)} title={t(MODES.find(m=>m.id===s.mode)!.key)}><svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 5l5-2 6 2 5-2v12l-5 2-6-2-5 2zM7 3v12M13 5v12"/></svg><span className="tool-label">{t(MODES.find(m=>m.id===s.mode)!.key)}</span></button>
            <button className="icon-btn tool-btn" data-testid="open-index" onClick={info} aria-label={s.featureId?t('p6Record'):t('overview')} title={s.featureId?t('p6Record'):t('overview')}>≣<span className="tool-label">{s.featureId?t('p6Record'):t('overview')}</span></button></div>
          </div>}
          {sideB && <CompareScope t={t} a={sideA} b={sideB} />}
          {editor && sideB && <ObserverEditor t={t} lang={lang} data={data} s={s} side={editor} resolved={editor === 'A' ? sideA : sideB}
            update={fn => { setS(fn); setSheet('none') }}
            onCoordinates={pos => { placeFigure(pos, editor); setEditor(null); setCam(home); setFit(n => n + 1) }}
            select={setEditor} close={() => setEditor(null)} place={() => beginPlacement(editor)} share={share} />}
          {s.mode!=='known' && pinDetails}
          <div className={`maps${compare && !overlay ? ' two' : ''}`}>
            <div className="pane">
              {compare && !overlay && <div className="pane-title">{caption('A', sideA)}</div>}
              {world ? <World network={activeNetwork} onRoad={mapProps.onRoad} {...primaryProps} data={data} styles={stylesA} labels={labelsA} selected={s.featureId} onSelect={onSelect} cam={cam} onCam={setCam} lang={lang} title={perspective.name} frameKey={compare ? 'compare' : s.figure ? 'figure' : perspective.id} /> : <MapView key={lang} {...mapProps} fitPoints={compare ? [s.figure, bViewer.figure] : undefined} fitIds={compare ? [...stylesA.keys(), ...stylesB.keys()] : undefined} actual={s.mode === 'actual'} styles={stylesA} labels={labelsA} ariaLabel={t('p6MapAria').replace('{name}', perspective.name).replace('{year}', formatYear(s.year))} testId="map-a" />}
              {compare && <CompareGap t={t} side="A" missing={missing(sideA)} res={resA} perspective={perspective} jump={resA.exists || figureDrives ? null : jumpYear} onYear={setYear} />}
              {overlay && <CompareGap t={t} side="B" missing={missing(sideB)} res={resB} perspective={perspB} onYear={setBYear} />}
              {!compare && !resA.exists && s.mode !== 'actual' && (
                <div className="empty-state" role="status"><h2>{t('notExistTitle')}</h2><p>{reasonText(resA, perspective)}</p><button onClick={() => goTo(perspective.id, jumpYear)}>{t('jumpTo')} {formatYear(jumpYear)}</button>
                  {alternatives.length > 0 && <><p className="note">{t('tryPerspective')}</p><div className="alt-persp">{alternatives.map((p) => <button key={p.id} className="alt" onClick={() => goTo(p.id, s.year)}>{p.shortName}</button>)}</div></>}</div>
              )}
              {!compare && resA.exists && resA.features.size === 0 && !noPerspective && figureDrives && s.mode !== 'actual' && s.mode !== 'journey' && (
                <div className="empty-state soft" role="status" data-testid="no-evidence"><h2>{t('yearEmptyTitle')}</h2><p>{s.evidence === 'attested' ? t('fgAttestedEmpty') : t('fgReconEmpty')}</p></div>
              )}
              {!compare && resA.exists && resA.features.size === 0 && !figureDrives && s.mode !== 'actual' && s.mode !== 'journey' && (
                <div className="empty-state soft" role="status" data-testid="no-evidence"><h2>{t('yearEmptyTitle')}</h2>
                  <p>{(firstEvidence != null ? t('noEvidenceText') : t('noEvidenceAtAll')).replace('{name}', perspective.shortName).replace('{year}', displayYear(s.year)).replace('{first}', firstEvidence != null ? displayYear(firstEvidence) : '')}</p>
                  {firstEvidence != null && <button onClick={() => setYear(firstEvidence)}>{t('jumpTo')} {displayYear(firstEvidence)}</button>}
                  {alternatives.length > 0 && <><p className="note">{t('tryPerspective')}</p><div className="alt-persp">{alternatives.map((p) => <button key={p.id} className="alt" onClick={() => goTo(p.id, s.year)}>{p.shortName}</button>)}</div></>}</div>
              )}
            </div>
            {compare && !overlay && resB && (
              <div className="pane">
                <div className="pane-title">{caption('B', sideB!)}</div>
                {world ? <World {...bProps} data={data} styles={stylesB} labels={labelsB} selected={s.featureId} onSelect={id => onSelect(id, 'B')}
                  cam={cam} onCam={setCam} lang={lang} title={perspB.name} frameKey="compare" />
                : <MapView key={lang} {...mapProps} {...bProps} fitToken={0}
                  onSelect={id => onSelect(id, 'B')} actual={false} styles={stylesB} labels={labelsB} hist={NO_LAYERS} tx={NO_LAYERS}
                  ariaLabel={t('p6MapAria').replace('{name}', perspB.name).replace('{year}', formatYear(yearB))} testId="map-b" />}
                <CompareGap t={t} side="B" missing={missing(sideB)} res={resB} perspective={perspB} onYear={setBYear} />
              </div>
            )}
          </div>
          {compare && cmp && <CompareDock editSide={editSide} index={info} t={t} s={s} patch={patch} entries={cmp} names={names} onSelect={onSelect}
            single={!resA.features.size || !resB?.features.size} fog={fog} globe={globe} quiet={quiet} svg={world}
            onQuiet={() => setQuiet(v => !v)} onFog={() => setFog(v => !v)} onGlobe={toggleGlobe}
            fit={() => world ? setCam(home) : setFit(n => n + 1)} cite={cite} share={share} pause={() => setPlaying(false)}>
            <CompareKey t={t} theme={theme} overlay={!!overlay} nameA={perspective.shortName} nameB={perspB.shortName} yearA={displayYear(s.year)} yearB={displayYear(yearB)} entries={cmp} resA={resA} resB={resB} stylesA={stylesA} stylesB={stylesB} />
          </CompareDock>}
          {s.mode==='known' && !quiet && <button className="compact-index" aria-label={t('atlasPlaces')+' · '+resA.features.size} onClick={()=>{dismissIntro();info()}}><Icon name="list"/>{resA.features.size}</button>}
          {s.mode==='known' && !quiet && <button className="view-menu" data-testid="open-layers" onClick={()=>open('layers')}><Icon name="stack"/>{t('atlasLayers')}</button>}
          {!compare && quiet && <button className="exit-focus" data-testid="focus-map" aria-pressed="true" onClick={()=>setQuiet(false)}>{t('backFromFocus')}</button>}
          {!compare && <Legend simple={simple} t={t} theme={theme} mode={s.mode} open={legendOpen} onToggle={() => setLegendOpen((v) => !v)} layout={s.layout} estimates={{ broad: !!sideA.obs?.horizon?.areas.length,
            probable: [...resA.features.values()].some(f => !isHorizon(f.featureId) && f.tier === 'probable'),
            hypothetical: [...resA.features.values()].some(f => !isHorizon(f.featureId) && f.tier === 'hypothetical') }} />}
          {s.mode === 'recon' && (
            <div className="recon-panel" role="region" aria-label={t('modeReconstruction')}>
              {hist.length === 0 ? <p>{t('reconNone')}</p> : hist.map((h) => (
                <div key={h.id} className="recon-item" data-space={h.coordinateSpace}><strong>{h.title}</strong> <span className="badge">{t(`hg_${h.kind}` as Key)}</span>{h.diagram && <CosmologyDiagram t={t} d={h.diagram} title={h.title} />}<p>{h.basis}</p><p className="note warn">{h.caveat}</p></div>
              ))}
              <button className="linkish" onClick={() => goMode('worldview')}>{t('modeWorldview')} →</button>
              <button className="linkish" onClick={openGallery}>{t('gallery')} →</button>
            </div>
          )}
          {toast && <div className="toast" role="status">{toast}</div>}
          {undoMove && <div className="toast toast-undo" role="status" data-testid="move-toast">{undoMove.msg} <button className="linkish" data-testid="move-undo" onClick={() => { setS((o) => ({ ...o, figure: undoMove.from, figureLock: null })); setUndoMove(null) }}>{t('fgUndo')}</button></div>}
          {placing && <div className="figure-hint" role="status" data-testid="figure-hint">{compare && placeSide + ' · '}{t('fgPlacing')}</div>}
          <div className="map-key">
            <div className="keyline" tabIndex={s.mode==='known'?0:undefined} role="group" aria-label={t('legend')}>
              {tones ? <>
                {(tones.has('strong')||tones.has('weak')||tones.has('broad')) &&
                  <span data-testid={tones.has('weak')||tones.has('broad')?'keyline-estimate':undefined}>
                    <i style={{background:atlasInk[theme],opacity:atlasOpacity}}/>
                    {tones.has('weak')||tones.has('broad')?t(tones.has('strong')?'basicMixed':'basicWeak'):t('basicKnown')}
                  </span>}
                <span><i style={{background:'var(--land)'}}/>{t('atlasGrey')}</span>
              </> : <>{s.mode==='known'&&<span><i style={{background:'var(--land)'}}/>{t('atlasGrey')}</span>}{s.mode==='known'&&CLASS_KEYS.filter(key=>[...resA.features.values()].some(f=>f.cls===key&&f.status!=='reconstructed')).map(key=><span key={key}><i style={{background:PALETTE[theme][key]}}/>{t(('cls_'+key) as Key)}</span>)}{s.mode==='known'&&!!sideA.obs?.horizon?.areas.length&&<span data-testid="keyline-horizon"><i style={{background:PALETTE[theme].horizon}}/>{t('horizonLabel')}</span>}{s.mode==='known'&&[...resA.features.values()].some(f=>f.status==='reconstructed'&&!isHorizon(f.featureId))&&<span data-testid="keyline-estimate"><i style={{background:PALETTE[theme].recon,opacity:.6,outline:'1px dashed '+PALETTE[theme].recon}}/>{t('atlasEstimate')}</span>}</>}
            </div>{s.mode!=='known'&&<div className="mapnote"><span>{modeHint}</span><button onClick={info}>{s.mode==='journey'?t('itinerary'):<>{t('p6Index')} ({resA.features.size})</>} →</button></div>}</div>
        </section>

        {showInfo&&<aside className={`infopanel dossier snap-${snap}${s.mode === 'journey' || sheet === 'info' || (selected && !detailHidden) ? ' open' : ''}`} aria-label={t('p6HistoricalEvidence')}>
          <button className="sheet-handle" aria-label={t('sheetHandle')} title={t('sheetHandle')}
            onPointerDown={(e) => { sheetDrag.current = { y: e.clientY, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerUp={(e) => { const d = sheetDrag.current; sheetDrag.current = null; if (!d) return; const dy = e.clientY - d.y; if (Math.abs(dy) < 12) cycleSnap(0); else cycleSnap(dy < 0 ? 1 : -1) }}
            onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); cycleSnap(1) } else if (e.key === 'ArrowDown') { e.preventDefault(); cycleSnap(-1) } }}><i aria-hidden="true" /></button>
          <div className="dossier-top"><span>{s.mode==='journey'?t('modeJourney'):selected?(primary?.historicalName||selected.modernName):t('p6AtlasRecord')}</span><span className="dossier-actions"><button className="linkish" onClick={() => void share()}>{t('share')}</button><button className="linkish" data-testid="cite" onClick={() => void cite()}>{t('citeBtn')}</button><button className="sheet-close" onClick={closeInfo} aria-label={t('close')}>×</button></span></div>
          {compare && <div className="cmp-record" role="group" aria-label={t('compare')}>
            {([['A', perspective, s.year], ['B', perspB, yearB]] as const).map(([v, p, y]) =>
              <button key={v} data-testid={'compare-record-' + v} aria-pressed={(readB ? 'B' : 'A') === v}
                onClick={() => patch({ comparisonSide: v })}>{v} · {p.shortName} · {formatYear(y)}</button>)}
          </div>}
          {(s.mode==='known'||compare) && selected && current && <EvidencePreview
            t={t} lang={lang} feature={selected} current={current} atlas={atlas} observer={record.obs}
            {...story} title={recordPerspective.shortName} year={record.res.year}
            level={evidenceLevel} onLevel={setEvidenceLevel} />}
          {s.mode === 'journey' && !journey && <p className="note" role="status">{t('jLoading')}</p>}
          {s.mode === 'journey' && journey && (
            <JourneyPanel t={t} atlas={atlas} journey={journey} claims={claimsById} time={jt} view={s.journeyView} onView={(v) => patch({ journeyView: v })}
              playing={playing} onPlay={setPlaying} speed={jspeed} onSpeed={setJspeed} onTime={setJT} onPrev={() => stepEvent(-1)} onNext={() => stepEvent(1)}
              selectedSeg={s.journeySeg} onSeg={(id) => patch({ journeySeg: id })} selectedStop={jStopOf?.id ?? null} onStop={(id) => patch({ featureId: id ? journey.stops.find((x) => x.id === id)?.featureId ?? null : null })} />
          )}
          {(s.mode !== 'journey' || (s.featureId && !jStopOf)) && (s.mode!=='known'||!selected||!primary||evidenceLevel===2) && <InfoPanel modelGapHint={modelGapHint} gap={record.obs && s.featureId && <KnowledgeGap t={t} lang={lang} atlas={atlas} observer={record.obs} featureId={s.featureId} {...story} />} background={record.obs?.backgroundRefs} t={t} theme={theme} atlas={atlas} index={index} res={record.res} year={record.res.year} perspectiveId={record.res.perspectiveId} persp={recordPerspective} members={record.obs?.documentedFrom} features={featureMap} featureId={s.featureId} txId={txSel}
            onFeature={(id) => { setTxSel(null); patch({ featureId: id }) }} onTx={setTxSel} onYear={readB ? setBYear : setYear} onPerspective={(id, y) => readB ? setS(old => editViewer({ ...old, linkDates: false }, 'B', { perspectiveId: id, figure: null, figureLock: null, year: y })) : goTo(id, y)} onGallery={() => setGallery(true)} />}
        </aside>}
        </>}
      </main>

      {!worldview&&s.mode!=='journey'&&<footer className="tl-wrap clock" ref={tlRef}>
        {s.mode==='known' && <button className="time-access" data-testid="expand-time" aria-label={t('atlasEra')} title={t('atlasEra')} onClick={()=>open('time')}><Icon name="clock"/><span>{t('atlasEra')}</span></button>}
        <Timeline t={t} localYears={localYears} year={s.year} onYear={setYear} perspective={perspective} events={relevantEvents.list} relevant={relevantEvents.rel} playing={playing} onPlay={setPlaying} speed={speed} onSpeed={setSpeed} onPrev={() => stepEvent(-1)} onNext={() => stepEvent(1)} hideSpeed onTyped={typedYear} modern={modernScale && figureDrives && s.year>=1800} strip={strip} />
      </footer>}
      {panel&&<Folio title={panelTitle[panel]} closeLabel={t('close')} onClose={()=>setPanel(null)}>
        {panel==='persp'&&<PerspectivePanel t={t} atlas={atlas} year={s.year} selected={lockDoc ?? s.perspectiveId} onSelect={id=>goTo(id)} includeCommunity={s.includeCommunity} includePossible={s.includePossible} onCommunity={v=>patch({includeCommunity:v})} onPossible={v=>patch({includePossible:v})}/>}
        {panel==='layers'&&<>
          {!compare && !worldview && <div className="display-options">
            {s.mode === 'known' ? <>
              <label className="map-option">
                <input type="checkbox" data-testid="toggle-roads" checked={!!s.roads}
                  onChange={e => {setImported(undefined);patch({roads:e.target.checked,network:undefined})}}/>
                <span><strong>{lang === 'cs' ? 'Historické cesty a plavby' : 'Historical roads and sea routes'}</strong>
                  <small>{survey?.title[roadLang] ?? (lang === 'cs' ? 'Všechny oblasti podle roku' : 'All regions by year')}</small>
                </span>
              </label>
              {needsData && !dated && <small role="status">{roadError ? (lang==='cs'?'Římské cesty se nepodařilo načíst.':'Roman roads failed to load.') : (lang==='cs'?'Načítám cesty…':'Loading roads…')}</small>}
              {needsData && !dated && roadError && <button onClick={() => retryRoads(n => n + 1)}>{t('retry')}</button>}
              {annual && s.year > 400 && s.year <= 537 && <small role="status">{lang === 'cs'
                ? 'Model římských cest končí rokem 400. Úseky mohly sloužit i později.'
                : 'The Roman road model ends in 400 CE. Roads may have remained in use later.'}</small>}
              {survey && <button onClick={()=>selectRoads()}>{lang==='cs'?'Zpět k roku':'Return to year'} {formatYear(s.year)}</button>}
              {s.roads && (!network ? <div className="road-details">
                <small>{lang === 'cs' ? 'Pro tento rok nemáme údaje o trasách. Cesty mohly existovat.' : 'We lack route data for this year. Roads may still have existed.'}</small>
                {networks.map(n => <p key={n.id}>{n.title[roadLang]} · {formatYear(n.years[0])} – {formatYear(n.years[1])}</p>)}
              </div> :
                <div className="road-details" data-network={network.id} data-points={network.routes.every(r=>r.pointsOnly)}>
                  <strong>{network.routes.filter(r=>!r.pointsOnly).length} {lang==='cs'?'úseků':'segments'} · {network.routes.filter(r=>r.pointsOnly).length} {lang==='cs'?'záznamů míst':'place records'}</strong>
                  {annual && (!needsData || dated) && network.routes.every(r => r.pointsOnly) && <small>{lang === 'cs'
                    ? 'Zobrazujeme pouze místa. Pro tento výběr nemáme doložený průběh cest.'
                    : 'Only places are shown. The course of these routes is undocumented in this selection.'}</small>}
                  {needsData && <small>{lang==='cs'?'U římských cest odhadujeme trvání od konce období výstavby do hranice modelu v roce 400. Provoz v konkrétním roce není ověřen.':'Roman roads are assumed to persist from the end of their construction period to the model cutoff in 400 CE. Use in any particular year is unverified.'}</small>}
                  {!noWebGL && <button onClick={focusRoads}>{lang === 'cs' ? 'Přiblížit trasy' : 'Zoom to routes'}</button>}
                  <p>{!survey && <>{formatYear(network.years[0])} – {formatYear(network.years[1])} · </>}{network.purpose[roadLang]}</p>
                  {network.routes.some(r=>r.credit) && <small>{lang==='cs'?'Zelená plná čára označuje geometrii hodnocenou Itiner-e jako jistou. Výběr a převod WTTE, 2. 1. 2027.':'Solid green marks geometry rated Certain by Itiner-e. WTTE selection and conversion, 2027-01-02.'} <a href="https://itiner-e.org/about" target="_blank" rel="noopener noreferrer">Itiner-e © 2024 Brughmans, Pažout, de Soto &amp; Bjerregaard Vahlstrup</a></small>}
                  {!network.routes.length && <small>{lang==='cs'?'V tomto režimu nejsou dostupné žádné úseky.':'No segments available in this mode.'}</small>}
                  <small>{lang === 'cs'
                    ? 'Jde o historické souvislosti, nikoli osobní znalosti. Body jsou orientační. Přerušované čáry jsou rekonstrukce. Roky vymezují ukázku, nikoli dobu provozu.'
                    : 'Historical context only. Personal knowledge is unknown. Points are approximate and dashed lines are reconstructions. Dates delimit examples, not operation.'}</small>
                  {!!roadIds.length && <button onClick={()=>setRoadIds([])}>{lang==='cs'?'Všechny záznamy':'All records'}</button>}
                  {network.routes.filter(r=>!roadIds.length || roadIds.includes(r.id)).slice(0,roadLimit).map(r => <details key={r.id} open={roadIds.length>0 || network.routes.length<5}>
                    <summary>{r.name}{r.years && ` (${formatYear(r.years[0])} – ${formatYear(r.years[1])})`} · {r.certain ? 'Certain' : r.pointsOnly ? (lang === 'cs'?'jen body':'points only') : (lang === 'cs'?'odhad':'estimate')}</summary>
                    <a target="_blank" rel="noopener noreferrer" href={r.url}>{r.source} ↗</a>
                    {r.credit && <small>{r.credit} · {r.bibliography} {r.related?.join(', ')} {r.license?.startsWith('CC BY') ? <a href={'https://creativecommons.org/licenses/by/'+r.license.slice(6)+'/'}>{r.license}</a> : r.license}</small>}
                  </details>)}
                  {!roadIds.length && roadLimit<network.routes.length && <button onClick={()=>setRoadLimit(v=>v+30)}>{lang==='cs'?'Další záznamy':'More records'}</button>}
                </div>)}
              {s.roads && <details><summary>{lang==='cs'?'Nedatované vrstvy a katalog':'Undated layers and catalogue'}</summary>
              <div className="map-choice">
                {surveys.map(n=><button key={n.id} aria-pressed={survey===n} onClick={()=>selectRoads(n.id)}>{n.title[roadLang]}</button>)}
              </div>
              <ItinerImport cs={lang==='cs'} onView={n=>selectRoads(undefined,n)}/>
              <RouteCatalogue cs={lang === 'cs'}/></details>}
              <div className="map-choice" role="group" aria-label={t('mapAppearance')}>
                <button aria-pressed={automatic && !noWebGL} data-testid="projection-auto" disabled={noWebGL} onClick={()=>pickProjection('auto')}>{t('mapAuto')}</button>
                <button aria-pressed={world && (!automatic || noWebGL)} data-testid="projection-world" onClick={()=>pickProjection('world')}>{t('mapWorld')}</button>
                <button aria-pressed={!automatic && !world && projection === 'detail'} disabled={noWebGL} data-testid="projection-detail" onClick={()=>pickProjection('detail')}>{t('p6Detail')}</button>
                <button aria-pressed={projection === 'globe'} disabled={noWebGL} data-testid="toggle-globe" onClick={()=>pickProjection('globe')}>{t('globe')}</button>
              </div>
              <small>{noWebGL ? t('webglFallback') : automatic ? t('mapAutoHelp') : t('mapManualHelp')}</small>
              {proSwitch}
            </> : <button data-testid="toggle-globe" aria-pressed={globe} onClick={()=>{toggleGlobe();setPanel(null)}}>{t('globe')}</button>}
            {!world && <label className="map-option">
              <input type="checkbox" role="switch" data-testid="toggle-fog" checked={fog} onChange={e=>setFog(e.target.checked)}/>
              <span>{s.mode==='journey'?t('routeFog'):t('mapFog')}<small>{t('fogHint')}</small></span>
            </label>}
            <div className="view-actions">
              {!world && <button onClick={()=>{setFit(n=>n+1);setPanel(null)}}>{s.mode==='journey'?t('fitRoute'):t('fitKnown')}</button>}
              <button data-testid="focus-map" onClick={()=>{setQuiet(true);setPanel(null)}}>{t('p6FocusMap')}</button>
            </div>
            <h3>{t('mapModes')}</h3>
          </div>}
          <div className="modes" role="group" aria-label={panelTitle.layers}>{MODES.map(m=><button key={m.id} data-mode={m.id} className={s.mode===m.id?'on':''} aria-pressed={s.mode===m.id} onClick={()=>goMode(m.id)}>{t(m.key)}<small>{t(m.hint)}</small></button>)}</div></>}
        {panel==='discover'&&<>
          <div className="library-links"><h3>{t('atlasJourneys')}</h3>
          <button onClick={()=>open('persp')}>{t('perspectives')}</button>
          <button data-testid="open-stories" onClick={()=>{setPanel(null);setStoryMenu(true)}}>{t('stButton')}</button>
          <button onClick={()=>goMode('journey')}>{t('modeJourney')}</button>
          <button data-testid="open-contacts" onClick={()=>open('contacts')}>{t('contactTitle')}</button>
          <button data-testid="open-scenarios" onClick={()=>open('roles')}>{panelTitle.roles}</button>
          <h3>{t('atlasCollection')}</h3>
          <button data-testid="open-worldview" onClick={()=>goMode('worldview')}>{t('modeWorldview')}</button>
          <button data-testid="open-gallery" onClick={()=>{setPanel(null);openGallery()}}>{t('gallery')}</button>
          <button data-testid="open-wm" onClick={()=>{setPanel(null);patch({worldMapId:atlas.worldMapIndex?.[0]?.id??null,worldMapAnn:null})}}>{t('wmButton')}</button>
          <button data-testid="open-chains" onClick={()=>{setPanel(null);patch({chain:atlas.chainIndex?.[0]?.id??'tupaia-to-endeavour',chainStage:0})}}>{t('kcButton')}</button>
          <button onClick={()=>goMode('transmission')}>{t('modeTransmission')}</button>
          </div>
          <section className="first-visit" data-testid="first-visit" aria-labelledby="fv-title"><h3 id="fv-title">{t('fvTitle')}</h3><p>{t('fvLead')}</p><ObserverExamples lang={lang} visit={startObserver} />
            <div className="fv-actions"><button data-testid="fv-compare" onClick={askRomeChina}>{t('fvCompare')} →</button><button data-testid="fv-journey" onClick={askPolo}>{t('fvJourney')} →</button></div>
            <p className="note">{t('fvEvidence')}</p><p className="note">{t('fvStatus')}</p></section>
          <div className="editorial"><small>{t('p6HistoricalQuestion')}</small><h3>{t('p6HowFarNorthDidThe')}</h3><button onClick={askThule}>{t('p6ExploreThule')} →</button></div>
        </>}
        {panel==='contacts'&&<ContactReader lang={lang} t={t} settlement={data.settlement} visit={(figure,year,role,target)=>{
          goMode('known'); setProjection('world'); setGlobe(false); setCam(home); setModernScale(false)
          patch({...DEFAULT_STATE,figure,role,year,yearB:year,featureId:areaFeatureId(target)})
          setSheet('info'); setSnap('half')
        }}/>}
        {panel==='roles'&&<><p>{t('p6ChooseARoleToExplore')}</p><div className="contents">{atlas.scenarioIndex?.map(r=><button key={r.id} data-testid={`role-${r.id}`} onClick={()=>{const years:Record<string,number>={'roman-reader-pliny':80,'red-sea-merchant-mariner':80,'florentine-factor-bardi':1340,'song-trade-inspector':1225,'mexica-pochteca':1500};setPanel(null);patch({scenario:'t~'+r.id+'~'+(years[r.id]??Math.round((r.validFrom+r.validTo)/2))+'~'+(r.id==='roman-reader-pliny'?'literate':'unspecified')+'~*~',scenarioB:null})}}>{r.title}<small>{displayYear(r.validFrom)} – {displayYear(r.validTo)}</small></button>)}
          <button data-testid="open-persona" onClick={()=>{setPanel(null);patch({persona:'medieval-peasants,1361,0,'})}}>{t('p6EarlierPersonalEvidenceIndex')}</button></div></>}
        {panel==='settings'&&<div className="contents">
          <button data-testid="open-privacy" onClick={()=>{setPanel(null);setPrivacy(true)}}>{t('privacyTitle')}<small>{t('privacyStats')}</small></button>
          {proSwitch}{!worldview && <SearchBox t={t} atlas={atlas} perspectiveId={s.perspectiveId} onPick={onSelect}/>}
          <Coordinates t={t} pos={s.figure} onPlace={point=>{
            if (!compare) { goMode('known'); setProjection('world'); setGlobe(false); setCam(home) }
            placeFigure(point)
          }}/>
          <button data-testid="open-coverage"  onClick={()=>{setPanel(null);setCoverage(true)}}>{t('coveragePanel')}</button><button onClick={()=>{setPanel(null);setAbout(true)}}>{t('about')}</button><button onClick={()=>{setPanel(null);void share()}}>{t('share')}</button><button onClick={()=>open('help')}>{panelTitle.help}</button><label>{t('language')} <select value={lang} onChange={e=>setLang(e.target.value as Lang)}>{LANGS.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}</select></label></div>}
        {panel==='help'&&<><p>{t('introLead')}</p><ol><li>{t('introStep1')}</li><li>{t('introStep2')}</li><li>{t('introStep3')}</li></ol><p>{t('p6ChooseAPerspectiveAboveThe')}</p><button onClick={askThule}>{t('p6TryTheThuleQuestion')} →</button></>}
        {panel==='time'&&<><YearField t={t} year={s.year} onYear={setYear} onTyped={typedYear} id="expanded-year"/>
          {figureDrives && <section className="time-range">
            <label>{t('periodScale')} <select data-testid="timeline-scale" value={modernScale?'modern':'all'} onChange={e=>{
              const modern = e.target.value==='modern'
              if (modern && s.year<1800) setYear(1800)
              setModernScale(modern)
            }}><option value="all">{t('periodAll')}</option><option value="modern">{t('periodModern')}</option></select></label>
            <div className="dates" role="group" aria-label={t('quickYear')}>
              {[100,1000,1492,1800,1850,1900,1950,2000,MAX_YEAR].map(y=><button key={y} data-testid={'quick-year-'+y} aria-pressed={s.year===y} onClick={()=>{setYear(y);setPanel(null)}}>{y}</button>)}
            </div>
          </section>}
          <p>{t('p6ModelledPeriod')}: {displayYear(perspective.existsFrom)} – {displayYear(perspective.existsTo)}</p><h3>{t(figureDrives?'modelYears':'p6AttestationYearsInTheDataset')}</h3><p className="note">{t(figureDrives?'modelYearsHint':'p6TheDateOfASource')}
            {figureDrives && s.evidence === 'reconstruction' && ' ' + t('traceEnd')}</p>
          <div className="dates">{yearsOf(perspective.id).map(y=><button key={y} aria-pressed={s.year===y} onClick={()=>setYear(y)}>{displayYear(y)}</button>)}</div><h3>{t('p6HistoricalEvents')}</h3><div className="contents">{relevantEvents.list.filter(x=>relevantEvents.rel.has(x.id)).map(e=><button key={e.id} onClick={()=>setYear(e.year)}>{e.title}<small>{displayYear(e.year)}</small></button>)}</div><label>{t('speed')} <select value={speed} onChange={e=>setSpeed(+e.target.value)}>{[10,25,50,100,250].map(v=><option key={v} value={v}>{v} {t('yearsPerSecond')}</option>)}</select></label></>}
      </Folio>}
      {(storyMenu || s.story) && <Suspense fallback={null}><StoryPanel t={t} atlas={atlas} storyId={storyMenu ? null : s.story} step={s.storyStep}
        onOpen={(id) => { setStoryMenu(false); patch({ story: id, storyStep: 0 }) }}
        onStep={(story, n) => { const st = story.steps[n].state; setTxSel(null); setS((o) => ({ ...o, figure: null, figureLock: null, story: story.id, storyStep: n, mode: (st.mode as Mode) ?? 'known', perspectiveId: st.perspectiveId ?? o.perspectiveId, year: st.year ?? o.year, featureId: st.featureId ?? null,
          worldMapId: st.worldMapId ?? null, worldMapAnn: st.worldMapAnn ?? null, persona: st.persona ?? null, personaB: st.personaB ?? null })); setFit((x) => x + 1) }}
        onClose={() => { setStoryMenu(false); patch({ story: null, storyStep: 0 }) }} /></Suspense>}
      {s.persona && <Suspense fallback={null}><PersonaPanel t={t} atlas={atlas} persona={s.persona} personaB={s.personaB} onChange={(p, b) => patch({ persona: p, personaB: b })} onClose={() => patch({ persona: null, personaB: null })} onScenarios={() => patch({ persona: null, personaB: null, scenario: 't~red-sea-merchant-mariner~70~unspecified~*~', scenarioB: null })} /></Suspense>}
      {s.chain && <Suspense fallback={null}><ChainPanel t={t} atlas={atlas} chain={s.chain} stage={s.chainStage} onChange={(c, n) => patch({ chain: c, chainStage: n })} onShowFeature={(id) => { patch({ ...(worldview ? { mode: 'known' as Mode } : {}), chain: null, chainStage: 0, featureId: id }); setSheet('info') }} onClose={() => patch({ chain: null, chainStage: 0 })} /></Suspense>}
      {s.scenario && <Suspense fallback={null}><ScenarioPanel t={t} atlas={atlas} land={data.land} scenario={s.scenario} scenarioB={s.scenarioB} onChange={(a, b) => patch({ scenario: a, scenarioB: b })} onClose={() => patch({ scenario: null, scenarioB: null })} /></Suspense>}
      {s.worldMapId && <Suspense fallback={null}><WorldMapViewer t={t} atlas={atlas} mapId={s.worldMapId} annId={s.worldMapAnn} onChange={(m, an) => patch({ worldMapId: m, worldMapAnn: an })}
        onShowOnMap={(id) => { patch({ ...(worldview ? { mode: 'known' as Mode } : {}), worldMapId: null, worldMapAnn: null, featureId: id }); setSheet('info') }} onClose={() => patch({ worldMapId: null, worldMapAnn: null })} /></Suspense>}
      {gallery && <Gallery t={t} atlas={atlas} perspectiveId={s.perspectiveId} onClose={() => setGallery(false)} onViewer={id=>{setGallery(false);patch({worldMapId:id,worldMapAnn:null})}} />}
      {coverage && <CoveragePanel t={t} atlas={atlas} onClose={() => setCoverage(false)} />}
      {about && <About t={t} atlas={atlas} onClose={() => setAbout(false)} />}
    </div>
  )
}
