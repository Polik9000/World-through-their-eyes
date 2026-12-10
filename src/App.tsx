import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapView, { type JourneyMapView, type MapViewState, type TxView } from './components/MapView'
import JourneyPanel from './components/JourneyPanel'
import Timeline, { YearField } from './components/Timeline'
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
import CoveragePanel from './components/CoveragePanel'
import CompareSummary from './components/CompareSummary'
import { loadAll, loadJourneys, type Loaded } from './lib/data'
import { knownStopIds, reachedStopIds, stepFrom } from './lib/journey'
import { isEarthReferenced, type Journey } from './lib/types'
import { buildIndex, changeYears, compareResolutions, resolveKnowledge } from './lib/resolve'
import { styleCompare, styleResolution, labelFor, labelsForStyles } from './lib/styles'
import CosmologyDiagram from './components/CosmologyDiagram'
import { catalogOf } from './lib/coverage'
import { DEFAULT_STATE, decodeState, encodeState, type AppState, type Mode } from './lib/urlstate'
import type { Theme } from './lib/palette'
import type { Key } from './i18n'
import { LANGS, makeT, type Lang } from './i18n'
import { MAX_YEAR, MIN_YEAR, addYears, formatYear, fromAstronomical, toAstronomical } from './lib/years'
import type { FeatureStyle } from './lib/palette'

const MODES: { id: Mode; key: 'modeKnown' | 'modeReconstruction' | 'modeActual' | 'modeTransmission' | 'modeCompare' | 'modeJourney'; hint: 'modeKnownHint' | 'modeReconHint' | 'modeActualHint' | 'modeTransHint' | 'modeCompareHint' | 'modeJourneyHint' }[] = [
  { id: 'known', key: 'modeKnown', hint: 'modeKnownHint' }, { id: 'recon', key: 'modeReconstruction', hint: 'modeReconHint' }, { id: 'actual', key: 'modeActual', hint: 'modeActualHint' },
  { id: 'transmission', key: 'modeTransmission', hint: 'modeTransHint' }, { id: 'compare', key: 'modeCompare', hint: 'modeCompareHint' }, { id: 'journey', key: 'modeJourney', hint: 'modeJourneyHint' },
]
const EMPTY = new Map<string, FeatureStyle>()
const fade = (m: Map<string, FeatureStyle>, k: number) => new Map([...m].map(([id, s]) => [id, { ...s, opacity: s.opacity * k }]))

