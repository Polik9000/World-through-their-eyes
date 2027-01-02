import { roadFeatures, type Network } from '../lib/roads'
import type { FigureProps } from './World'
import { mountWash } from '../lib/washTiles'
import { msg } from '../lib/messages'
import { useEffect, useMemo, useRef, useState } from 'react'
import { isHorizon } from '../lib/modern'
import { circleRing } from '../lib/reach'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Loaded } from '../lib/data'
import type { FeatureStyle, Theme } from '../lib/palette'
import { PALETTE } from '../lib/palette'
import type { EarthHistoricalGeometry, Journey, Transmission } from '../lib/types'
import { positionAt, segmentLine, segmentState, splitAtAntimeridian } from '../lib/journey'
import { routeProgress, slicePath } from '../lib/transmission'

export interface MapViewState { center: [number, number]; zoom: number }
export interface TxView { t: Transmission; year: number }
export interface JourneyMapView {
  j: Journey; t: number; showRoute: boolean; selectedSeg: string | null; selectedStop: string | null; reached: Set<string>; known: Set<string>
  stopLabel: (presence: string, disputed: boolean) => string; travellerLabel: string
}
interface Props {
  network?: Network
  onRoad?: (ids: string[]) => void
  onWebGLUnavailable: () => void
  data: Loaded; theme: Theme; actual: boolean; fog?: boolean; globe?: boolean
  styles: Map<string, FeatureStyle>; labels: Map<string, string>
  selectedId: string | null; onSelect: (id: string | null) => void
  hist: EarthHistoricalGeometry[]; tx: TxView[]; onSelectTx: (id: string) => void
  view?: MapViewState; onView?: (v: MapViewState) => void
  /** When comparing, one camera fits the union. The other pane follows through view. */
  fitIds?: string[]
  fitPoints?: FigureProps['figure'][]
  partner?: FigureProps
  fitToken: number; ariaLabel: string; testId?: string
  side?: 'A' | 'B'
  figure?: { lon: number; lat: number } | null; placing?: boolean; onFigure?: (p: { lon: number; lat: number }) => void; figureLabel?: string
  /** Reach circle around the figure (km): the immediate surroundings of a reconstructed person. A scale, not a border. */
  reach?: { lon: number; lat: number; km: number } | null
  journey?: JourneyMapView | null; onJourneySeg?: (id: string) => void; onJourneyStop?: (id: string) => void
}

const SRC = 'geo'
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function pattern(kind: 'hatch' | 'dots' | 'cross' | 'recon', color: string): ImageData {
  const s = 12, c = document.createElement('canvas'); c.width = c.height = s
  const g = c.getContext('2d')!
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 1.5
  const diag = () => { g.beginPath(); g.moveTo(-2, s + 2); g.lineTo(s + 2, -2); g.moveTo(-2, 2 * s + 2); g.lineTo(2 * s + 2, -2); g.moveTo(-2 - s, s + 2); g.lineTo(s + 2 - s, -2); g.stroke() }
  if (kind === 'hatch' || kind === 'recon') diag()
  if (kind === 'cross') { diag(); g.save(); g.translate(s, 0); g.scale(-1, 1); diag(); g.restore() }
  if (kind === 'dots') { g.beginPath(); g.arc(s / 2, s / 2, 1.8, 0, Math.PI * 2); g.fill() }
  return g.getImageData(0, 0, s, s)
}

function bboxOf(coords: unknown, acc: [number, number, number, number]) {
  if (typeof (coords as number[])[0] === 'number') { const [x, y] = coords as number[]; acc[0] = Math.min(acc[0], x); acc[1] = Math.min(acc[1], y); acc[2] = Math.max(acc[2], x); acc[3] = Math.max(acc[3], y) }
  else for (const c of coords as unknown[]) bboxOf(c, acc)
}

import { baseIdOf } from '../lib/coverage'

