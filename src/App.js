import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import ContactReader from './components/ContactReader';
import Coordinates from './components/Coordinates';
import World, { home, detailCamera, overviewCamera } from './components/World';
import { Folio } from './components/Folio';
import { CLASS_KEYS, PALETTE } from './lib/palette';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapView from './components/MapView';
import JourneyPanel from './components/JourneyPanel';
import Timeline, { YearField } from './components/Timeline';
import PerspectivePanel from './components/PerspectivePanel';
import InfoPanel from './components/InfoPanel';
import Legend from './components/Legend';
import SearchBox from './components/SearchBox';
import Gallery from './components/Gallery';
import { lazy, Suspense } from 'react';
const Worldview = lazy(() => import('./components/Worldview'));
const StoryPanel = lazy(() => import('./components/StoryPanel'));
const PersonaPanel = lazy(() => import('./components/PersonaPanel'));
const ScenarioPanel = lazy(() => import('./components/ScenarioPanel'));
const ChainPanel = lazy(() => import('./components/ChainPanel'));
const WorldMapViewer = lazy(() => import('./components/WorldMapViewer'));
import About from './components/About';
import EvidencePreview from './components/EvidencePreview';
import { KnowledgeGap } from './components/KnowledgeStory';
import { horizons, isHorizon } from './lib/modern';
import FigurePanel from './components/FigurePanel';
import { loadCsDict, setDataLocale, translate } from './lib/l10n';
import { figureAt, figureChangeYears, formatPos, ROLES } from './lib/figure';
import { buildObserver, isLocalId, localIdOf, areaFeatureId, observerChangeYears, perspectiveFor, zoneIdOf } from './lib/local';
import { activeAt, areaOf, cultureStrip, txt, zoneOf } from './lib/settlement';
import CoveragePanel from './components/CoveragePanel';
import { CompareDock, CompareGap, CompareHeader, CompareScope, comparisonView } from './components/CompareControls';
import CompareKey from './components/CompareKey';
import { loadAll, loadJourneysRaw } from './lib/data';
import { knownStopIds, reachedStopIds, stepFrom } from './lib/journey';
import { isEarthReferenced } from './lib/types';
import { buildIndex, changeYears, compareResolutions, resolveKnowledge } from './lib/resolve';
import { styleCompare, styleResolution, labelFor, labelsForStyles } from './lib/styles';
import CosmologyDiagram from './components/CosmologyDiagram';
import { catalogOf } from './lib/coverage';
import { bare, firstView, openView, preferences, savedView, VIEW_KEY } from './lib/preferences';
import { existingView } from './lib/existingView';
import { msg } from './lib/messages';
import { DEFAULT_STATE, decodeState, encodeState } from './lib/urlstate';
import { LANGS, makeT } from './i18n';
import { MAX_YEAR, MIN_YEAR, formatYear, setYearLocale, fromAstronomical, toAstronomical } from './lib/years';
const MODES = [
    { id: 'known', key: 'modeKnown', hint: 'modeKnownHint' }, { id: 'recon', key: 'modeReconstruction', hint: 'modeReconHint' }, { id: 'actual', key: 'modeActual', hint: 'modeActualHint' },
    { id: 'transmission', key: 'modeTransmission', hint: 'modeTransHint' }, { id: 'compare', key: 'modeCompare', hint: 'modeCompareHint' }, { id: 'journey', key: 'modeJourney', hint: 'modeJourneyHint' },
    { id: 'worldview', key: 'modeWorldview', hint: 'modeWorldviewHint' },
];
const EMPTY = new Map();
const NO_LAYERS = [];
const fade = (m, k) => new Map([...m].map(([id, s]) => [id, { ...s, opacity: s.opacity * k }]));
export default function App() {
    const [dataRaw, setData] = useState(null);
    const [error, setError] = useState(null);
    const [s, setS] = useState(() => bare(location.hash) ? firstView : { ...DEFAULT_STATE, ...decodeState(location.hash) });
    const [theme, setTheme] = useState(() => preferences.getItem('wtte-theme') === 'light' ? 'light' : 'dark');
    const [lang, setLang] = useState(() => preferences.getItem('wtte-lang') === 'cs' || (!preferences.getItem('wtte-lang') && navigator.language.toLowerCase().startsWith('cs')) ? 'cs' : 'en');
    // Czech text for the whole dataset: the dictionary is fetched once; until it arrives the English text shows.
    const [csDict, setCsDict] = useState(null);
    useEffect(() => { if (lang === 'cs' && !csDict)
        loadCsDict().then(setCsDict).catch(() => { }); }, [lang, csDict]);
    const data = useMemo(() => dataRaw && lang === 'cs' && csDict ? { ...dataRaw, atlas: translate(dataRaw.atlas, csDict) } : dataRaw, [dataRaw, lang, csDict]);
    const [placing, setPlacing] = useState(false);
    const [sheet, setSheet] = useState(() => decodeState(location.hash).featureId ? 'info' : 'none');
    const [panel, setPanel] = useState(null);
    const [detailHidden, setDetailHidden] = useState(false);
    const [quiet, setQuiet] = useState(false);
    const [cam, setCam] = useState(home);
    const [projection, setProjection] = useState(() => preferences.getItem('wtte-projection') === 'detail' ? 'detail' : 'world');
    const [evidenceLevel, setEvidenceLevel] = useState(0);
    useEffect(() => { preferences.setItem('wtte-projection', projection === 'world' ? 'world' : 'detail'); }, [projection]);
    const displayYear = (year) => lang === 'cs' ? Math.abs(year) + (year < 0 ? ' př. n. l.' : ' n. l.') : formatYear(year);
    // The perspective catalogue is opened contextually instead of occupying a permanent sidebar.
    const [legendOpen, setLegendOpen] = useState(false);
    const [gallery, setGallery] = useState(false), [about, setAbout] = useState(false), [coverage, setCoverage] = useState(false);
    const [storyMenu, setStoryMenu] = useState(false);
    const [intro, setIntro] = useState(() => !preferences.getItem('wtte-intro') && !location.hash.replace('#', '').replace('/', ''));
    const [bannerOpen, setBannerOpen] = useState(() => preferences.getItem('wtte-banner') !== 'closed');
    // Bottom sheet on phones: peek (name only) / half / full. Ignored on wide screens, where the record is a side column.
    const narrow = () => window.matchMedia('(max-width: 899px)').matches;
    const [snap, setSnap] = useState(() => (narrow() ? 'peek' : 'half'));
    const sheetDrag = useRef(null);
    const [fog, setFog] = useState(false), [globe, setGlobe] = useState(false);
    const [modernScale, setModernScale] = useState(false);
    useEffect(() => { if (s.year < 1800)
        setModernScale(false); }, [s.year]);
    const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(50);
    const [txSel, setTxSel] = useState(null);
    const [rawJourneys, setJourneys] = useState(null);
    const journeys = useMemo(() => rawJourneys && lang === 'cs' && csDict
        ? translate(rawJourneys, csDict) : rawJourneys, [rawJourneys, lang, csDict]);
    const [jspeed, setJspeed] = useState(1);
    const [view, setView] = useState();
    const [fit, setFit] = useState(0);
    const [noWebGL, setNoWebGL] = useState(false);
    const [toast, setToast] = useState(null);
    setYearLocale(lang);
    setDataLocale(lang);
    const t = useMemo(() => makeT(lang), [lang]);
    const known = useCallback((id) => !!dataRaw?.atlas.perspectives.some(p => p.id === id), [dataRaw]);
    useEffect(() => {
        let cancelled = false;
        loadAll().then(loaded => {
            if (cancelled)
                return;
            const opened = openView(location.hash, id => loaded.atlas.perspectives.some(p => p.id === id)), found = existingView(opened, loaded);
            if (found !== opened)
                setToast(makeT(lang)('linkUnknown'));
            setS(comparisonView(found, loaded, !!decodeState(location.hash).compareB));
            setData(loaded);
        }).catch(e => { if (!cancelled)
            setError(String(e)); });
        return () => { cancelled = true; };
    }, []);
    useEffect(() => {
        if (!dataRaw || playing)
            return;
        const value = savedView(s, known);
        if (value && value !== preferences.getItem(VIEW_KEY))
            preferences.setItem(VIEW_KEY, value);
    }, [known, dataRaw, playing, s]);
    useEffect(() => { document.documentElement.dataset.theme = theme; preferences.setItem('wtte-theme', theme); }, [theme]);
    useEffect(() => { document.documentElement.lang = lang; preferences.setItem('wtte-lang', lang); }, [lang]);
    // While a journey plays the URL is not rewritten every frame; it is updated when playback pauses.
    const routeKey = (x) => JSON.stringify([x.perspectiveId, x.mode, x.featureId, x.comparisonSide, x.compareB, x.layout, x.journeyId, x.journeySeg, x.witness, x.modernView, x.worldMapId, x.worldMapAnn, x.persona, x.personaB, x.scenario, x.scenarioB, x.chain, x.chainStage, x.story, x.storyStep, x.role]);
    const lastRoute = useRef('');
    useEffect(() => {
        const restore = () => {
            const opened = openView(location.hash, known), restored = dataRaw ? existingView(opened, dataRaw) : opened;
            if (restored !== opened)
                setToast(t('linkUnknown'));
            const next = dataRaw ? comparisonView(restored, dataRaw, !!decodeState(location.hash).compareB) : restored;
            lastRoute.current = routeKey(next);
            setPlaying(false);
            setQuiet(false);
            setPlacing(false);
            setTxSel(null);
            setIntro(false);
            setPanel(null);
            setDetailHidden(false);
            setSheet(next.featureId ? 'info' : 'none');
            setS(next);
        };
        window.addEventListener('popstate', restore);
        window.addEventListener('hashchange', restore);
        return () => { window.removeEventListener('popstate', restore); window.removeEventListener('hashchange', restore); };
    }, [known, dataRaw, t]);
    useEffect(() => {
        if (!dataRaw || playing)
            return;
        const key = routeKey(s), hash = '#' + encodeState(s);
        if (location.hash !== hash) {
            // Do not trap Back on an unsupported projection or comparison.
            const recovering = noWebGL && s.mode === 'known' && decodeState(location.hash).mode !== 'known';
            history[!recovering && lastRoute.current && key !== lastRoute.current ? 'pushState' : 'replaceState'](null, '', hash);
        }
        lastRoute.current = key;
    }, [s, playing, dataRaw, noWebGL]);
    useEffect(() => { setEvidenceLevel(0); setDetailHidden(false); }, [s.featureId]);
    useEffect(() => { if (!toast)
        return; const id = setTimeout(() => setToast(null), 4500); return () => clearTimeout(id); }, [toast]);
    // The same hash navigation can dispatch both popstate and hashchange.
    // Keep the fallback active even if a second event restores the failed mode.
    useEffect(() => {
        if (!noWebGL || s.mode === 'worldview')
            return;
        const supportsSvg = s.mode === 'compare' || s.mode === 'known';
        if (projection === 'world' && supportsSvg && !globe)
            return;
        setPlaying(false);
        setTxSel(null);
        setProjection('world');
        setGlobe(false);
        if (!supportsSvg)
            setS(old => ({ ...old, mode: 'known' }));
        setToast(t('webglFallback'));
    }, [noWebGL, projection, s.mode, globe, t]);
    const patch = useCallback((p) => setS((o) => ({ ...o, ...p })), []);
    const setYear = useCallback((y) => setS((o) => {
        const yy = Math.max(MIN_YEAR, Math.min(MAX_YEAR, y));
        return { ...o, year: yy, ...(o.mode === 'journey' ? { journeyT: yy } : {}), ...(o.linkDates ? { yearB: yy } : {}) };
    }), []);
    // Journey time is fractional; the knowledge year is its integer part.
    const setJT = useCallback((t) => setS((o) => ({ ...o, journeyT: t, year: Math.floor(t), ...(o.linkDates ? { yearB: Math.floor(t) } : {}) })), []);
    const index = useMemo(() => (data ? buildIndex(data.atlas) : null), [data]);
    const claimsById = useMemo(() => new Map((data?.atlas.claims ?? []).map((c) => [c.id, c])), [data]);
    useEffect(() => { if (s.mode === 'journey' && !journeys)
        loadJourneysRaw().then(setJourneys).catch((e) => setError(String(e))); }, [s.mode, journeys]);
    const journey = useMemo(() => (s.mode === 'journey' && journeys ? journeys.find((j) => j.id === s.journeyId) ?? null : null), [s.mode, journeys, s.journeyId]);
    useEffect(() => { if (journey)
        setFit((n) => n + 1); }, [journey?.id]); // eslint-disable-line react-hooks/exhaustive-deps
    // Entering Journey mode (or opening a link to it) picks the traveller of the current perspective, else the first journey.
    useEffect(() => {
        if (s.mode !== 'journey' || !journeys || !data)
            return;
        const cur = journeys.find((j) => j.id === s.journeyId);
        // A malformed link never leaves the journey in a broken state: unknown segment ids are dropped and the time is clamped into the journey.
        const segOk = !s.journeySeg || !!cur?.segments.some((x) => x.id === s.journeySeg);
        const inRange = !!cur && s.journeyT != null && s.journeyT >= cur.startYear && s.journeyT <= cur.endYear;
        if (cur && inRange && segOk && s.perspectiveId === cur.perspectiveId && s.year === Math.floor(s.journeyT))
            return;
        const j = cur ?? journeys.find((x) => x.perspectiveId === s.perspectiveId) ?? journeys[0];
        if (!j)
            return;
        const t = Math.min(j.endYear, Math.max(j.startYear, s.journeyT ?? j.startYear));
        setS((o) => ({ ...o, journeyId: j.id, journeyT: t, perspectiveId: j.perspectiveId, year: Math.floor(t), journeySeg: j.segments.some((x) => x.id === o.journeySeg) ? o.journeySeg : null }));
    }, [s.mode, journeys, data, s.journeyId, s.journeyT, s.perspectiveId, s.journeySeg, s.year]);
    const opts = useMemo(() => ({ includeCommunity: s.includeCommunity, includePossible: s.includePossible }), [s.includeCommunity, s.includePossible]);
    const yearB = s.linkDates ? s.year : s.yearB;
    // ---- who is looking: the perspective is DERIVED, never stored and patched by an effect ----------------------------------------------------------------
    // With a figure on the map (and no hand-made choice of a documented perspective) the perspective is the local person at that place, year and role.
    // Where no one lived (open sea, ice, not yet settled, beyond the model's range) there is NO perspective: the map says so and shows nothing of the previous one.
    const localCtx = useMemo(() => (index && data ? { index, S: data.settlement, geometry: data.geometry, access: s.access } : null), [index, data, s.access]);
    const lock = s.figure ? s.figureLock : null;
    const lockDoc = lock && !isLocalId(lock) ? lock : null;
    const figureRes = useMemo(() => (localCtx && data && s.figure ? figureAt(localCtx, data.land, s.figure, s.year, s.role, s.evidence, lang, lock && isLocalId(lock) ? zoneIdOf(lock) : null, !playing) : null), [localCtx, data, s.figure, s.year, s.role, s.evidence, lang, lock, playing]);
    const lockLocalOk = !!lock && isLocalId(lock) && !!figureRes?.candidates.some((z) => z.id === zoneIdOf(lock));
    // A hand-made choice only holds while it is the perspective on the map (documented) or still applies here and now (local).
    useEffect(() => { if (s.figureLock && (!s.figure || (lockDoc && lockDoc !== s.perspectiveId) || (isLocalId(s.figureLock) && figureRes && !lockLocalOk)))
        setS((o) => (o.figureLock ? { ...o, figureLock: null } : o)); }, [s.figureLock, s.figure, s.perspectiveId, figureRes, lockDoc, lockLocalOk]);
    // Journey mode shows a traveller's own route; a documented perspective chosen by hand is not the figure's view either.
    const figureDrives = !!s.figure && s.mode !== 'journey' && !lockDoc;
    const NONE_ID = 'local:none';
    const nonePerspective = useMemo(() => ({ id: NONE_ID, type: 'community', name: t('fgNoPerspName'), shortName: t('fgNoPerspShort'), existsFrom: MIN_YEAR, existsTo: MAX_YEAR, existenceNote: '', description: '' }), [t]);
    const pidA = figureDrives ? (figureRes?.observer?.id ?? NONE_ID) : lockDoc ?? s.perspectiveId;
    // One side of the map (A, or B in compare): a documented perspective, a local person of a society, or nobody.
    const resolveSide = useCallback((id, year, given) => {
        if (!index || !data || !localCtx)
            return { res: { perspectiveId: id, year, exists: false, features: new Map() }, obs: null };
        if (given)
            return { res: given.resolution, persp: given.perspective, obs: given };
        if (id === NONE_ID)
            return { res: { perspectiveId: id, year, exists: true, features: new Map() }, persp: nonePerspective, obs: null };
        if (isLocalId(id)) {
            const zone = zoneOf(data.settlement, zoneIdOf(id));
            if (!zone)
                return { res: { perspectiveId: id, year, exists: false, reason: t('unknownPerspective'), features: new Map() }, obs: null };
            const persp = perspectiveFor(zone, data.settlement, lang);
            if (!activeAt(zone, year))
                return { res: { perspectiveId: id, year, exists: false, reason: msg('notModelledFor', { name: persp.name, from: formatYear(zone.from), to: formatYear(zone.to) }), features: new Map() }, persp, obs: null };
            const obs = buildObserver(localCtx, zone, year, s.role, s.evidence, lang);
            return { res: obs.resolution, persp: obs.perspective, obs };
        }
        return { res: resolveKnowledge(index, id, year, opts), persp: data.atlas.perspectives.find((p) => p.id === id), obs: null };
    }, [index, data, localCtx, nonePerspective, opts, lang, s.role, s.evidence]);
    const sideA = useMemo(() => resolveSide(pidA, s.year, figureDrives ? figureRes?.observer ?? null : null), [resolveSide, pidA, s.year, figureDrives, figureRes]);
    const sideB = useMemo(() => (s.mode === 'compare' ? resolveSide(s.compareB, yearB, null) : null), [resolveSide, s.mode, s.compareB, yearB]);
    const resA = index ? sideA.res : null, resB = sideB?.res ?? null;
    // Only the modes that draw the chosen perspective's own knowledge are the figure's view; in journey and actual the map is something else.
    const observerView = s.mode === 'known' || s.mode === 'recon' || s.mode === 'transmission' || s.mode === 'compare';
    const noPerspective = figureDrives && !figureRes?.observer;
    // Placing or moving the figure hands control back to the observer: any manual choice is cleared, and a running comparison keeps A as the figure.
    const placeFigure = useCallback((p) => {
        setPlacing(false);
        setPlaying(false);
        setPanel(null);
        setTxSel(null);
        setSheet('none');
        setS(o => ({ ...o, figure: p, figureLock: null, featureId: null, comparisonSide: 'A' }));
    }, []);
    // A place where nobody lived (open sea, ice sheet) keeps the figure where the person put it, so that such places can be explored; the move to the nearest inhabited place is offered, never forced.
    const [undoMove, setUndoMove] = useState(null);
    useEffect(() => { if (!undoMove)
        return; const id = setTimeout(() => setUndoMove(null), 9000); return () => clearTimeout(id); }, [undoMove]);
    const moveToNearest = useCallback((n) => {
        const from = s.figure;
        if (!from)
            return;
        setUndoMove({ from, msg: t('fgMoved').replace('{from}', formatPos(from)).replace('{to}', formatPos(n)).replace('{km}', String(n.km)) });
        setS((o) => ({ ...o, figure: { lon: n.lon, lat: n.lat }, figureLock: null }));
    }, [s.figure, t]);
    // Knowledge areas of the reconstruction layer are map features too: they get a name (in the interface language) and an approximate-region record.
    const names = useMemo(() => new Map([...(data?.atlas.features ?? []).map((f) => [f.id, f.modernName]), ...[...(data?.settlement.areas ?? []), ...horizons].map((a) => [areaFeatureId(a.id), txt(a.name, lang)])]), [data, lang]);
    const featureMap = useMemo(() => {
        const m = new Map((data?.atlas.features ?? []).map((f) => [f.id, f]));
        for (const a of [...(data?.settlement.areas ?? []), ...horizons]) {
            const id = areaFeatureId(a.id);
            m.set(id, { id, kind: 'region', modernName: txt(a.name, lang), geometry: { type: 'inline' }, geometryQuality: 'approximate_region' });
        }
        return m;
    }, [data, lang]);
    const cat = useMemo(() => catalogOf(data?.geometry ?? { features: [] }), [data]);
    const cmp = useMemo(() => (resA && resB ? compareResolutions(resA, resB) : null), [resA, resB]);
    // Styles are memoised: during journey playback the page re-renders every frame, and feature-state must not be rewritten each time.
    const vis = useMemo(() => {
        if (!resA || !data)
            return null;
        const cmpMode = s.mode === 'compare', ov = cmpMode && s.layout === 'overlay' && resB;
        let stylesA = EMPTY, stylesB = EMPTY, labelsA = new Map(), labelsB = new Map();
        if (s.mode === 'known' || s.mode === 'recon' || s.mode === 'transmission' || (s.mode === 'journey' && s.journeyView !== 'location')) {
            stylesA = styleResolution(resA, theme, featureMap, cat);
            labelsA = labelsForStyles(stylesA, labelFor(resA, names));
        }
        if (s.mode === 'recon' || s.mode === 'transmission')
            stylesA = fade(stylesA, s.mode === 'recon' ? 0.55 : 0.4);
        if (cmpMode && resB) {
            if (ov) {
                const c = styleCompare(resA, resB, theme, cat);
                stylesA = c.styles;
                labelsA = labelsForStyles(c.styles, labelFor(resA, names), labelFor(resB, names));
            }
            else {
                stylesA = styleResolution(resA, theme, featureMap, cat);
                labelsA = labelsForStyles(stylesA, labelFor(resA, names));
                stylesB = styleResolution(resB, theme, featureMap, cat);
                labelsB = labelsForStyles(stylesB, labelFor(resB, names));
            }
        }
        return { stylesA, stylesB, labelsA, labelsB };
    }, [resA, resB, data, s.mode, s.layout, s.journeyView, theme, featureMap, names, cat]);
    const perspective = sideA.persp;
    // Years at which the picture changes for this perspective (documented claims, or for a figure: the societies, exchange networks and records at that place).
    const localYears = useMemo(() => figureDrives && localCtx && data && s.figure
        ? figureChangeYears(localCtx, data.land, s.figure, s.role, s.evidence) : undefined, [figureDrives, localCtx, data, s.figure, s.role, s.evidence]);
    const yearsOf = useCallback((id) => {
        if (!index || !localCtx || !data)
            return [];
        if (localYears)
            return localYears;
        if (isLocalId(id)) {
            const z = id === NONE_ID ? undefined : zoneOf(data.settlement, zoneIdOf(id));
            return z ? observerChangeYears(localCtx, z, undefined, s.role, s.evidence) : [];
        }
        return changeYears(index, id);
    }, [index, localCtx, data, localYears, s.role, s.evidence]);
    // First year with documented claims inside the modelled period: before it the map is empty because nothing is recorded, not because nothing was known.
    const firstEvidence = useMemo(() => { if (!index || !perspective || figureDrives)
        return null; const cy = yearsOf(perspective.id).filter((c) => c >= perspective.existsFrom && c <= perspective.existsTo); return cy[0] ?? null; }, [index, perspective, yearsOf, figureDrives]);
    // A figure stays where it is while time runs over the whole range of the model: the society changes, not the place.
    const playFrom = figureDrives && data ? data.settlement.range.from : perspective ? Math.max(MIN_YEAR, perspective.existsFrom, firstEvidence ?? perspective.existsFrom) : MIN_YEAR;
    // Perspectives that do have evidence in the chosen year: offered when the current one shows an empty map.
    const emptyMap = !!resA && (!resA.exists || resA.features.size === 0) && !figureDrives;
    const alternatives = useMemo(() => {
        if (!index || !data || !emptyMap || s.mode === 'actual')
            return [];
        return data.atlas.perspectives.filter((p) => p.type !== 'aggregate' && p.id !== pidA && p.existsFrom <= s.year && s.year <= p.existsTo)
            .map((p) => ({ p, n: resolveKnowledge(index, p.id, s.year, opts).features.size })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 4).map((x) => x.p);
    }, [index, data, emptyMap, s.year, pidA, s.mode, opts]);
    // Whose people lived at the figure's place over the centuries (colour strip under the timeline).
    const segments = useMemo(() => data && s.figure && figureDrives
        ? cultureStrip(data.settlement, data.land, s.figure) : [], [data, s.figure, figureDrives]);
    const strip = useMemo(() => {
        if (!data || !s.figure || !figureDrives)
            return [];
        return segments.map((g) => {
            const z = g.zoneId ? zoneOf(data.settlement, g.zoneId) : undefined;
            const area = z?.generic ? areaOf(data.settlement, z.areaIds[0]) : undefined;
            return { from: g.from, to: g.to, id: g.zoneId, certainty: g.certainty, generic: g.generic, name: z ? (area ? txt(area.name, lang) : txt(z.name, lang)) : t('fgNoPerspShort'), current: s.year >= g.from && s.year <= g.to };
        });
    }, [data, s.figure, figureDrives, segments, s.year, lang, t]);
    const tlRef = useRef(null);
    useEffect(() => { const el = tlRef.current; if (!el)
        return; const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--tl-h', el.offsetHeight + 'px')); ro.observe(el); return () => ro.disconnect(); });
    // Fit the union once on entry or a layout change. Keep the viewport while scrubbing or dragging.
    useEffect(() => {
        if (s.mode === 'compare') {
            setLegendOpen(false);
            setFit(n => n + 1);
            setCam(home);
        }
        else if (s.mode === 'transmission')
            setLegendOpen(true);
    }, [s.mode, s.layout]);
    // ---- selecting perspectives: out-of-range selections jump to a year inside the modelled period, and say so ----
    const goTo = useCallback((id, year, auto = false) => {
        if (!data || !index)
            return;
        const p = data.atlas.perspectives.find((x) => x.id === id);
        if (!p)
            return;
        let y = year ?? s.year;
        const jEntry = s.mode === 'journey' ? data.atlas.journeyIndex?.find((e) => e.perspectiveId === id) : undefined;
        if (jEntry)
            y = Math.floor(jEntry.startYear);
        if (y < p.existsFrom || y > p.existsTo) {
            const cy = changeYears(index, id).filter((c) => c >= p.existsFrom && c <= p.existsTo);
            const target = y < p.existsFrom ? (cy[0] ?? p.existsFrom) : (cy[cy.length - 1] ?? p.existsTo);
            setToast(t('p6JumpedToast').replace('{name}', p.shortName).replace('{from}', displayYear(p.existsFrom)).replace('{to}', displayYear(p.existsTo)).replace('{year}', displayYear(target)));
            y = target;
        }
        setTxSel(null);
        setS((o) => ({ ...o, perspectiveId: id, year: y, ...(o.linkDates ? { yearB: y } : {}), featureId: null, ...(auto ? { figureLock: null } : { figureLock: o.figure ? id : null }),
            ...(o.mode === 'worldview' ? { mode: 'known' } : {}),
            ...(o.mode === 'journey' ? (jEntry ? { journeyId: jEntry.id, journeyT: jEntry.startYear, journeySeg: null } : { mode: 'known', journeyId: null, journeyT: null, journeySeg: null }) : {}) }));
        setSheet('none');
        setPanel(null);
        setCam(home);
        setDetailHidden(false);
        setFit((n) => n + 1);
    }, [data, index, s.year, s.mode, t, lang]);
    // A year typed into the field that lies outside the current perspective switches to one that exists then (the one with most evidence), and says so.
    const typedYear = useCallback((y) => {
        const p = data?.atlas.perspectives.find((x) => x.id === pidA);
        // A figure's perspective follows the year by itself: any year of the model is fine, nothing to switch.
        if (!data || !index || !p || figureDrives || (y >= p.existsFrom && y <= p.existsTo)) {
            setYear(y);
            return;
        }
        const best = data.atlas.perspectives.filter((x) => x.type !== 'aggregate' && x.existsFrom <= y && y <= x.existsTo)
            .map((x) => ({ x, n: resolveKnowledge(index, x.id, y, opts).features.size })).sort((a, b) => b.n - a.n)[0];
        if (!best) {
            setYear(y);
            return;
        }
        setToast(t('yearSwitched').replace('{year}', displayYear(y)).replace('{from}', p.shortName).replace('{to}', best.x.shortName));
        goTo(best.x.id, y, true);
    }, [data, index, pidA, figureDrives, opts, setYear, goTo, t, lang]); // eslint-disable-line react-hooks/exhaustive-deps
    // ---- events ----
    const relevantEvents = useMemo(() => {
        if (!data || !perspective)
            return { rel: new Set(), list: [] };
        const ids = perspective.type === 'aggregate' ? new Set(perspective.members) : new Set([perspective.id, ...(sideA.obs?.documentedFrom ?? [])]);
        const rel = new Set(data.atlas.events.filter((e) => !e.perspectiveIds || e.perspectiveIds.some((x) => ids.has(x))).map((e) => e.id));
        return { rel, list: [...data.atlas.events].sort((a, b) => a.year - b.year) };
    }, [data, perspective, sideA]);
    const stepEvent = useCallback((dir) => {
        if (s.mode === 'journey' && journey) {
            setJT(stepFrom(journey, s.journeyT ?? journey.startYear, dir));
            return;
        }
        // With a figure, "next" is the next change at that place: a society begins or ends, an exchange network or a record appears.
        if (localYears) {
            const ys = localYears, toA = toAstronomical;
            const nx = dir === 1 ? ys.find((y) => toA(y) > toA(s.year)) : [...ys].reverse().find((y) => toA(y) < toA(s.year));
            if (nx != null)
                setYear(nx);
            return;
        }
        const pool = relevantEvents.list.filter((e) => relevantEvents.rel.has(e.id));
        const cand = dir === 1 ? pool.filter((e) => e.year > s.year) : pool.filter((e) => e.year < s.year).reverse();
        if (cand[0])
            setYear(cand[0].year);
    }, [relevantEvents, s.year, setYear, s.mode, journey, s.journeyT, setJT, localYears]);
    // ---- playback ----
    const yearRef = useRef(s.year);
    yearRef.current = s.year;
    // Playback runs over the range of the perspective it was started on. A placed figure may switch the perspective mid-play;
    // that must neither restart nor pull the year back, so the range is read once per start. Playback begins at the first
    // year that has documented evidence (earlier years are an empty map).
    const rangeRef = useRef({ lo: MIN_YEAR, hi: MAX_YEAR });
    rangeRef.current = { lo: playFrom, hi: figureDrives && data ? data.settlement.range.to : perspective ? Math.min(MAX_YEAR, perspective.existsTo) : MAX_YEAR };
    useEffect(() => {
        if (!playing || s.mode === 'journey')
            return;
        const { lo, hi } = rangeRef.current;
        let acc = toAstronomical(yearRef.current < lo || yearRef.current >= hi ? lo : yearRef.current);
        let last = performance.now(), raf = 0, shown = fromAstronomical(Math.floor(acc));
        const tick = (now) => {
            acc += speed * ((now - last) / 1000);
            last = now;
            const y = fromAstronomical(Math.floor(acc));
            if (y >= hi) {
                setYear(hi);
                setPlaying(false);
                return;
            }
            if (y !== shown) {
                shown = y;
                setYear(y);
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [playing, speed, setYear, s.mode]);
    const jtRef = useRef(0);
    jtRef.current = s.journeyT ?? 0;
    useEffect(() => {
        if (!playing || s.mode !== 'journey' || !journey)
            return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) { // no animation: jump from stop to stop
            const id = setInterval(() => { const nt = stepFrom(journey, jtRef.current, 1); setJT(nt); if (nt >= journey.endYear)
                setPlaying(false); }, 1600);
            return () => clearInterval(id);
        }
        if (jtRef.current >= journey.endYear) {
            jtRef.current = journey.startYear;
            setJT(journey.startYear);
        }
        let last = performance.now(), raf = 0;
        const tick = (now) => {
            const nt = Math.min(journey.endYear, jtRef.current + jspeed * ((now - last) / 1000));
            last = now;
            jtRef.current = nt;
            setJT(nt);
            if (nt >= journey.endYear) {
                setPlaying(false);
                return;
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [playing, s.mode, journey, jspeed, setJT]);
    // ---- keyboard shortcuts ----
    useEffect(() => {
        const onKey = (e) => {
            const el = e.target;
            if (el.closest('dialog, [role=dialog], input, select, textarea, [contenteditable], [data-testid=equal-earth]') || e.metaKey || e.ctrlKey || e.altKey)
                return;
            if (s.mode === 'worldview')
                return;
            if (e.key === ',')
                stepEvent(-1);
            else if (e.key === '.')
                stepEvent(1);
            else if (e.key.toLowerCase() === 'p')
                setPlaying((v) => !v);
            else if (e.key === 'Escape') {
                setPlacing(false);
                setQuiet(false);
                setPanel(null);
                setDetailHidden(true);
                setSheet('none');
                setTxSel(null);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [stepEvent, s.mode]);
    if (error)
        return _jsxs("div", { className: "splash", role: "alert", children: [_jsx("p", { children: t('loadError') }), _jsx("button", { onClick: () => location.reload(), children: t('retry') })] });
    if (data && index && resA && !perspective)
        return _jsxs("div", { className: "splash", role: "alert", children: [_jsx("p", { children: t('unknownPerspective') }), _jsx("button", { onClick: () => { location.hash = ''; location.reload(); }, children: t('resetView') })] });
    if (!data || !index || !resA || !perspective)
        return _jsx("div", { className: "splash", role: "status", children: t('loading') });
    const atlas = data.atlas;
    const worldview = s.mode === 'worldview';
    const compare = s.mode === 'compare';
    const figNotice = !s.figure || !figureRes ? null : !observerView ? t('fgNoticeMode') : lockDoc ? t('fgNoticeLocked').replace('{name}', perspective.shortName).replace('{year}', displayYear(s.year)) : null;
    const overlay = compare && s.layout === 'overlay' && resB;
    const { stylesA, stylesB, labelsA, labelsB } = vis;
    const memberIds = perspective.type === 'aggregate' ? perspective.members : [perspective.id];
    const hist = s.mode === 'recon' ? atlas.historicalGeometry.filter((h) => memberIds.includes(h.perspectiveId) && s.year >= h.validFrom && s.year <= h.validTo) : [];
    const tx = s.mode === 'transmission' ? atlas.transmissions.filter((x) => x.perspectiveIds.some((id) => memberIds.includes(id))).map((x) => ({ t: x, year: s.year })) : [];
    const onSelect = (id, side = 'A') => {
        const bOnly = overlay && id && !resA.features.has(id) && resB?.features.has(id);
        setPanel(null);
        setQuiet(false);
        setDetailHidden(false);
        setTxSel(null);
        patch({ featureId: id, comparisonSide: bOnly ? 'B' : side });
        if (id) {
            setSheet('info');
            setSnap(narrow() ? 'peek' : 'half');
        }
    };
    const onSelectTx = (id) => { setTxSel(id); setSheet('info'); };
    const changeMode = (m) => {
        if (m === 'compare') {
            setPlaying(false);
            setTxSel(null);
            setDetailHidden(false);
            setSheet('none');
            setQuiet(false);
            setS(o => comparisonView({ ...o, mode: m, featureId: null, comparisonSide: 'A' }, data, o.mode === 'compare'));
            return;
        }
        setPlaying(false);
        setPlacing(false);
        setTxSel(null);
        setDetailHidden(false);
        setSheet('none');
        patch({ mode: m, comparisonSide: 'A', featureId: null });
        setFit(n => n + 1);
    };
    const jt = s.journeyT ?? journey?.startYear ?? 0;
    const jStopOf = journey?.stops.find((x) => x.featureId === s.featureId);
    const jmv = journey ? {
        j: journey, t: jt, showRoute: s.journeyView !== 'knowledge', selectedSeg: s.journeySeg, selectedStop: jStopOf?.id ?? null,
        reached: reachedStopIds(journey, jt), known: knownStopIds(journey, claimsById, jt),
        stopLabel: (presence, disputed) => `${t(`pres_${presence}`)}${disputed ? ` · ${t('jDisputed')}` : ''}`, travellerLabel: `${perspective.shortName}, ${Math.round(jt)}`,
    } : null;
    const onJourneySeg = (id) => { setSnap('half'); setDetailHidden(false); setTxSel(null); patch({ journeySeg: id, featureId: null }); setSheet('info'); };
    const onJourneyStop = (id) => { const st = journey?.stops.find((x) => x.id === id); if (st) {
        setSnap('half');
        setDetailHidden(false);
        setTxSel(null);
        patch({ featureId: st.featureId, journeySeg: null });
        setSheet('info');
    } };
    const reach = figureDrives && sideA.obs?.positionBased && s.evidence === 'reconstruction' && s.figure && observerView ? { lon: s.figure.lon, lat: s.figure.lat, km: sideA.obs.reachKm } : null;
    const onWebGLUnavailable = () => { setNoWebGL(true); setToast(t('webglFallback')); };
    const mapProps = { onWebGLUnavailable, reach, figure: s.figure, placing, onFigure: placeFigure, figureLabel: t('fgFigure'), fog, globe, data, theme, selectedId: s.featureId, onSelect, onSelectTx, hist: hist.length ? hist.filter(isEarthReferenced) : NO_LAYERS, tx: tx.length ? tx : NO_LAYERS, view, onView: setView, fitToken: fit, journey: jmv, onJourneySeg, onJourneyStop };
    const modeHint = t(MODES.find((m) => m.id === s.mode).hint);
    const jumpYear = (() => { const cy = changeYears(index, perspective.id).filter((c) => c >= perspective.existsFrom && c <= perspective.existsTo); return s.year < perspective.existsFrom ? cy[0] ?? perspective.existsFrom : cy[cy.length - 1] ?? perspective.existsTo; })();
    const share = async () => { try {
        await navigator.clipboard.writeText(location.href);
        setToast(t('copied'));
    }
    catch {
        setToast(location.href);
    } };
    const reasonText = (r, p) => (r.reason ? t('notModelledFor').replace('{name}', p.shortName).replace('{from}', displayYear(p.existsFrom)).replace('{to}', displayYear(p.existsTo)) : '');
    const perspB = sideB?.persp ?? perspective;
    const dismissIntro = () => { setIntro(false); preferences.setItem('wtte-intro', '1'); };
    const open = (next) => { dismissIntro(); setPlaying(false); setPanel(next); };
    const quickStart = (p) => { dismissIntro(); setPanel(null); setQuiet(false); setDetailHidden(false); setSheet(p.mode === 'compare' ? 'none' : 'info'); setCam(home); setPlaying(false); patch({ comparisonSide: 'A', featureId: null, figure: null, figureLock: null, ...p }); };
    const askRomeChina = () => quickStart({ perspectiveId: 'han-china', year: 100, mode: 'compare', compareB: 'rome', yearB: 100, linkDates: true, layout: 'overlay' });
    const askPolo = () => quickStart({ perspectiveId: 'marco-polo', year: 1280, mode: 'journey', journeyId: 'marco-polo-1271-1295', journeyT: 1280 });
    const goMode = (mode) => { setPanel(null); setQuiet(false); setPlacing(false); dismissIntro(); setDetailHidden(false); changeMode(mode); };
    const chooseProjection = (next) => {
        const pane = document.querySelector('.maps .pane')?.getBoundingClientRect();
        const size = { width: pane?.width ?? 1000, height: pane?.height ?? 600 };
        if (next === 'world' && projection !== 'world' && view)
            setCam(overviewCamera(view, size));
        if (next !== 'world' && projection === 'world') {
            setView(detailCamera(cam, size));
            setFit(0);
        }
        setGlobe(next === 'globe');
        setProjection(next);
    };
    const world = noWebGL || (s.mode === 'known' && projection === 'world');
    const readB = compare && s.comparisonSide === 'B' && !!sideB?.persp;
    const record = readB ? sideB : sideA;
    const recordPerspective = readB ? perspB : perspective;
    // Explain explicit exclusions before the more general caveat about time windows.
    const modelGapHint = !record.obs ? undefined
        : record.obs.evidence === 'attested' ? 'estimateFiltered'
            : record.obs.access === 'restricted' ? 'reportsFiltered'
                : readB ? 'cmpRegionHint' : 'traceEnd';
    // The explanation of an estimate looks at the same place in other years and through other eyes.
    const story = { ctx: localCtx, land: data.land, names, playing, pick: !readB && lock && isLocalId(lock) ? zoneIdOf(lock) : null };
    const setBYear = (yearB) => patch({ linkDates: false, yearB });
    const current = record.res.features.get(s.featureId ?? ''), selected = featureMap.get(s.featureId ?? '');
    const primary = current?.primary.claim;
    const showInfo = (s.mode === 'journey' && !detailHidden) || !!txSel || (!detailHidden && (!!selected || sheet === 'info'));
    const panelTitle = { contacts: t('contactTitle'), persp: t('perspectives'), discover: t('p6Discover'), layers: t('p6MapLayers'), settings: t('p6AtlasTools'), time: t('p6TimeEvidence'), roles: t('p6ThroughYourEyes'), help: t('p6ReadingTheAtlas') };
    const startObserver = () => {
        dismissIntro();
        setPanel(null);
        setSheet('none');
        setQuiet(false);
        setDetailHidden(false);
        setCam(home);
        setPlaying(false);
        setProjection('world');
        setGlobe(false);
        patch({ ...DEFAULT_STATE, mode: 'known', perspectiveId: 'rome', year: 100, yearB: 100, figure: { lon: 12.5, lat: 41.9 } });
    };
    const askThule = () => { dismissIntro(); setPanel(null); setQuiet(false); setDetailHidden(false); setSheet('info'); setCam(home); setPlaying(false); patch({ figure: null, figureLock: null, perspectiveId: 'greek', year: -300, mode: 'known', featureId: 'thule', ...(s.linkDates ? { yearB: -300 } : {}) }); };
    const closeInfo = () => { setDetailHidden(true); setSheet('none'); setTxSel(null); };
    const info = () => { setDetailHidden(false); setEvidenceLevel(2); setSheet('info'); setSnap('half'); };
    const cycleSnap = (dir) => {
        const order = ['peek', 'half', 'full'], i = order.indexOf(snap);
        if (dir === 0)
            setSnap(order[(i + 1) % 3 === 0 ? 1 : (i + 1) % 3]); // tap: peek -> half -> full -> half
        else if (dir === -1 && i === 0)
            closeInfo();
        else
            setSnap(order[Math.max(0, Math.min(2, i + dir))]);
    };
    const cite = async () => {
        const date = new Intl.DateTimeFormat(lang === 'cs' ? 'cs-CZ' : 'en-GB', { dateStyle: 'long' }).format(new Date());
        const what = compare ? t('citeWhatCompare').replace('{a}', perspective.name).replace('{ya}', displayYear(s.year)).replace('{b}', perspB.name).replace('{yb}', displayYear(yearB))
            : selected && primary ? t('citeWhatPlace').replace('{place}', primary.historicalName || selected.modernName).replace('{name}', perspective.name).replace('{year}', displayYear(s.year))
                : t('citeWhatMap').replace('{name}', perspective.name).replace('{year}', displayYear(s.year));
        const text = t('citeText').replace('{what}', what).replace('{url}', location.href).replace('{date}', date);
        try {
            await navigator.clipboard.writeText(text);
            setToast(t('citeCopied'));
        }
        catch {
            setToast(text);
        }
    };
    return (_jsxs("div", { className: `app phase6 no-sidebar${showInfo ? ' with-detail' : ''}${quiet ? ' quiet' : ''}${compare ? ' is-compare' : ''}${s.mode === 'journey' ? ' is-journey' : ''}`, "data-theme": theme, children: [_jsx("a", { className: "skip", href: "#main-map", onClick: e => { e.preventDefault(); document.getElementById('main-map')?.focus(); }, children: t('p6SkipToMap') }), _jsxs("header", { className: "mast", children: [_jsxs("h1", { className: "wordmark", children: [_jsx("span", { "aria-hidden": "true", children: "\u2727" }), " World Through Their Eyes"] }), _jsxs("nav", { "aria-label": t('p6MainNavigation'), children: [_jsx("button", { onClick: () => { setPanel(null); dismissIntro(); changeMode('known'); }, children: "Atlas" }), _jsx("button", { "data-testid": "open-discover", onClick: () => open('discover'), children: panelTitle.discover })] }), _jsxs("div", { className: "utility", children: [_jsx("div", { className: "lang-switch", role: "group", "aria-label": t('langSwitch'), children: LANGS.map((l) => _jsx("button", { "aria-pressed": lang === l.id, lang: l.id, onClick: () => setLang(l.id), title: l.label, children: l.id.toUpperCase() }, l.id)) }), _jsx("button", { className: "icon-btn", "data-testid": "open-intro", "aria-label": t('introOpenHelp'), title: t('introOpenHelp'), onClick: () => { setPlaying(false); setPanel(null); preferences.removeItem('wtte-intro'); setIntro(true); }, children: "?" }), _jsx("button", { className: "icon-btn", onClick: () => setTheme(theme === 'dark' ? 'light' : 'dark'), "aria-label": `${t('theme')}: ${theme === 'dark' ? t('light') : t('dark')}`, title: t('theme'), children: theme === 'dark' ? '☼' : '☾' }), _jsx("button", { className: "icon-btn", "aria-label": panelTitle.settings, "data-testid": "open-settings", onClick: () => open('settings'), children: "\u2630" })] })] }), bannerOpen && _jsxs("div", { className: "banner", role: "note", children: [_jsx("span", { className: "banner-long", children: t('draftBanner') }), _jsx("span", { className: "banner-short", title: t('draftBanner'), children: t('bannerShort') }), _jsx("button", { className: "banner-x", "aria-label": t('bannerClose'), onClick: () => { preferences.setItem('wtte-banner', 'closed'); setBannerOpen(false); }, children: "\u00D7" })] }), _jsx("main", { className: "main", children: worldview ? _jsxs("section", { className: "worldview-stage", id: "main-map", tabIndex: -1, children: [_jsxs("div", { className: "worldview-tools", children: [_jsxs("button", { type: "button", onClick: () => goMode('known'), "data-testid": "wv-return", children: ["\u2190 ", t('modeKnown')] }), _jsxs("button", { type: "button", onClick: () => open('layers'), "data-testid": "open-layers", children: [t('p6MapLayers'), " \u25BE"] }), _jsx("button", { type: "button", onClick: () => void share(), children: t('share') })] }), _jsx("div", { className: "worldview-body", children: _jsx(Suspense, { fallback: _jsx("p", { role: "status", children: t('loading') }), children: _jsx(Worldview, { data: data, lang: lang, witness: s.witness, modern: s.modernView, onChange: (witness, modernView) => patch({ witness, modernView }) }) }) }), toast && _jsx("div", { className: "toast", role: "status", children: toast })] }) : _jsxs(_Fragment, { children: [_jsxs("section", { className: `stage${placing ? ' placing' : ''}`, "data-reliability": sideA.obs?.reliability ?? '', id: "main-map", tabIndex: -1, children: [compare ? _jsx(CompareHeader, { t: t, s: s, patch: patch, data: data, lang: lang, a: perspective, b: perspB, pause: () => setPlaying(false), openA: () => open('persp'), time: () => open('time'), layers: () => open('layers'), index: info, placing: placing, place: () => { setPlaying(false); setPlacing(v => !v); }, exit: () => goMode('known') })
                                    : _jsxs("div", { className: "chart-head", children: [_jsxs("div", { className: "figure-bar", "data-has": !!s.figure, role: "group", "aria-label": t('fgFigure'), children: [_jsxs("label", { children: [_jsx("small", { children: t('fgRole') }), _jsx("select", { "data-testid": "role-select", value: s.role, title: t('fgRoleHint'), onChange: (e) => patch({ role: e.target.value }), children: ROLES.map((r) => _jsx("option", { value: r, children: t(`fgRole_${r}`) }, r)) })] }), _jsxs("button", { "data-testid": "figure-place", "aria-pressed": placing, onClick: () => { dismissIntro(); setPlaying(false); if (s.mode === 'actual' || s.mode === 'journey')
                                                            changeMode('known'); setPlacing(!placing); }, children: [placing ? '✕' : _jsxs("svg", { width: "16", height: "19", viewBox: "0 0 16 19", "aria-hidden": "true", style: { verticalAlign: 'middle' }, fill: "none", stroke: "currentColor", strokeWidth: "1.5", children: [_jsx("circle", { cx: "8", cy: "4.3", r: "3.1" }), _jsx("path", { d: "M2 17v-2a6 6 0 0 1 12 0v2Z" })] }), " ", s.figure ? t('fgMove') : t('fgPlace')] })] }), _jsxs("div", { className: "perspective-title", children: [_jsx("small", { children: t('p6HistoricalPerspective') }), _jsxs("button", { "data-testid": "choose-perspective", onClick: () => open('persp'), children: [perspective.shortName, " ", _jsx("span", { children: "\u2304" })] })] }), _jsx("button", { className: "yearlink", "data-testid": "expand-time", onClick: () => s.mode === 'journey' ? info() : open('time'), children: displayYear(s.year) }), _jsxs("div", { className: "head-tools", children: [_jsxs("button", { className: "icon-btn tool-btn", "data-testid": "open-layers", onClick: () => open('layers'), "aria-label": t(MODES.find(m => m.id === s.mode).key), title: t(MODES.find(m => m.id === s.mode).key), children: [_jsx("svg", { "aria-hidden": "true", width: "17", height: "17", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "1.5", children: _jsx("path", { d: "M2 5l5-2 6 2 5-2v12l-5 2-6-2-5 2zM7 3v12M13 5v12" }) }), _jsx("span", { className: "tool-label", children: t(MODES.find(m => m.id === s.mode).key) })] }), _jsxs("button", { className: "icon-btn tool-btn", "aria-pressed": compare, onClick: () => goMode(compare ? 'known' : 'compare'), "aria-label": compare ? t('p6EndComparison') : t('compare'), title: compare ? t('p6EndComparison') : t('compare'), children: ["\u21C4", _jsx("span", { className: "tool-label", children: compare ? t('p6EndComparison') : t('compare') })] }), _jsxs("button", { className: "icon-btn tool-btn", "data-testid": "open-index", onClick: info, "aria-label": s.featureId ? t('p6Record') : t('overview'), title: s.featureId ? t('p6Record') : t('overview'), children: ["\u2263", _jsx("span", { className: "tool-label", children: s.featureId ? t('p6Record') : t('overview') })] })] })] }), compare && _jsx(CompareScope, { t: t, pointA: !!sideA.obs?.positionBased, regionalB: isLocalId(s.compareB), noPerspective: noPerspective }), figNotice && _jsx("div", { className: "fig-notice", role: "status", "data-testid": "figure-notice", "data-kind": !observerView ? 'mode' : 'locked', children: figNotice }), s.figure && figureRes && !quiet && _jsx(FigurePanel, { t: t, atlas: atlas, settlement: data.settlement, pos: s.figure, yearLabel: displayYear(s.year), role: s.role, evidence: s.evidence, result: figureRes, lang: lang, mode: s.mode, manual: lock, onFollow: (id) => goTo(id), onPick: (zoneId) => patch({ figureLock: localIdOf(zoneId) }), onAuto: () => patch({ figureLock: null }), onEvidence: (e) => patch({ evidence: e }), onRemove: () => patch({ figure: null, figureLock: null }), onAccess: (access) => patch({ access }), onNearest: moveToNearest, onScenario: (id) => patch({ scenario: 't~' + id + '~' + s.year + '~' + (id === 'roman-reader-pliny' ? 'literate' : 'unspecified') + '~*~', scenarioB: null }) }), _jsxs("div", { className: `maps${compare && !overlay ? ' two' : ''}`, children: [_jsxs("div", { className: "pane", children: [compare && !overlay && _jsxs("div", { className: "pane-title", children: ["A \u00B7 ", perspective.shortName, " \u00B7 ", displayYear(s.year)] }), world ? _jsx(World, { reach: reach, data: data, styles: stylesA, labels: labelsA, selected: s.featureId, onSelect: onSelect, cam: cam, onCam: setCam, lang: lang, title: perspective.name, frameKey: compare ? 'compare' : s.figure ? 'figure' : perspective.id, figure: s.figure, placing: placing, onFigure: placeFigure, figureLabel: t('fgFigure') }) : _jsx(MapView, { ...mapProps, fitIds: compare ? [...stylesA.keys(), ...stylesB.keys()] : undefined, actual: s.mode === 'actual', styles: stylesA, labels: labelsA, ariaLabel: t('p6MapAria').replace('{name}', perspective.name).replace('{year}', formatYear(s.year)), testId: "map-a" }, lang), compare && _jsx(CompareGap, { t: t, side: "A", res: resA, perspective: perspective, jump: resA.exists || figureDrives ? null : jumpYear, onYear: setYear }), overlay && _jsx(CompareGap, { t: t, side: "B", res: resB, perspective: perspB, onYear: setBYear }), !compare && !resA.exists && s.mode !== 'actual' && (_jsxs("div", { className: "empty-state", role: "status", children: [_jsx("h2", { children: t('notExistTitle') }), _jsx("p", { children: reasonText(resA, perspective) }), _jsxs("button", { onClick: () => goTo(perspective.id, jumpYear), children: [t('jumpTo'), " ", formatYear(jumpYear)] }), alternatives.length > 0 && _jsxs(_Fragment, { children: [_jsx("p", { className: "note", children: t('tryPerspective') }), _jsx("div", { className: "alt-persp", children: alternatives.map((p) => _jsx("button", { className: "alt", onClick: () => goTo(p.id, s.year), children: p.shortName }, p.id)) })] })] })), !compare && resA.exists && resA.features.size === 0 && !noPerspective && figureDrives && s.mode !== 'actual' && s.mode !== 'journey' && (_jsxs("div", { className: "empty-state soft", role: "status", "data-testid": "no-evidence", children: [_jsx("h2", { children: t('yearEmptyTitle') }), _jsx("p", { children: s.evidence === 'attested' ? t('fgAttestedEmpty') : t('fgReconEmpty') })] })), !compare && resA.exists && resA.features.size === 0 && !figureDrives && s.mode !== 'actual' && s.mode !== 'journey' && (_jsxs("div", { className: "empty-state soft", role: "status", "data-testid": "no-evidence", children: [_jsx("h2", { children: t('yearEmptyTitle') }), _jsx("p", { children: (firstEvidence != null ? t('noEvidenceText') : t('noEvidenceAtAll')).replace('{name}', perspective.shortName).replace('{year}', displayYear(s.year)).replace('{first}', firstEvidence != null ? displayYear(firstEvidence) : '') }), firstEvidence != null && _jsxs("button", { onClick: () => setYear(firstEvidence), children: [t('jumpTo'), " ", displayYear(firstEvidence)] }), alternatives.length > 0 && _jsxs(_Fragment, { children: [_jsx("p", { className: "note", children: t('tryPerspective') }), _jsx("div", { className: "alt-persp", children: alternatives.map((p) => _jsx("button", { className: "alt", onClick: () => goTo(p.id, s.year), children: p.shortName }, p.id)) })] })] }))] }), compare && !overlay && resB && (_jsxs("div", { className: "pane", children: [_jsxs("div", { className: "pane-title", children: ["B \u00B7 ", perspB.shortName, " \u00B7 ", displayYear(yearB)] }), world ? _jsx(World, { data: data, styles: stylesB, labels: labelsB, selected: s.featureId, onSelect: id => onSelect(id, 'B'), cam: cam, onCam: setCam, lang: lang, title: perspB.name, frameKey: "compare" })
                                                    : _jsx(MapView, { ...mapProps, reach: null, figure: null, placing: false, onFigure: undefined, fitToken: 0, onSelect: id => onSelect(id, 'B'), actual: false, styles: stylesB, labels: labelsB, hist: NO_LAYERS, tx: NO_LAYERS, ariaLabel: t('p6MapAria').replace('{name}', perspB.name).replace('{year}', formatYear(yearB)), testId: "map-b" }, lang), _jsx(CompareGap, { t: t, side: "B", res: resB, perspective: perspB, onYear: setBYear })] }))] }), compare && cmp && _jsx(CompareDock, { t: t, s: s, patch: patch, entries: cmp, names: names, onSelect: onSelect, single: !resA.features.size || !resB?.features.size, fog: fog, globe: globe, quiet: quiet, svg: world, onQuiet: () => setQuiet(v => !v), onFog: () => setFog(v => !v), onGlobe: () => setGlobe(v => !v), fit: () => world ? setCam(home) : setFit(n => n + 1), cite: cite, share: share, pause: () => setPlaying(false), children: _jsx(CompareKey, { t: t, theme: theme, overlay: !!overlay, nameA: perspective.shortName, nameB: perspB.shortName, yearA: displayYear(s.year), yearB: displayYear(yearB), entries: cmp, resA: resA, resB: resB, stylesA: stylesA, stylesB: stylesB }) }), !compare && _jsxs("div", { className: "map-tools", children: [!world && _jsx("button", { onClick: () => setFit((n) => n + 1), children: s.mode === 'journey' ? t('fitRoute') : t('fitKnown') }), s.mode === 'known' && _jsx("button", { "data-testid": "projection-world", "aria-pressed": world, onClick: () => chooseProjection('world'), children: t('p6OverviewMap') }), s.mode === 'known' && _jsx("button", { "data-testid": "projection-detail", "aria-pressed": projection === 'detail', onClick: () => chooseProjection('detail'), children: t('p6Detail') }), !world && _jsx("button", { "aria-pressed": fog, onClick: () => setFog((v) => !v), title: t('fogHint'), "data-testid": "toggle-fog", children: s.mode === 'journey' ? t('routeFog') : t('fog') }), _jsx("button", { "aria-pressed": globe, onClick: () => s.mode === 'known' ? chooseProjection(globe ? 'detail' : 'globe') : setGlobe(v => !v), title: t('globeHint'), "data-testid": "toggle-globe", children: t('globe') }), _jsx("button", { "data-testid": "focus-map", "aria-pressed": quiet, "aria-label": t('p6FocusMap'), onClick: () => setQuiet(v => !v), children: quiet ? '↙' : '⛶' })] }), !compare && _jsx(Legend, { t: t, theme: theme, mode: s.mode, open: legendOpen, onToggle: () => setLegendOpen((v) => !v), layout: s.layout, estimates: { broad: !!sideA.obs?.horizon?.areas.length,
                                        probable: [...resA.features.values()].some(f => !isHorizon(f.featureId) && f.tier === 'probable'),
                                        hypothetical: [...resA.features.values()].some(f => !isHorizon(f.featureId) && f.tier === 'hypothetical') } }), s.mode === 'recon' && (_jsxs("div", { className: "recon-panel", role: "region", "aria-label": t('modeReconstruction'), children: [hist.length === 0 ? _jsx("p", { children: t('reconNone') }) : hist.map((h) => (_jsxs("div", { className: "recon-item", "data-space": h.coordinateSpace, children: [_jsx("strong", { children: h.title }), " ", _jsx("span", { className: "badge", children: t(`hg_${h.kind}`) }), h.diagram && _jsx(CosmologyDiagram, { t: t, d: h.diagram, title: h.title }), _jsx("p", { children: h.basis }), _jsx("p", { className: "note warn", children: h.caveat })] }, h.id))), _jsxs("button", { className: "linkish", onClick: () => goMode('worldview'), children: [t('modeWorldview'), " \u2192"] }), _jsxs("button", { className: "linkish", onClick: () => setGallery(true), children: [t('gallery'), " \u2192"] })] })), toast && _jsx("div", { className: "toast", role: "status", children: toast }), undoMove && _jsxs("div", { className: "toast toast-undo", role: "status", "data-testid": "move-toast", children: [undoMove.msg, " ", _jsx("button", { className: "linkish", "data-testid": "move-undo", onClick: () => { setS((o) => ({ ...o, figure: undoMove.from, figureLock: null })); setUndoMove(null); }, children: t('fgUndo') })] }), placing && _jsx("div", { className: "figure-hint", role: "status", "data-testid": "figure-hint", children: t('fgPlacing') }), _jsxs("div", { className: "map-key", children: [_jsxs("div", { className: "keyline", children: [s.mode === 'known' && CLASS_KEYS.filter(key => [...resA.features.values()].some(f => f.cls === key && f.status !== 'reconstructed')).map(key => _jsxs("span", { children: [_jsx("i", { style: { background: PALETTE[theme][key] } }), t(('cls_' + key))] }, key)), s.mode === 'known' && !!sideA.obs?.horizon?.areas.length && _jsxs("span", { "data-testid": "keyline-horizon", children: [_jsx("i", { style: { background: PALETTE[theme].horizon } }), t('horizonLabel')] }), s.mode === 'known' && [...resA.features.values()].some(f => f.status === 'reconstructed' && !isHorizon(f.featureId)) && _jsxs("span", { "data-testid": "keyline-estimate", children: [_jsx("i", { style: { background: PALETTE[theme].recon, opacity: .6, outline: '1px dashed ' + PALETTE[theme].recon } }), t('legendRecon').replace(/:.*/, '')] })] }), _jsxs("div", { className: "mapnote", children: [_jsx("span", { children: s.mode === 'known' ? t('p6GreyLandNoRelevantEvidence') : modeHint }), _jsxs("button", { onClick: info, children: [s.mode === 'journey' ? t('itinerary') : _jsxs(_Fragment, { children: [t('p6Index'), " (", resA.features.size, ")"] }), " \u2192"] })] })] })] }), showInfo && _jsxs("aside", { className: `infopanel dossier snap-${snap}${s.mode === 'journey' || sheet === 'info' || (selected && !detailHidden) ? ' open' : ''}`, "aria-label": t('p6HistoricalEvidence'), children: [_jsx("button", { className: "sheet-handle", "aria-label": t('sheetHandle'), title: t('sheetHandle'), onPointerDown: (e) => { sheetDrag.current = { y: e.clientY, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId); }, onPointerUp: (e) => { const d = sheetDrag.current; sheetDrag.current = null; if (!d)
                                        return; const dy = e.clientY - d.y; if (Math.abs(dy) < 12)
                                        cycleSnap(0);
                                    else
                                        cycleSnap(dy < 0 ? 1 : -1); }, onKeyDown: (e) => { if (e.key === 'ArrowUp') {
                                        e.preventDefault();
                                        cycleSnap(1);
                                    }
                                    else if (e.key === 'ArrowDown') {
                                        e.preventDefault();
                                        cycleSnap(-1);
                                    } }, children: _jsx("i", { "aria-hidden": "true" }) }), _jsxs("div", { className: "dossier-top", children: [_jsx("span", { children: s.mode === 'journey' ? t('modeJourney') : selected ? (primary?.historicalName || selected.modernName) : t('p6AtlasRecord') }), _jsxs("span", { className: "dossier-actions", children: [_jsx("button", { className: "linkish", onClick: () => void share(), children: t('share') }), _jsx("button", { className: "linkish", "data-testid": "cite", onClick: () => void cite(), children: t('citeBtn') }), _jsx("button", { className: "sheet-close", onClick: closeInfo, "aria-label": t('close'), children: "\u00D7" })] })] }), compare && _jsx("div", { className: "cmp-record", role: "group", "aria-label": t('compare'), children: [['A', perspective, s.year], ['B', perspB, yearB]].map(([v, p, y]) => _jsxs("button", { "data-testid": 'compare-record-' + v, "aria-pressed": (readB ? 'B' : 'A') === v, onClick: () => patch({ comparisonSide: v }), children: [v, " \u00B7 ", p.shortName, " \u00B7 ", formatYear(y)] }, v)) }), (s.mode === 'known' || compare) && selected && current && _jsx(EvidencePreview, { t: t, lang: lang, feature: selected, current: current, atlas: atlas, observer: record.obs, ...story, title: recordPerspective.shortName, year: record.res.year, level: evidenceLevel, onLevel: setEvidenceLevel }), s.mode === 'journey' && !journey && _jsx("p", { className: "note", role: "status", children: t('jLoading') }), s.mode === 'journey' && journey && (_jsx(JourneyPanel, { t: t, atlas: atlas, journey: journey, claims: claimsById, time: jt, view: s.journeyView, onView: (v) => patch({ journeyView: v }), playing: playing, onPlay: setPlaying, speed: jspeed, onSpeed: setJspeed, onTime: setJT, onPrev: () => stepEvent(-1), onNext: () => stepEvent(1), selectedSeg: s.journeySeg, onSeg: (id) => patch({ journeySeg: id }), selectedStop: jStopOf?.id ?? null, onStop: (id) => patch({ featureId: id ? journey.stops.find((x) => x.id === id)?.featureId ?? null : null }) })), (s.mode !== 'journey' || (s.featureId && !jStopOf)) && (s.mode !== 'known' || !selected || !primary || evidenceLevel === 2) && _jsx(InfoPanel, { modelGapHint: modelGapHint, gap: record.obs && s.featureId && _jsx(KnowledgeGap, { t: t, lang: lang, atlas: atlas, observer: record.obs, featureId: s.featureId, ...story }), background: record.obs?.backgroundRefs, t: t, theme: theme, atlas: atlas, index: index, res: record.res, year: record.res.year, perspectiveId: record.res.perspectiveId, persp: recordPerspective, members: record.obs?.documentedFrom, features: featureMap, featureId: s.featureId, txId: txSel, onFeature: (id) => { setTxSel(null); patch({ featureId: id }); }, onTx: setTxSel, onYear: readB ? setBYear : setYear, onPerspective: (id, y) => readB ? patch({ compareB: id, yearB: y, linkDates: false }) : goTo(id, y), onGallery: () => setGallery(true) })] })] }) }), !worldview && s.mode !== 'journey' && _jsxs("footer", { className: "tl-wrap clock", ref: tlRef, children: [_jsxs("button", { className: "clock-label", onClick: () => open('time'), children: [t('p6Timeline'), " \u2303"] }), _jsx(Timeline, { t: t, localYears: localYears, year: s.year, onYear: setYear, perspective: perspective, events: relevantEvents.list, relevant: relevantEvents.rel, playing: playing, onPlay: setPlaying, speed: speed, onSpeed: setSpeed, onPrev: () => stepEvent(-1), onNext: () => stepEvent(1), hideSpeed: true, onTyped: typedYear, modern: modernScale && figureDrives && s.year >= 1800, strip: strip })] }), intro && !panel && !s.story && !s.persona && !s.scenario && !s.chain && !s.worldMapId && !storyMenu && (_jsxs(_Fragment, { children: [_jsx("div", { className: "welcome-scrim", onClick: dismissIntro, "aria-hidden": "true" }), _jsxs("aside", { className: "question welcome", role: "region", "aria-label": t('introTitle'), "data-testid": "intro", children: [_jsx("button", { className: "q-close", "aria-label": t('close'), "data-testid": "intro-skip", onClick: dismissIntro, children: "\u00D7" }), _jsx("h2", { children: t('introHeading') }), _jsx("p", { children: t('introLead') }), _jsxs("ol", { children: [_jsx("li", { children: t('introStep1') }), _jsx("li", { children: t('introStep2') }), _jsx("li", { children: t('introStep3') })] }), _jsxs("div", { className: "welcome-actions", children: [_jsxs("button", { className: "primary", "data-testid": "start-observer", onClick: startObserver, children: [t('introTry'), " \u2192"] }), _jsx("button", { className: "textlink", onClick: dismissIntro, children: t('introExplore') })] })] })] })), panel && _jsxs(Folio, { title: panelTitle[panel], closeLabel: t('close'), onClose: () => setPanel(null), children: [panel === 'persp' && _jsx(PerspectivePanel, { t: t, atlas: atlas, year: s.year, selected: lockDoc ?? s.perspectiveId, onSelect: id => goTo(id), includeCommunity: s.includeCommunity, includePossible: s.includePossible, onCommunity: v => patch({ includeCommunity: v }), onPossible: v => patch({ includePossible: v }) }), panel === 'layers' && _jsx("div", { className: "modes", role: "group", "aria-label": panelTitle.layers, children: MODES.map(m => _jsxs("button", { "data-mode": m.id, className: s.mode === m.id ? 'on' : '', "aria-pressed": s.mode === m.id, onClick: () => goMode(m.id), children: [t(m.key), _jsx("small", { children: t(m.hint) })] }, m.id)) }), panel === 'discover' && _jsxs(_Fragment, { children: [_jsxs("div", { className: "editorial", children: [_jsx("small", { children: t('p6HistoricalQuestion') }), _jsx("h3", { children: t('p6HowFarNorthDidThe') }), _jsxs("button", { onClick: askThule, children: [t('p6ExploreThule'), " \u2192"] })] }), _jsxs("section", { className: "first-visit", "data-testid": "first-visit", "aria-labelledby": "fv-title", children: [_jsx("h3", { id: "fv-title", children: t('fvTitle') }), _jsx("p", { children: t('fvLead') }), _jsxs("div", { className: "fv-actions", children: [_jsxs("button", { "data-testid": "fv-compare", onClick: askRomeChina, children: [t('fvCompare'), " \u2192"] }), _jsxs("button", { "data-testid": "fv-journey", onClick: askPolo, children: [t('fvJourney'), " \u2192"] })] }), _jsx("p", { className: "note", children: t('fvEvidence') }), _jsx("p", { className: "note", children: t('fvStatus') })] }), _jsxs("div", { className: "contents", children: [_jsxs("button", { onClick: () => open('persp'), children: [t('perspectives'), " \u2197"] }), _jsxs("button", { "data-testid": "open-stories", onClick: () => { setPanel(null); setStoryMenu(true); }, children: [t('stButton'), " \u2197"] }), _jsxs("button", { onClick: () => goMode('journey'), children: [t('modeJourney'), " \u2197"] }), _jsxs("button", { "data-testid": "open-contacts", onClick: () => open('contacts'), children: [t('contactTitle'), " \u2197"] }), _jsxs("button", { "data-testid": "open-worldview", onClick: () => goMode('worldview'), children: [t('modeWorldview'), " \u2197"] }), _jsxs("button", { "data-testid": "open-gallery", onClick: () => { setPanel(null); setGallery(true); }, children: [t('gallery'), " \u2197"] }), _jsxs("button", { "data-testid": "open-wm", onClick: () => { setPanel(null); patch({ worldMapId: atlas.worldMapIndex?.[0]?.id ?? null, worldMapAnn: null }); }, children: [t('wmButton'), " \u2197"] }), _jsxs("button", { "data-testid": "open-scenarios", onClick: () => open('roles'), children: [panelTitle.roles, " \u2197"] }), _jsxs("button", { "data-testid": "open-chains", onClick: () => { setPanel(null); patch({ chain: atlas.chainIndex?.[0]?.id ?? 'tupaia-to-endeavour', chainStage: 0 }); }, children: [t('kcButton'), " \u2197"] }), _jsxs("button", { onClick: () => goMode('transmission'), children: [t('modeTransmission'), " \u2197"] })] })] }), panel === 'contacts' && _jsx(ContactReader, { lang: lang, t: t, settlement: data.settlement, visit: (figure, year, role, target) => {
                            goMode('known');
                            setProjection('world');
                            setGlobe(false);
                            setCam(home);
                            setModernScale(false);
                            patch({ ...DEFAULT_STATE, figure, role, year, yearB: year, featureId: areaFeatureId(target) });
                            setSheet('info');
                            setSnap('half');
                        } }), panel === 'roles' && _jsxs(_Fragment, { children: [_jsx("p", { children: t('p6ChooseARoleToExplore') }), _jsxs("div", { className: "contents", children: [atlas.scenarioIndex?.map(r => _jsxs("button", { "data-testid": `role-${r.id}`, onClick: () => { const years = { 'roman-reader-pliny': 80, 'red-sea-merchant-mariner': 80, 'florentine-factor-bardi': 1340, 'song-trade-inspector': 1225, 'mexica-pochteca': 1500 }; setPanel(null); patch({ scenario: 't~' + r.id + '~' + (years[r.id] ?? Math.round((r.validFrom + r.validTo) / 2)) + '~' + (r.id === 'roman-reader-pliny' ? 'literate' : 'unspecified') + '~*~', scenarioB: null }); }, children: [r.title, _jsxs("small", { children: [displayYear(r.validFrom), " \u2013 ", displayYear(r.validTo)] })] }, r.id)), _jsx("button", { "data-testid": "open-persona", onClick: () => { setPanel(null); patch({ persona: 'medieval-peasants,1361,0,' }); }, children: t('p6EarlierPersonalEvidenceIndex') })] })] }), panel === 'settings' && _jsxs("div", { className: "contents", children: [!worldview && _jsx(SearchBox, { t: t, atlas: atlas, perspectiveId: s.perspectiveId, onPick: onSelect }), _jsx(Coordinates, { t: t, pos: s.figure, onPlace: point => {
                                    goMode('known');
                                    setProjection('world');
                                    setGlobe(false);
                                    setCam(home);
                                    placeFigure(point);
                                } }), _jsx("button", { "data-testid": "open-coverage", onClick: () => { setPanel(null); setCoverage(true); }, children: t('coveragePanel') }), _jsx("button", { onClick: () => { setPanel(null); setAbout(true); }, children: t('about') }), _jsx("button", { onClick: () => { setPanel(null); void share(); }, children: t('share') }), _jsx("button", { onClick: () => open('help'), children: panelTitle.help }), _jsxs("label", { children: [t('language'), " ", _jsx("select", { value: lang, onChange: e => setLang(e.target.value), children: LANGS.map(l => _jsx("option", { value: l.id, children: l.label }, l.id)) })] })] }), panel === 'help' && _jsxs(_Fragment, { children: [_jsx("p", { children: t('introLead') }), _jsxs("ol", { children: [_jsx("li", { children: t('introStep1') }), _jsx("li", { children: t('introStep2') }), _jsx("li", { children: t('introStep3') })] }), _jsx("p", { children: t('p6ChooseAPerspectiveAboveThe') }), _jsxs("button", { onClick: askThule, children: [t('p6TryTheThuleQuestion'), " \u2192"] })] }), panel === 'time' && _jsxs(_Fragment, { children: [_jsx(YearField, { t: t, year: s.year, onYear: setYear, onTyped: typedYear, id: "expanded-year" }), figureDrives && _jsxs("section", { className: "time-range", children: [_jsxs("label", { children: [t('periodScale'), " ", _jsxs("select", { "data-testid": "timeline-scale", value: modernScale ? 'modern' : 'all', onChange: e => {
                                                    const modern = e.target.value === 'modern';
                                                    if (modern && s.year < 1800)
                                                        setYear(1800);
                                                    setModernScale(modern);
                                                }, children: [_jsx("option", { value: "all", children: t('periodAll') }), _jsx("option", { value: "modern", children: t('periodModern') })] })] }), _jsx("div", { className: "dates", role: "group", "aria-label": t('quickYear'), children: [100, 1000, 1492, 1800, 1850, 1900, 1950, 2000, MAX_YEAR].map(y => _jsx("button", { "data-testid": 'quick-year-' + y, "aria-pressed": s.year === y, onClick: () => { setYear(y); setPanel(null); }, children: y }, y)) })] }), _jsxs("p", { children: [t('p6ModelledPeriod'), ": ", displayYear(perspective.existsFrom), " \u2013 ", displayYear(perspective.existsTo)] }), _jsx("h3", { children: t(figureDrives ? 'modelYears' : 'p6AttestationYearsInTheDataset') }), _jsxs("p", { className: "note", children: [t(figureDrives ? 'modelYearsHint' : 'p6TheDateOfASource'), figureDrives && s.evidence === 'reconstruction' && ' ' + t('traceEnd')] }), _jsx("div", { className: "dates", children: yearsOf(perspective.id).map(y => _jsx("button", { "aria-pressed": s.year === y, onClick: () => setYear(y), children: displayYear(y) }, y)) }), _jsx("h3", { children: t('p6HistoricalEvents') }), _jsx("div", { className: "contents", children: relevantEvents.list.filter(x => relevantEvents.rel.has(x.id)).map(e => _jsxs("button", { onClick: () => setYear(e.year), children: [e.title, _jsx("small", { children: displayYear(e.year) })] }, e.id)) }), _jsxs("label", { children: [t('speed'), " ", _jsx("select", { value: speed, onChange: e => setSpeed(+e.target.value), children: [10, 25, 50, 100, 250].map(v => _jsxs("option", { value: v, children: [v, " ", t('yearsPerSecond')] }, v)) })] })] })] }), (storyMenu || s.story) && _jsx(Suspense, { fallback: null, children: _jsx(StoryPanel, { t: t, atlas: atlas, storyId: storyMenu ? null : s.story, step: s.storyStep, onOpen: (id) => { setStoryMenu(false); patch({ story: id, storyStep: 0 }); }, onStep: (story, n) => {
                        const st = story.steps[n].state;
                        setTxSel(null);
                        setS((o) => ({ ...o, figure: null, figureLock: null, story: story.id, storyStep: n, mode: st.mode ?? 'known', perspectiveId: st.perspectiveId ?? o.perspectiveId, year: st.year ?? o.year, featureId: st.featureId ?? null,
                            worldMapId: st.worldMapId ?? null, worldMapAnn: st.worldMapAnn ?? null, persona: st.persona ?? null, personaB: st.personaB ?? null }));
                        setFit((x) => x + 1);
                    }, onClose: () => { setStoryMenu(false); patch({ story: null, storyStep: 0 }); } }) }), s.persona && _jsx(Suspense, { fallback: null, children: _jsx(PersonaPanel, { t: t, atlas: atlas, persona: s.persona, personaB: s.personaB, onChange: (p, b) => patch({ persona: p, personaB: b }), onClose: () => patch({ persona: null, personaB: null }), onScenarios: () => patch({ persona: null, personaB: null, scenario: 't~red-sea-merchant-mariner~70~unspecified~*~', scenarioB: null }) }) }), s.chain && _jsx(Suspense, { fallback: null, children: _jsx(ChainPanel, { t: t, atlas: atlas, chain: s.chain, stage: s.chainStage, onChange: (c, n) => patch({ chain: c, chainStage: n }), onShowFeature: (id) => { patch({ ...(worldview ? { mode: 'known' } : {}), chain: null, chainStage: 0, featureId: id }); setSheet('info'); }, onClose: () => patch({ chain: null, chainStage: 0 }) }) }), s.scenario && _jsx(Suspense, { fallback: null, children: _jsx(ScenarioPanel, { t: t, atlas: atlas, land: data.land, scenario: s.scenario, scenarioB: s.scenarioB, onChange: (a, b) => patch({ scenario: a, scenarioB: b }), onClose: () => patch({ scenario: null, scenarioB: null }) }) }), s.worldMapId && _jsx(Suspense, { fallback: null, children: _jsx(WorldMapViewer, { t: t, atlas: atlas, mapId: s.worldMapId, annId: s.worldMapAnn, onChange: (m, an) => patch({ worldMapId: m, worldMapAnn: an }), onShowOnMap: (id) => { patch({ ...(worldview ? { mode: 'known' } : {}), worldMapId: null, worldMapAnn: null, featureId: id }); setSheet('info'); }, onClose: () => patch({ worldMapId: null, worldMapAnn: null }) }) }), gallery && _jsx(Gallery, { t: t, atlas: atlas, perspectiveId: s.perspectiveId, onClose: () => setGallery(false), onViewer: id => { setGallery(false); patch({ worldMapId: id, worldMapAnn: null }); } }), coverage && _jsx(CoveragePanel, { t: t, atlas: atlas, onClose: () => setCoverage(false) }), about && _jsx(About, { t: t, atlas: atlas, onClose: () => setAbout(false) })] }));
}