export default function App() {
  const [data, setData] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [s, setS] = useState<AppState>(() => ({ ...DEFAULT_STATE, ...decodeState(location.hash) }))
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('wtte-theme') as Theme) || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('wtte-lang') as Lang) || 'en')
  const [sheet, setSheet] = useState<'none' | 'persp' | 'info'>('none')
  const [sidebar, setSidebar] = useState(true)
  const [legendOpen, setLegendOpen] = useState(() => matchMedia('(min-width: 900px)').matches)
  const [gallery, setGallery] = useState(false), [about, setAbout] = useState(false), [coverage, setCoverage] = useState(false)
  const [storyMenu, setStoryMenu] = useState(false)
  const [intro, setIntro] = useState(() => !localStorage.getItem('wtte-intro') && !location.hash.replace('#', '').replace('/', ''))
  const [fog, setFog] = useState(false), [globe, setGlobe] = useState(false)
  const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(50)
  const [txSel, setTxSel] = useState<string | null>(null)
  const [journeys, setJourneys] = useState<Journey[] | null>(null)
  const [jspeed, setJspeed] = useState(1)
  const [view, setView] = useState<MapViewState | undefined>()
  const [fit, setFit] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const t = useMemo(() => makeT(lang), [lang])

  useEffect(() => { loadAll().then(setData).catch((e) => setError(String(e))) }, [])
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('wtte-theme', theme) }, [theme])
  useEffect(() => { document.documentElement.lang = lang; localStorage.setItem('wtte-lang', lang) }, [lang])
  // While a journey plays the URL is not rewritten every frame; it is updated when playback pauses.
  useEffect(() => { if (playing && s.mode === 'journey') return; history.replaceState(null, '', '#' + encodeState(s)) }, [s, playing])
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 4500); return () => clearTimeout(id) }, [toast])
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
  const resA = useMemo(() => (index ? resolveKnowledge(index, s.perspectiveId, s.year, opts) : null), [index, s.perspectiveId, s.year, opts])
  const resB = useMemo(() => (index && s.mode === 'compare' ? resolveKnowledge(index, s.compareB, yearB, opts) : null), [index, s.mode, s.compareB, yearB, opts])
  const names = useMemo(() => new Map((data?.atlas.features ?? []).map((f) => [f.id, f.modernName])), [data])
  const featureMap = useMemo(() => new Map((data?.atlas.features ?? []).map((f) => [f.id, f])), [data])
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
  const perspective = data?.atlas.perspectives.find((p) => p.id === s.perspectiveId)
  const tlRef = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = tlRef.current; if (!el) return; const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--tl-h', el.offsetHeight + 'px')); ro.observe(el); return () => ro.disconnect() })
  // Entering compare: collapse the legend, and never default pane B to a perspective that does not exist at that date.
  useEffect(() => { if (s.mode === 'compare') setLegendOpen(false) }, [s.mode])
  useEffect(() => {
    if (!data || s.mode !== 'compare') return
    const ok = (id: string) => { const q = data.atlas.perspectives.find((x) => x.id === id); return !!q && q.existsFrom <= yearB && yearB <= q.existsTo }
    if (ok(s.compareB) && s.compareB !== s.perspectiveId) return
    const alt = data.atlas.perspectives.find((x) => x.type !== 'aggregate' && x.id !== s.perspectiveId && ok(x.id))
    if (alt) patch({ compareB: alt.id })
    // deliberately only on entering compare: later explicit choices of B are respected (pane shows "not modelled")
  }, [data, s.mode]) // eslint-disable-line

  // ---- selecting perspectives: out-of-range selections jump to a year inside the modelled period, and say so ----
  const goTo = useCallback((id: string, year?: number) => {
    if (!data || !index) return
    const p = data.atlas.perspectives.find((x) => x.id === id)!
    let y = year ?? s.year
    const jEntry = s.mode === 'journey' ? data.atlas.journeyIndex?.find((e) => e.perspectiveId === id) : undefined
    if (jEntry) y = Math.floor(jEntry.startYear)
    if (y < p.existsFrom || y > p.existsTo) {
      const cy = changeYears(index, id).filter((c) => c >= p.existsFrom && c <= p.existsTo)
      const target = y < p.existsFrom ? (cy[0] ?? p.existsFrom) : (cy[cy.length - 1] ?? p.existsTo)
      setToast(`${p.shortName} is modelled for ${formatYear(p.existsFrom)} – ${formatYear(p.existsTo)}; jumped to ${formatYear(target)}.`)
      y = target
    }
    setTxSel(null)
    setS((o) => ({ ...o, perspectiveId: id, year: y, ...(o.linkDates ? { yearB: y } : {}), featureId: null,
      ...(o.mode === 'journey' ? (jEntry ? { journeyId: jEntry.id, journeyT: jEntry.startYear, journeySeg: null } : { mode: 'known' as Mode, journeyId: null, journeyT: null, journeySeg: null }) : {}) }))
    setSheet('none'); setFit((n) => n + 1)
  }, [data, index, s.year, s.mode])

  // ---- events ----
  const relevantEvents = useMemo(() => {
    if (!data || !perspective) return { rel: new Set<string>(), list: [] as typeof data extends null ? never : Loaded['atlas']['events'] }
    const ids = perspective.type === 'aggregate' ? new Set(perspective.members) : new Set([perspective.id])
    const rel = new Set(data.atlas.events.filter((e) => !e.perspectiveIds || e.perspectiveIds.some((x) => ids.has(x))).map((e) => e.id))
    return { rel, list: [...data.atlas.events].sort((a, b) => a.year - b.year) }
  }, [data, perspective])
  const stepEvent = useCallback((dir: 1 | -1) => {
    if (s.mode === 'journey' && journey) { setJT(stepFrom(journey, s.journeyT ?? journey.startYear, dir)); return }
    const pool = relevantEvents.list.filter((e) => relevantEvents.rel.has(e.id))
    const cand = dir === 1 ? pool.filter((e) => e.year > s.year) : pool.filter((e) => e.year < s.year).reverse()
    if (cand[0]) setYear(cand[0].year)
  }, [relevantEvents, s.year, setYear, s.mode, journey, s.journeyT, setJT])

  // ---- playback ----
  const yearRef = useRef(s.year); yearRef.current = s.year
  useEffect(() => {
    if (!playing || !perspective || s.mode === 'journey') return
    const lo = Math.max(MIN_YEAR, perspective.existsFrom), hi = Math.min(MAX_YEAR, perspective.existsTo)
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
  }, [playing, speed, perspective, setYear, s.mode])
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
      if (el.closest('input, select, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === ',') stepEvent(-1)
      else if (e.key === '.') stepEvent(1)
      else if (e.key.toLowerCase() === 'p') setPlaying((v) => !v)
      else if (e.key === 'Escape') { setSheet('none'); setTxSel(null) }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [stepEvent])

  if (error) return <div className="splash" role="alert">{t('loadError')} {error}</div>
  if (!data || !index || !resA || !perspective) return <div className="splash" role="status">{t('loading')}</div>

  const atlas = data.atlas
  const compare = s.mode === 'compare'
  const overlay = compare && s.layout === 'overlay' && resB
  const { stylesA, stylesB, labelsA, labelsB } = vis!
  const memberIds = perspective.type === 'aggregate' ? perspective.members! : [perspective.id]
  const hist = s.mode === 'recon' ? atlas.historicalGeometry.filter((h) => memberIds.includes(h.perspectiveId) && s.year >= h.validFrom && s.year <= h.validTo) : []
  const tx: TxView[] = s.mode === 'transmission' ? atlas.transmissions.filter((x) => x.perspectiveIds.some((id) => memberIds.includes(id))).map((x) => ({ t: x, year: s.year })) : []
  const onSelect = (id: string | null) => { setTxSel(null); patch({ featureId: id }); if (id) setSheet('info') }
  const onSelectTx = (id: string) => { setTxSel(id); setSheet('info') }
  const changeMode = (m: Mode) => { setPlaying(false); setTxSel(null); patch({ mode: m, ...(m !== 'journey' ? {} : {}) }); setFit((n) => n + 1) }
  const jt = s.journeyT ?? journey?.startYear ?? 0
  const jStopOf = journey?.stops.find((x) => x.featureId === s.featureId)
  const jmv: JourneyMapView | null = journey ? {
    j: journey, t: jt, showRoute: s.journeyView !== 'knowledge', selectedSeg: s.journeySeg, selectedStop: jStopOf?.id ?? null,
    reached: reachedStopIds(journey, jt), known: knownStopIds(journey, claimsById, jt),
    stopLabel: (presence, disputed) => `${t(`pres_${presence}` as Key)}${disputed ? ` · ${t('jDisputed')}` : ''}`, travellerLabel: `${perspective.shortName}, ${Math.round(jt)}`,
  } : null
  const onJourneySeg = (id: string) => { setTxSel(null); patch({ journeySeg: id, featureId: null }); setSheet('info') }
  const onJourneyStop = (id: string) => { const st = journey?.stops.find((x) => x.id === id); if (st) { setTxSel(null); patch({ featureId: st.featureId, journeySeg: null }); setSheet('info') } }
  const mapProps = { fog, globe, data, theme, selectedId: s.featureId, onSelect, onSelectTx, hist: hist.filter(isEarthReferenced), tx, view, onView: setView, fitToken: fit, journey: jmv, onJourneySeg, onJourneyStop }
  const modeHint = t(MODES.find((m) => m.id === s.mode)!.hint)
  const jumpYear = (() => { const cy = changeYears(index, perspective.id).filter((c) => c >= perspective.existsFrom && c <= perspective.existsTo); return s.year < perspective.existsFrom ? cy[0] ?? perspective.existsFrom : cy[cy.length - 1] ?? perspective.existsTo })()
  const share = async () => { try { await navigator.clipboard.writeText(location.href); setToast(t('copied')) } catch { setToast(location.href) } }
  const perspB = atlas.perspectives.find((p) => p.id === s.compareB)!

  return (
    <div className={`app${sidebar ? '' : ' no-sidebar'}`} data-theme={theme}>
      <a className="skip" href="#main-map">Skip to map</a>
      <header className="topbar">
        <button className="icon-btn sb-toggle" onClick={() => (matchMedia('(max-width: 899px)').matches ? setSheet(sheet === 'persp' ? 'none' : 'persp') : setSidebar((v) => !v))} aria-label={t('perspectives')} aria-expanded={sidebar} title={t('perspectives')}>☰</button>
        <div className="brand"><h1>{t('appTitle')}</h1><span className="tag">{t('tagline')}</span></div>
        <div className="modes" role="group" aria-label="Map mode">
          {MODES.map((m) => <button key={m.id} className={s.mode === m.id ? 'on' : ''} aria-pressed={s.mode === m.id} onClick={() => changeMode(m.id)} title={t(m.hint)} data-mode={m.id}>{t(m.key)}</button>)}
        </div>
        <SearchBox t={t} atlas={atlas} perspectiveId={s.perspectiveId} onPick={(id) => { patch({ featureId: id }); setSheet('info') }} />
        <div className="actions">
          <button onClick={() => setGallery(true)}>{t('gallery')}</button>
          <button onClick={() => setStoryMenu(true)} data-testid="open-stories">{t('stButton')}</button>
          <button onClick={() => patch({ persona: 'medieval-peasants,1250,0,' })} data-testid="open-persona">{t('peButton')}</button>
          <button onClick={() => patch({ scenario: 't~red-sea-merchant-mariner~70~unspecified~*~', scenarioB: null })} data-testid="open-scenarios">{t('scButton')}</button>
          <button onClick={() => patch({ chain: data.atlas.chainIndex?.[0]?.id ?? 'tupaia-to-endeavour', chainStage: 0 })} data-testid="open-chains">{t('kcButton')}</button>
          <button onClick={() => patch({ worldMapId: data.atlas.worldMapIndex?.[0]?.id ?? null, worldMapAnn: null })} data-testid="open-wm">{t('wmButton')}</button>
          <button onClick={() => setCoverage(true)} data-testid="open-coverage">{t('coveragePanel')}</button>
          <button className="icon-btn" onClick={share} aria-label={t('share')} title={t('share')}>🔗</button>
          <button className="icon-btn" onClick={() => setAbout(true)} aria-label={t('about')} title={t('about')}>ⓘ</button>
          <select aria-label={t('language')} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>{LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
          <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`${t('theme')}: ${theme === 'dark' ? t('light') : t('dark')}`} title={t('theme')}>{theme === 'dark' ? '☀' : '☾'}</button>
        </div>
      </header>
      <div className="banner" role="note">{t('draftBanner')}</div>

      <main className="main">
        <aside className={`sidebar${sheet === 'persp' ? ' open' : ''}`} aria-label={t('perspectives')}>
          <PerspectivePanel t={t} atlas={atlas} year={s.year} selected={s.perspectiveId} onSelect={(id) => goTo(id)} includeCommunity={s.includeCommunity} includePossible={s.includePossible}
            onCommunity={(v) => patch({ includeCommunity: v })} onPossible={(v) => patch({ includePossible: v })} />
          <button className="sheet-close" onClick={() => setSheet('none')}>{t('close')}</button>
        </aside>

        <section className="stage" id="main-map">
          <div className="mode-hint" role="status">{s.mode === 'recon' ? t('reconBanner') : modeHint}</div>
          {compare && (
            <div className="compare-bar" role="group" aria-label={t('compare')}>
              <label>{t('perspectiveB')}
                <select value={s.compareB} onChange={(e) => patch({ compareB: e.target.value })} data-testid="compare-b">{atlas.perspectives.filter((p) => p.type !== 'aggregate').map((p) => <option key={p.id} value={p.id}>{p.shortName}</option>)}</select>
              </label>
              <label className="chk"><input type="checkbox" checked={s.linkDates} onChange={(e) => patch({ linkDates: e.target.checked, yearB: s.year })} /> {t('linkDates')}</label>
              {!s.linkDates && <span><span className="lbl">B:</span> <YearField t={t} year={s.yearB} onYear={(y) => patch({ yearB: y })} id="year-b" /></span>}
              <span className="seg" role="group" aria-label="Layout">
                <button className={s.layout === 'side' ? 'on' : ''} aria-pressed={s.layout === 'side'} onClick={() => patch({ layout: 'side' })}>{t('sideBySide')}</button>
                <button className={s.layout === 'overlay' ? 'on' : ''} aria-pressed={s.layout === 'overlay'} onClick={() => patch({ layout: 'overlay' })}>{t('overlay')}</button>
              </span>
              <span className="note">A = {perspective.shortName}, B = {perspB.shortName}</span>
            </div>
          )}
          <div className={`maps${compare && !overlay ? ' two' : ''}`}>
            <div className="pane">
              {compare && !overlay && <div className="pane-title">A · {perspective.shortName} · {formatYear(s.year)}</div>}
              <MapView {...mapProps} actual={s.mode === 'actual'} styles={stylesA} labels={labelsA} ariaLabel={`Map: ${perspective.name}, ${formatYear(s.year)}`} testId="map-a" />
              {!resA.exists && s.mode !== 'actual' && (
                <div className="empty-state" role="status"><h2>{t('notExistTitle')}</h2><p>{resA.reason}</p><button onClick={() => goTo(perspective.id, jumpYear)}>{t('jumpTo')} {formatYear(jumpYear)}</button></div>
              )}
            </div>
            {compare && !overlay && resB && (
              <div className="pane">
                <div className="pane-title">B · {perspB.shortName} · {formatYear(yearB)}</div>
                <MapView {...mapProps} actual={false} styles={stylesB} labels={labelsB} hist={[]} tx={[]} ariaLabel={`Map: ${perspB.name}, ${formatYear(yearB)}`} testId="map-b" />
                {!resB.exists && <div className="empty-state" role="status"><h2>{t('notExistTitle')}</h2><p>{resB.reason}</p></div>}
              </div>
            )}
          </div>
          {compare && cmp && <CompareSummary t={t} entries={cmp} names={names} />}
          <div className="map-tools">
            <button onClick={() => setFit((n) => n + 1)}>{t('fitKnown')}</button>
            <button aria-pressed={fog} onClick={() => setFog((v) => !v)} title={t('fogHint')} data-testid="toggle-fog">{t('fog')}</button>
            <button aria-pressed={globe} onClick={() => setGlobe((v) => !v)} title={t('globeHint')} data-testid="toggle-globe">{t('globe')}</button>
          </div>
          <Legend t={t} theme={theme} mode={s.mode} open={legendOpen} onToggle={() => setLegendOpen((v) => !v)} layout={s.layout} />
          {s.mode === 'recon' && (
            <div className="recon-panel" role="region" aria-label={t('modeReconstruction')}>
              {hist.length === 0 ? <p>{t('reconNone')}</p> : hist.map((h) => (
                <div key={h.id} className="recon-item" data-space={h.coordinateSpace}><strong>{h.title}</strong> <span className="badge">{h.kind.replace(/_/g, ' ')}</span>{h.diagram && <CosmologyDiagram d={h.diagram} title={h.title} />}<p>{h.basis}</p><p className="note warn">{h.caveat}</p></div>
              ))}
              <button className="linkish" onClick={() => setGallery(true)}>{t('gallery')} →</button>
            </div>
          )}
          {toast && <div className="toast" role="status">{toast}</div>}
        </section>

        <aside className={`infopanel${sheet === 'info' ? ' open' : ''}`} aria-label="Information">
          <button className="sheet-close" onClick={() => setSheet('none')}>{t('close')}</button>
          {s.mode === 'journey' && !journey && <p className="note" role="status">{t('jLoading')}</p>}
          {s.mode === 'journey' && journey && (
            <JourneyPanel t={t} atlas={atlas} journey={journey} claims={claimsById} time={jt} view={s.journeyView} onView={(v) => patch({ journeyView: v })}
              playing={playing} onPlay={setPlaying} speed={jspeed} onSpeed={setJspeed} onTime={setJT} onPrev={() => stepEvent(-1)} onNext={() => stepEvent(1)}
              selectedSeg={s.journeySeg} onSeg={(id) => patch({ journeySeg: id })} selectedStop={jStopOf?.id ?? null} onStop={(id) => patch({ featureId: id ? journey.stops.find((x) => x.id === id)?.featureId ?? null : null })} />
          )}
          {(s.mode !== 'journey' || (s.featureId && !jStopOf)) && <InfoPanel t={t} theme={theme} atlas={atlas} index={index} res={resA} year={s.year} perspectiveId={s.perspectiveId} featureId={s.featureId} txId={txSel}
            onFeature={(id) => { setTxSel(null); patch({ featureId: id }) }} onTx={setTxSel} onYear={setYear} onPerspective={(id, y) => goTo(id, y)} onGallery={() => setGallery(true)} />}
        </aside>
      </main>

      <div className="tl-wrap" ref={tlRef}>
        <div className="persp-line"><span className="pl-name">{perspective.name}</span>{!resA.exists && <span className="badge warn-b">{t('notExistTitle')}</span>}<span className="mobile-only"><button onClick={() => setSheet(sheet === 'info' ? 'none' : 'info')}>{t('overview')}</button><button onClick={() => setSheet('persp')}>{t('perspectives')}</button></span></div>
        <Timeline hideSpeed={s.mode === 'journey'} t={t} year={s.year} onYear={setYear} perspective={perspective} events={relevantEvents.list} relevant={relevantEvents.rel} playing={playing} onPlay={setPlaying} speed={speed} onSpeed={setSpeed}
          onPrev={() => stepEvent(-1)} onNext={() => stepEvent(1)} />
      </div>
      {intro && !s.story && !s.persona && !s.scenario && !s.chain && !s.worldMapId && !storyMenu && (
        <aside className="intro-card" role="region" aria-label={t('introTitle')} data-testid="intro">
          <h2>{t('introTitle')}</h2><p>{t('introText')}</p>
          <div className="intro-actions">
            <button onClick={() => { setIntro(false); setStoryMenu(true) }}>{t('introStories')}</button>
            <button onClick={() => { setIntro(false); patch({ worldMapId: data.atlas.worldMapIndex?.[0]?.id ?? null }) }}>{t('introMaps')}</button>
            <button onClick={() => { setIntro(false); patch({ persona: 'medieval-peasants,1250,0,' }) }}>{t('introPersona')}</button>
            <button className="linkish" onClick={() => { setIntro(false); localStorage.setItem('wtte-intro', '1') }} data-testid="intro-skip">{t('introSkip')}</button>
          </div>
        </aside>)}
      {(storyMenu || s.story) && <Suspense fallback={null}><StoryPanel t={t} atlas={atlas} storyId={storyMenu ? null : s.story} step={s.storyStep}
        onOpen={(id) => { setStoryMenu(false); patch({ story: id, storyStep: 0 }) }}
        onStep={(story, n) => { const st = story.steps[n].state; setTxSel(null); setS((o) => ({ ...o, story: story.id, storyStep: n, mode: (st.mode as Mode) ?? 'known', perspectiveId: st.perspectiveId ?? o.perspectiveId, year: st.year ?? o.year, featureId: st.featureId ?? null,
          worldMapId: st.worldMapId ?? null, worldMapAnn: st.worldMapAnn ?? null, persona: st.persona ?? null, personaB: st.personaB ?? null })); setFit((x) => x + 1) }}
        onClose={() => { setStoryMenu(false); patch({ story: null, storyStep: 0 }) }} /></Suspense>}
      {s.persona && <Suspense fallback={null}><PersonaPanel t={t} atlas={atlas} persona={s.persona} personaB={s.personaB} onChange={(p, b) => patch({ persona: p, personaB: b })} onClose={() => patch({ persona: null, personaB: null })} onScenarios={() => patch({ persona: null, personaB: null, scenario: 't~red-sea-merchant-mariner~70~unspecified~*~', scenarioB: null })} /></Suspense>}
      {s.chain && <Suspense fallback={null}><ChainPanel t={t} atlas={atlas} chain={s.chain} stage={s.chainStage} onChange={(c, n) => patch({ chain: c, chainStage: n })} onShowFeature={(id) => { patch({ chain: null, chainStage: 0, featureId: id }); setSheet('info') }} onClose={() => patch({ chain: null, chainStage: 0 })} /></Suspense>}
      {s.scenario && <Suspense fallback={null}><ScenarioPanel t={t} atlas={atlas} land={data.land} scenario={s.scenario} scenarioB={s.scenarioB} onChange={(a, b) => patch({ scenario: a, scenarioB: b })} onClose={() => patch({ scenario: null, scenarioB: null })} /></Suspense>}
      {s.worldMapId && <Suspense fallback={null}><WorldMapViewer t={t} atlas={atlas} mapId={s.worldMapId} annId={s.worldMapAnn} onChange={(m, an) => patch({ worldMapId: m, worldMapAnn: an })}
        onShowOnMap={(id) => { patch({ worldMapId: null, worldMapAnn: null, featureId: id }); setSheet('info') }} onClose={() => patch({ worldMapId: null, worldMapAnn: null })} /></Suspense>}
      {gallery && <Gallery t={t} atlas={atlas} perspectiveId={s.perspectiveId} onClose={() => setGallery(false)} />}
      {coverage && <CoveragePanel t={t} atlas={atlas} onClose={() => setCoverage(false)} />}
      {about && <About t={t} atlas={atlas} onClose={() => setAbout(false)} />}
    </div>
  )
}