export default function MapView(p: Props) {
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const wash = useRef<ReturnType<typeof mountWash> | null>(null)
  const sourceKey = useRef('')
  const applied = useRef(new Set<string>())
  const markers = useRef(new Map<string, maplibregl.Marker>())
  const histMarkers = useRef<maplibregl.Marker[]>([])
  const stopMarkers = useRef(new Map<string, maplibregl.Marker>())
  const travellerMarker = useRef<maplibregl.Marker | null>(null)
  const figureMarkers = useRef<(maplibregl.Marker | null)[]>([])
  const live = useRef(p); live.current = p

  // The figure ("panáček") is a draggable marker; its position is owned by the app state.
  useEffect(() => {
    const map = mapRef.current; if (!map || !ready) return
    const pins = [p, p.partner]
    pins.forEach((pin, i) => {
      const current = figureMarkers.current[i]
      if (!pin?.figure) { current?.remove(); figureMarkers.current[i] = null; return }
      if (!current) {
        const el = document.createElement('div')
        el.className = 'figure-marker'
        el.dataset.testid = 'figure-pawn'
        el.setAttribute('role', 'img')
        el.innerHTML = '<svg viewBox="-21 -42 42 43" width="42" height="43" aria-hidden="true"><path d="M0 0C-3-5-15-13-15-23A15 15 0 1 1 15-23C15-13 3-5 0 0Z" fill="var(--pin)" stroke="#fff" stroke-width="2"/><circle cy="-27" r="4" fill="white" stroke="none"/><path d="M-7-16a7 6 0 0 1 14 0Z" fill="white" stroke="none"/></svg>'
        const m = new maplibregl.Marker({ element: el, anchor: 'bottom', draggable: true }).setLngLat([pin.figure.lon, pin.figure.lat]).addTo(map)
        m.on('dragend', () => {
          const ll = m.getLngLat()
          const target = i ? live.current.partner : live.current
          target?.onFigure?.({ lon: ll.wrap().lng, lat: Math.max(-85, Math.min(85, ll.lat)) })
        })
        figureMarkers.current[i] = m
      } else current.setLngLat([pin.figure.lon, pin.figure.lat])
      const el = figureMarkers.current[i]!.getElement()
      el.setAttribute('aria-label', pin.figureLabel ?? 'Figure')
      el.dataset.side = pin.side ?? ''
    })
  }, [ready, p.figure, p.figureLabel, p.side, p.partner?.figure, p.partner?.figureLabel, p.partner?.side])
  useEffect(() => {
    const map = mapRef.current; if (!map || !ready) return
    const src = map.getSource('reach') as maplibregl.GeoJSONSource | undefined; if (!src) return
    src.setData({ type: 'FeatureCollection', features: p.reach ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [circleRing(p.reach, p.reach.km)] } }] : [] })
  }, [ready, p.reach?.lon, p.reach?.lat, p.reach?.km]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = mapRef.current?.getCanvas(); if (c && p.placing) c.style.cursor = 'crosshair' }, [p.placing, ready])
  const syncing = useRef(false)

  const meta = useMemo(() => {
    const m = new Map<string, { label: [number, number]; area: number; kind: string; bbox: [number, number, number, number] }>()
    for (const f of p.data.geometry.features) {
      const bb: [number, number, number, number] = [180, 90, -180, -90]
      bboxOf((f.geometry as GeoJSON.Polygon).coordinates, bb)
      m.set(String(f.id), { label: f.properties!.label, area: f.properties!.area, kind: f.properties!.kind, bbox: bb })
    }
    return m
  }, [p.data])

  // ---- init (once) ----
  useEffect(() => {
    const pal = PALETTE[p.theme]
    let map: maplibregl.Map
    try {
      map = new maplibregl.Map({
        container: box.current!, center: p.view?.center ?? [25, 28], zoom: p.view?.zoom ?? 1.5, minZoom: p.fitIds || p.testId === 'map-b' ? -1.6 : 0.6, maxZoom: 8, renderWorldCopies: false,
        attributionControl: false, locale: { 'Map.Title': msg('mapControlTitle'), 'NavigationControl.ZoomIn': msg('mapZoomIn'), 'NavigationControl.ZoomOut': msg('mapZoomOut'), 'AttributionControl.ToggleAttribution': msg('mapToggleAttribution') }, dragRotate: false, pitchWithRotate: false, touchPitch: false,
        style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': pal.ocean } }] },
      })
    } catch (error) {
      // Only recover from renderer startup failures, not invalid map options.
      if (!(error instanceof Error) || !/webgl/i.test(error.message)) throw error
      p.onWebGLUnavailable()
      return
    }
    map.touchZoomRotate.disableRotation()
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: msg('mapAttribution') }), 'bottom-right')
    // the compact attribution opens by default and covers small panes; keep it behind its (i) button until asked
    requestAnimationFrame(() => map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
    map.on('load', () => {
      const L = live.current, pl = PALETTE[L.theme]
      for (const k of ['hatch', 'dots', 'cross', 'recon'] as const) map.addImage(`pat-${k}`, pattern(k, k === 'recon' ? pl.recon : pl.pattern), { pixelRatio: 2 })
      map.addSource('land', { type: 'geojson', data: L.data.land })
      map.addSource('borders', { type: 'geojson', data: L.data.borders })
      // The inactive gazetteer remains searchable without running every polygon
      // through all pattern and line passes on each frame. Awareness of a
      // continent should never create a hit on an otherwise empty map.
      map.addSource('gazetteer', { type:'geojson', promoteId:'id', data:{
        type:'FeatureCollection', features:L.data.geometry.features.filter(f=>!String(f.properties?.id).startsWith('area-'))
      } })
      map.addSource(SRC, { type: 'geojson', data: {type:'FeatureCollection',features:[]}, promoteId: 'id' })
      map.addSource('reach', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addSource('hist', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addSource('tx', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addSource('txpts', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addSource('jroute', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      const fs = (k: string, d: unknown) => ['coalesce', ['feature-state', k], d] as maplibregl.ExpressionSpecification
      map.addLayer({ id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': pl.land } })
      map.addLayer({ id: 'land-line', type: 'line', source: 'land', paint: { 'line-color': pl.landLine, 'line-width': 0.8 } })
      map.addLayer({ id: 'borders', type: 'line', source: 'borders', layout: { visibility: 'none' }, paint: { 'line-color': pl.border, 'line-width': 0.6 } })
      map.addLayer({ id: 'geo-hit', type: 'fill', source: 'gazetteer', paint: { 'fill-color': pl.land, 'fill-opacity': 0 } })
      map.addLayer({ id: 'geo-fill', type: 'fill', source: SRC, paint: { 'fill-color': fs('color', 'rgba(0,0,0,0)'), 'fill-opacity': fs('fill', 0) } })
      for (const k of ['hatch', 'dots', 'cross', 'recon'] as const)
        map.addLayer({ id: `geo-pat-${k}`, type: 'fill', source: SRC, filter:['==',['get','texture'],k], paint: { 'fill-pattern': `pat-${k}`, 'fill-opacity': ['case', ['==', ['feature-state', 'pattern'], k], 0.85, 0] } })
      map.addLayer({ id: 'geo-line', type: 'line', source: SRC, filter: ['!=', ['geometry-type'], 'Point'], paint: { 'line-color': fs('line', 'rgba(0,0,0,0)'), 'line-width': 1.3, 'line-opacity': ['case', ['==', ['feature-state', 'dashed'], true], 0, 0.95] } })
      map.addLayer({ id: 'geo-line-dash', type: 'line', source: SRC, filter: ['!=', ['geometry-type'], 'Point'], paint: { 'line-color': fs('line', 'rgba(0,0,0,0)'), 'line-width': 1.6, 'line-dasharray': [2, 2], 'line-opacity': ['case', ['==', ['feature-state', 'dashed'], true], 1, 0] } })
      map.addLayer({ id: 'geo-sel', type: 'line', source: SRC, filter: ['!=', ['geometry-type'], 'Point'], paint: { 'line-color': pl.text, 'line-width': 3, 'line-opacity': ['case', ['==', ['feature-state', 'selected'], true], 1, 0] } })
      map.addLayer({ id: 'geo-point', type: 'circle', source: SRC, filter: ['==', ['geometry-type'], 'Point'], paint: {
        'circle-radius': ['case', ['==', ['feature-state', 'selected'], true], 9, 6], 'circle-color': fs('color', 'rgba(0,0,0,0)'),
        'circle-stroke-color': pl.text, 'circle-stroke-width': ['case', ['==', ['feature-state', 'selected'], true], 3, 1.5], 'circle-opacity': ['case', ['==', ['feature-state', 'on'], true], 1, 0], 'circle-stroke-opacity': ['case', ['==', ['feature-state', 'on'], true], 1, 0] } })
      map.addLayer({ id: 'reach-fill', type: 'fill', source: 'reach', paint: { 'fill-color': pl.text, 'fill-opacity': 0.05 } })
      map.addLayer({ id: 'reach-line', type: 'line', source: 'reach', paint: { 'line-color': pl.text, 'line-width': 1.6, 'line-dasharray': [1.5, 2.5], 'line-opacity': 0.75 } })
      map.addLayer({ id: 'hist-fill', type: 'fill', source: 'hist', paint: { 'fill-color': pl.recon, 'fill-opacity': 0.22 } })
      map.addLayer({ id: 'hist-pat', type: 'fill', source: 'hist', paint: { 'fill-pattern': 'pat-recon', 'fill-opacity': 0.7 } })
      map.addLayer({ id: 'hist-line', type: 'line', source: 'hist', paint: { 'line-color': pl.recon, 'line-width': 2.2, 'line-dasharray': [3, 2] } })
      map.addLayer({ id: 'tx-hit', type: 'line', source: 'tx', paint: { 'line-width': 14, 'line-opacity': 0.01, 'line-color': '#000' } })
      map.addLayer({ id: 'tx-solid', type: 'line', source: 'tx', filter: ['==', ['get', 'dashed'], false], paint: { 'line-color': pl.route, 'line-width': 3, 'line-opacity': 0.95 } })
      map.addLayer({ id: 'tx-dash', type: 'line', source: 'tx', filter: ['==', ['get', 'dashed'], true], paint: { 'line-color': pl.route, 'line-width': 3, 'line-dasharray': [1.2, 1.6], 'line-opacity': 0.95 } })
      map.addLayer({ id: 'txpts', type: 'circle', source: 'txpts', paint: { 'circle-radius': ['case', ['==', ['get', 'head'], true], 6, 4.5], 'circle-color': ['case', ['==', ['get', 'documented'], true], pl.route, 'rgba(0,0,0,0)'], 'circle-stroke-color': pl.route, 'circle-stroke-width': 2 } })
      // Journey legs. Every leg is a connector without known geometry, so certainty is encoded by dash pattern (not colour alone).
      const jop = ['match', ['get', 'state'], 'future', 0.4, 'current', 1, 0.85] as maplibregl.ExpressionSpecification
      const jw = ['case', ['==', ['get', 'sel'], true], 5, 3] as maplibregl.ExpressionSpecification
      const jc = ['case', ['==', ['get', 'sel'], true], pl.text, pl.route] as maplibregl.ExpressionSpecification
      map.addLayer({ id: 'jroute-hit', type: 'line', source: 'jroute', paint: { 'line-width': 16, 'line-opacity': 0.01, 'line-color': '#000' } })
      map.addLayer({ id: 'jroute-doc', type: 'line', source: 'jroute', filter: ['==', ['get', 'certainty'], 'documented'], paint: { 'line-color': jc, 'line-width': jw, 'line-opacity': jop, 'line-dasharray': [4, 1.5] } })
      map.addLayer({ id: 'jroute-inf', type: 'line', source: 'jroute', filter: ['==', ['get', 'certainty'], 'inferred'], paint: { 'line-color': jc, 'line-width': jw, 'line-opacity': jop, 'line-dasharray': [1.6, 1.6] } })
      map.addLayer({ id: 'jroute-ill', type: 'line', source: 'jroute', filter: ['==', ['get', 'certainty'], 'illustrative'], paint: { 'line-color': jc, 'line-width': ['case', ['==', ['get', 'sel'], true], 4, 2], 'line-opacity': jop, 'line-dasharray': [0.4, 2.2] } })
      wash.current = mountWash(map, L.data.geometry, L.data.land.geometry)
      setReady(true)
    })
    map.on('click', (e) => {
      const L = live.current
      if (L.placing && L.onFigure) { L.onFigure({ lon: e.lngLat.wrap().lng, lat: Math.max(-85, Math.min(85, e.lngLat.lat)) }); return }
      if (L.onRoad && map.getLayer('roads-hit')) {
        const [road] = map.queryRenderedFeatures(e.point, {layers:['roads-nodes']})
          .concat(map.queryRenderedFeatures(e.point, {layers:['roads-hit']}))
        if (road) { L.onRoad(String(road.properties.ids).split(',')); return }
      }
      const tx = map.queryRenderedFeatures(e.point, { layers: ['tx-hit'] })
      if (tx.length) { L.onSelectTx(String(tx[0].properties!.id)); return }
      const jr = map.queryRenderedFeatures(e.point, { layers: ['jroute-hit'] })
      if (jr.length && L.journey) { L.onJourneySeg?.(String(jr[0].properties!.id)); return }
      const hits = map.queryRenderedFeatures(e.point, { layers: ['geo-hit', 'geo-fill', 'geo-point'] })
      const ids = [...new Set(hits.map((h) => String(h.id ?? h.properties?.id)))]
      const withState = ids.filter((i) => applied.current.has(i))
      const pool = withState.length ? withState : ids
      pool.sort((a, b) => Number(isHorizon(a))-Number(isHorizon(b)) || (meta.get(a)?.area ?? 0) - (meta.get(b)?.area ?? 0))
      L.onSelect(pool.length ? baseIdOf(pool[0]) : null)
    })
    map.on('mousemove', (e) => { const f = map.queryRenderedFeatures(e.point, { layers: ['geo-hit', 'geo-fill', 'geo-point', 'tx-hit', 'jroute-hit'] }); map.getCanvas().style.cursor = f.length ? 'pointer' : '' })
    map.on('moveend', () => { declutter(); if (!syncing.current) { const c = map.getCenter(); live.current.onView?.({ center: [c.lng, c.lat], zoom: map.getZoom() }) } })
    map.on('move', (e) => {
      if (syncing.current || !(e as { originalEvent?: unknown }).originalEvent) return
      const c = map.getCenter(); live.current.onView?.({ center: [c.lng, c.lat], zoom: map.getZoom() })
    })
    mapRef.current = map
    // Keep only live renderers. Repeatedly switching layouts must not retain removed WebGL contexts.
    const host = window as unknown as { __maps?: maplibregl.Map[] }
    host.__maps = [...(host.__maps ?? []), map]
    return () => {
      host.__maps = host.__maps?.filter(active => active !== map)
      sourceKey.current = ''; map.remove(); wash.current?.remove(); wash.current = null; mapRef.current = null; markers.current.clear(); histMarkers.current = []; stopMarkers.current.clear(); travellerMarker.current = null; figureMarkers.current = []; applied.current.clear() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A mounted primary map can enter comparison without a remount.
  const paired = !!p.fitIds || p.testId === 'map-b'
  useEffect(() => {
    const map = mapRef.current
    if (map) map.setMinZoom(paired ? -1.6 : 0.6)
  }, [paired])

  // ---- external camera sync ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !p.view) return
    const c = map.getCenter()
    if (Math.abs(c.lng - p.view.center[0]) < 1e-4 && Math.abs(c.lat - p.view.center[1]) < 1e-4 && Math.abs(map.getZoom() - p.view.zoom) < 1e-3) return
    syncing.current = true
    map.jumpTo({ center: p.view.center, zoom: p.view.zoom })
    syncing.current = false
  }, [p.view])

  // ---- theme / actual-world switch ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const pl = PALETTE[p.theme]
    map.setPaintProperty('bg', 'background-color', pl.ocean)
    // Immersive fog hides the base land where there is no evidence; the academic view (default) keeps it visible as 'no surviving evidence'.
    const fogged = !!p.fog && !p.actual
    map.setPaintProperty('land', 'fill-color', p.actual ? (p.theme === 'dark' ? '#3b4a35' : '#d9d3bf') : fogged ? pl.ocean : pl.land)
    map.setPaintProperty('land-line', 'line-color', pl.landLine)
    map.setPaintProperty('land-line', 'line-opacity', fogged ? 0.12 : 1)
    map.setPaintProperty('borders', 'line-color', pl.border)
    map.setLayoutProperty('borders', 'visibility', p.actual ? 'visible' : 'none')
    map.setPaintProperty('geo-hit', 'fill-color', pl.land)
    map.setPaintProperty('geo-sel', 'line-color', pl.text)
    map.setPaintProperty('geo-point', 'circle-stroke-color', pl.text)
    for (const l of ['tx-solid', 'tx-dash']) map.setPaintProperty(l, 'line-color', pl.route)
    for (const l of ['jroute-doc', 'jroute-inf', 'jroute-ill']) map.setPaintProperty(l, 'line-color', ['case', ['==', ['get', 'sel'], true], pl.text, pl.route] as maplibregl.ExpressionSpecification)
    map.setPaintProperty('txpts', 'circle-stroke-color', pl.route)
    map.setPaintProperty('hist-fill', 'fill-color', pl.recon); map.setPaintProperty('hist-line', 'line-color', pl.recon)
    for (const k of ['hatch', 'dots', 'cross', 'recon'] as const) { if (map.hasImage(`pat-${k}`)) map.removeImage(`pat-${k}`); map.addImage(`pat-${k}`, pattern(k, k === 'recon' ? pl.recon : pl.pattern), { pixelRatio: 2 }) }
  }, [p.theme, p.actual, p.fog, ready])

  // ---- optional 3D globe (MapLibre GL JS 5 built-in projection; no extra dependency) ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    try {
      map.setProjection({ type: p.globe ? 'globe' : 'mercator' })
      // Changing projection alone does not necessarily emit moveend.
      map.once('idle', declutter)
    } catch { /* older GPUs: stay on the flat map */ }
  }, [p.globe, ready])

  // ---- knowledge styles via feature-state ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    wash.current?.update(p.styles)
    const seen = new Set<string>()
    // Styles are keyed by the DRAWN geometry id (see lib/styles.ts); an unresolved claim has opacity 0 and is an outline only.
    for (const [id, s] of p.styles) {
      seen.add(id)
      map.setFeatureState({ source: SRC, id }, { color: s.color, line: s.line, opacity: s.opacity, fill: s.tone ? 0 : s.opacity, pattern: s.pattern, dashed: s.dashed, on: true, selected: s.base === p.selectedId })
    }
    for (const id of applied.current) if (!seen.has(id)) map.removeFeatureState({ source: SRC, id })
    if (p.selectedId && ![...p.styles.values()].some((x) => x.base === p.selectedId) && !p.styles.has(p.selectedId)) { map.setFeatureState({ source: SRC, id: p.selectedId }, { selected: true }); seen.add(p.selectedId) }
    // Retile only when membership or a texture changes, never on a camera
    // update. Preserve the authored layer order (horizons under local shapes).
    const key = Array.from(seen, id => id + ':' + (p.styles.get(id)?.pattern ?? '')).sort().join('|')
    if (key !== sourceKey.current) {
      const features = p.data.geometry.features.filter(f=>seen.has(String(f.properties?.id))).map(f=>({
        ...f, properties:{...f.properties,texture:p.styles.get(String(f.properties?.id))?.pattern ?? ''}
      }))
      const src = map.getSource(SRC) as maplibregl.GeoJSONSource
      src.setData({type:'FeatureCollection',features})
      sourceKey.current = key
    }
    applied.current = seen
  }, [p.styles, p.selectedId, ready])

  // ---- DOM labels (accessible text, collision-managed) ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const want = new Set(p.labels.keys())
    for (const [id, m] of markers.current) if (!want.has(id)) { m.remove(); markers.current.delete(id) }
    for (const [id, text] of p.labels) {
      const info = meta.get(id); if (!info) continue
      let m = markers.current.get(id)
      if (!m) {
        const el = document.createElement('div'); el.className = 'map-label'
        m = new maplibregl.Marker({ element: el, anchor: 'center', opacityWhenCovered: 0 }).setLngLat(info.label).addTo(map); el.removeAttribute('role'); el.removeAttribute('aria-label'); el.setAttribute('aria-hidden', 'true'); markers.current.set(id, m)
      }
      const el = m.getElement()
      el.textContent = p.journey?.showRoute ? text.split(' — ')[0].split(' (')[0] : text
      el.dataset.id = id; el.dataset.kind = info.kind
    }
    declutter()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.labels, ready, p.selectedId, p.journey?.showRoute, p.figure, p.partner?.figure])

  function declutter() {
    const map = mapRef.current; if (!map) return
    const placed: [number, number, number, number][] = []
    const route = live.current.journey
    const width = map.getContainer().clientWidth
    const compare = !!live.current.side
    if (compare) for (const pin of [live.current.figure, live.current.partner?.figure]) {
      if (!pin) continue
      const {x,y} = map.project([pin.lon,pin.lat])
      placed.push([x-15,y-40,x+37,y+5])
    }
    if (route?.showRoute) for (const stop of route.j.stops) {
      const {x,y} = map.project(stop.coordinates)
      placed.push([x-10,y-10,x+10,y+10])
    }
    const order = [...markers.current.entries()].sort((a, b) => (b[0] === live.current.selectedId ? 1 : 0) - (a[0] === live.current.selectedId ? 1 : 0) || (meta.get(b[0])?.area ?? 0) - (meta.get(a[0])?.area ?? 0))
    for (const [id, m] of order) {
      const el = m.getElement()
      // A far-side caption must not displace a visible label on the globe.
      if (map.transform.isLocationOccluded(m.getLngLat())) {
        el.style.visibility = 'hidden'
        continue
      }
      const pt = map.project(m.getLngLat())
      // A caption centred over its stop obscures both. Keep map coordinates
      // intact and lift only the label, checking its new bounds for collisions.
      const dy = route?.showRoute ? -21 : 0
      el.style.translate = dy ? '0 -21px' : ''
      pt.y += dy
      const w = (el.textContent?.length ?? 4) * 6.6 + 10, h = 16
      const r: [number, number, number, number] = [pt.x - w / 2, pt.y - h / 2, pt.x + w / 2, pt.y + h / 2]
      const clash = placed.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])
      const keep = route?.showRoute || compare
        ? r[0] >= 0 && r[2] <= width && !clash
        : id === live.current.selectedId || !clash
      el.style.visibility = keep ? 'visible' : 'hidden'
      if (keep) placed.push(r)
    }
  }

  // ---- reconstruction geometry ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    ;(map.getSource('hist') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features: p.hist.map((h) => ({ type: 'Feature', properties: { id: h.id, title: h.title }, geometry: h.geometry })) })
    histMarkers.current.forEach((m) => m.remove()); histMarkers.current = []
    for (const h of p.hist) {
      const bb: [number, number, number, number] = [180, 90, -180, -90]; bboxOf((h.geometry as GeoJSON.Polygon).coordinates, bb)
      const el = document.createElement('div'); el.className = 'map-label hist-label'; el.textContent = `${h.title} — reconstruction`
      histMarkers.current.push(new maplibregl.Marker({ element: el }).setLngLat([(bb[0] + bb[2]) / 2, bb[3]]).addTo(map)); el.removeAttribute('role'); el.removeAttribute('aria-label'); el.setAttribute('aria-hidden', 'true')
    }
  }, [p.hist, ready])

  // ---- transmission routes ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const lines: GeoJSON.Feature[] = [], pts: GeoJSON.Feature[] = []
    for (const { t, year } of p.tx) {
      const prog = routeProgress(t, year)
      if (prog <= 0) continue
      const coords = t.path.map((w) => w.coordinates)
      const part = slicePath(coords, prog)
      if (part.length < 2) continue
      const schematic = t.routeCertainty !== 'waypoints_documented'
      lines.push({ type: 'Feature', properties: { id: t.id, dashed: schematic || t.directionCertainty === 'uncertain' }, geometry: { type: 'LineString', coordinates: part } })
      const total = coords.slice(1).reduce((a, c, i) => a + Math.hypot(c[0] - coords[i][0], c[1] - coords[i][1]), 0)
      let acc = 0
      t.path.forEach((w, i) => {
        if (i > 0) acc += Math.hypot(w.coordinates[0] - t.path[i - 1].coordinates[0], w.coordinates[1] - t.path[i - 1].coordinates[1])
        if (acc / total <= prog + 1e-9) pts.push({ type: 'Feature', properties: { documented: w.documented, head: false, name: w.name }, geometry: { type: 'Point', coordinates: w.coordinates } })
      })
      if (prog < 1) pts.push({ type: 'Feature', properties: { documented: true, head: true, name: 'current' }, geometry: { type: 'Point', coordinates: part[part.length - 1] } })
    }
    ;(map.getSource('tx') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features: lines })
    ;(map.getSource('txpts') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features: pts })
  }, [p.tx, ready])

  const network = p.network
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !network) return
    map.addSource('roads', {type:'geojson', data:roadFeatures(network), tolerance:0})
    map.addLayer({id:'roads-hit', source:'roads', type:'line', paint:{'line-width':12,'line-opacity':0}})
    map.addLayer({id:'roads-certain', source:'roads', type:'line', filter:['==','certain',true],
      paint:{'line-width':3,'line-color':'#006e63'}})
    map.addLayer({id:'roads-line', source:'roads', type:'line', filter:['!=','certain',true], paint:{
      'line-width':3, 'line-color':network.id === 'sea' ? '#006d91' : '#bd411a', 'line-dasharray':[2,1.3]}})
    map.addLayer({id:'roads-nodes', source:'roads', type:'circle', paint:{
      'circle-radius':5, 'circle-color':network.id === 'sea' ? '#006d91' : '#bd411a', 'circle-stroke-width':2, 'circle-stroke-color':'white'}})
    return () => {
      if (mapRef.current !== map) return
      for (const id of ['roads-nodes','roads-line','roads-certain','roads-hit']) map.removeLayer(id)
      map.removeSource('roads')
    }
  }, [ready, network])

  // ---- journey: route legs (geometry), place markers and traveller (DOM, keyboard-focusable) ----
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const J = p.journey
    const src = map.getSource('jroute') as maplibregl.GeoJSONSource
    if (!J) {
      src.setData({ type: 'FeatureCollection', features: [] })
      stopMarkers.current.forEach((m) => m.remove()); stopMarkers.current.clear(); travellerMarker.current?.remove(); travellerMarker.current = null
      return
    }
    src.setData({ type: 'FeatureCollection', features: J.showRoute ? J.j.segments.map((sg) => ({ type: 'Feature' as const, properties: { id: sg.id, certainty: sg.routeCertainty, state: segmentState(sg, J.t), sel: sg.id === J.selectedSeg }, geometry: { type: 'MultiLineString' as const, coordinates: splitAtAntimeridian(segmentLine(J.j, sg)) } })) : [] })
    const want = new Set(J.showRoute ? J.j.stops.map((st) => st.id) : []) // 'Known world only' shows no positions at all
    for (const [id, m] of stopMarkers.current) if (!want.has(id)) { m.remove(); stopMarkers.current.delete(id) }
    for (const st of J.j.stops) {
      if (!want.has(st.id)) continue
      let m = stopMarkers.current.get(st.id)
      if (!m) {
        const el = document.createElement('button'); el.type = 'button'
        el.classList.add('jstop', st.presence)
        el.addEventListener('click', (ev) => { ev.stopPropagation(); live.current.onJourneyStop?.(st.id) })
        m = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(st.coordinates).addTo(map); stopMarkers.current.set(st.id, m)
      }
      const el = m.getElement()
      const state = st.onRoute ? (J.reached.has(st.id) ? 'reached' : 'future') : (J.known.has(st.id) ? 'reached' : 'future')
      // MapLibre owns the marker and anchor classes. Replacing className
      // puts buttons back in document flow and offsets each successive stop.
      el.classList.toggle('disputed', !!st.disputed)
      el.classList.toggle('future', state === 'future')
      el.classList.toggle('reached', state === 'reached')
      el.classList.toggle('sel', st.id === J.selectedStop)
      el.setAttribute('aria-label', `${st.name.split(' — ')[0]}: ${J.stopLabel(st.presence, !!st.disputed)}`)
      el.dataset.stop = st.id
      el.textContent = st.disputed ? '?' : ''
    }
    const pos = positionAt(J.j, J.t)
    if (!J.showRoute) { travellerMarker.current?.remove(); travellerMarker.current = null }
    else {
      if (!travellerMarker.current) {
        const el = document.createElement('div'); el.className = 'jtraveller'; el.setAttribute('role', 'img')
        travellerMarker.current = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(pos.coordinates).addTo(map)
      }
      travellerMarker.current.setLngLat(pos.coordinates)
      const el = travellerMarker.current.getElement(); el.setAttribute('aria-label', J.travellerLabel); el.classList.toggle('approx', pos.approximate); el.dataset.t = String(Math.round(J.t * 100) / 100)
    }
  }, [p.journey, ready])

  // ---- fit to the whole journey when requested ----
  useEffect(() => {
    const map = mapRef.current, J = live.current.journey
    if (!map || !ready || !J || p.fitToken === 0) return
    const bb: [number, number, number, number] = [180, 90, -180, -90]
    for (const st of J.j.stops) { bb[0] = Math.min(bb[0], st.coordinates[0]); bb[1] = Math.min(bb[1], st.coordinates[1]); bb[2] = Math.max(bb[2], st.coordinates[0]); bb[3] = Math.max(bb[3], st.coordinates[1]) }
    const padding = Math.min(56, Math.floor(Math.min(map.getContainer().clientWidth, map.getContainer().clientHeight) / 6))
    map.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding, maxZoom: 5, duration: reduced() ? 0 : 700 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.fitToken, ready])

  // ---- fit to known areas ----
  const fitted = useRef(0) // a request that arrives before the map is ready is applied when it is, once
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || p.fitToken === 0 || live.current.journey || fitted.current === p.fitToken) return
    fitted.current = p.fitToken
    const bb: [number, number, number, number] = [180, 90, -180, -90]
    for (const id of live.current.fitIds ?? live.current.styles.keys()) { const m = meta.get(id); if (m) { bb[0] = Math.min(bb[0], m.bbox[0]); bb[1] = Math.min(bb[1], m.bbox[1]); bb[2] = Math.max(bb[2], m.bbox[2]); bb[3] = Math.max(bb[3], m.bbox[3]) } }
    for (const point of live.current.fitPoints ?? []) {
      if (point) bboxOf([point.lon,point.lat],bb)
    }
    if (bb[0] > bb[2]) return
    const padding = Math.min(48, Math.floor(Math.min(map.getContainer().clientHeight, map.getContainer().clientWidth) / 7))
    map.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding, maxZoom: 4.5, duration: reduced() || live.current.fitIds ? 0 : 700 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.fitToken, ready])

  // ---- fly to selection ----
  const lastSelected = useRef(p.view ? p.selectedId : null) // a restored camera must not be overridden by the existing selection
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !p.selectedId) return
    if (lastSelected.current === p.selectedId) return
    lastSelected.current = p.selectedId
    const m = meta.get(p.selectedId); if (!m) return
    const inView = map.getBounds().contains(m.label)
    if (!inView) map.easeTo({ center: m.label, duration: reduced() ? 0 : 600 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.selectedId, ready])

  return <div className="map" ref={box} role="application" aria-label={p.ariaLabel} data-testid={p.testId ?? 'map'} data-ready={ready ? 'true' : 'false'} />
}
