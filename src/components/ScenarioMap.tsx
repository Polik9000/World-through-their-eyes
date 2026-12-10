// Evidence map for a scenario. A small SVG in plain longitude/latitude over a modern coastline reference.
// Only sourced points and coastline polylines are drawn. Regions, seas and unlocated places are listed beside the map, never outlined:
// an outline would imply surveyed territory. Marker shape encodes the KIND of evidence, never how much a person knew.
import { useMemo } from 'react'
import type { Atlas } from '../lib/types'
import { drawGeometry, type FeatureRow } from '../lib/scenario'
import type { T } from '../i18n'

const W = 640, H = 360
type Pt = [number, number]

export default function ScenarioMap({ t, atlas, land, rows, selected, onSelect, label }: { t: T; atlas: Atlas; land: GeoJSON.Feature | null; rows: FeatureRow[]; selected: string | null; onSelect: (id: string | null) => void; label: string }) {
  const drawn = useMemo(() => rows.map((r) => ({ r, g: drawGeometry(atlas.features.find((f) => f.id === r.featureId)) })).filter((x): x is { r: FeatureRow; g: NonNullable<ReturnType<typeof drawGeometry>> } => !!x.g), [rows, atlas])
  const undrawn = rows.filter((r) => !drawn.some((d) => d.r.featureId === r.featureId))
  const view = useMemo(() => {
    const pts: Pt[] = drawn.flatMap(({ g }) => (g.kind === 'point' ? [g.coordinates] : g.coordinates))
    if (!pts.length) return null
    let [x0, y0, x1, y1] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]
    const padX = Math.max(8, (x1 - x0) * 0.12), padY = Math.max(6, (y1 - y0) * 0.15)
    x0 -= padX; x1 += padX; y0 -= padY; y1 += padY
    // keep the plate carrée proportions of the box matching the SVG so that shapes are not stretched
    const k = Math.cos((((y0 + y1) / 2) * Math.PI) / 180), wDeg = (x1 - x0) * k, hDeg = y1 - y0
    if (wDeg / hDeg > W / H) { const need = (wDeg * H) / W - hDeg; y0 -= need / 2; y1 += need / 2 } else { const need = (hDeg * W) / H / k - (x1 - x0); x0 -= need / 2; x1 += need / 2 }
    return { x0, y0, x1, y1 }
  }, [drawn])
  if (!view) return <p className="note" role="status" data-testid="scenario-map-empty">{t('scNoDrawable')}</p>
  const px = (p: Pt): Pt => [((p[0] - view.x0) / (view.x1 - view.x0)) * W, H - ((p[1] - view.y0) / (view.y1 - view.y0)) * H]
  const landPath = (() => {
    if (!land) return ''
    const g = land.geometry as GeoJSON.MultiPolygon | GeoJSON.Polygon
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
    let d = ''
    for (const poly of polys) for (const ring of poly) {
      let inside = false; for (const c of ring) if (c[0] >= view.x0 - 5 && c[0] <= view.x1 + 5 && c[1] >= view.y0 - 5 && c[1] <= view.y1 + 5) { inside = true; break }
      if (!inside) continue
      d += 'M' + ring.map((c) => px(c as Pt).map((n) => n.toFixed(1)).join(',')).join('L') + 'Z'
    }
    return d
  })()
  const shape = (ev: FeatureRow['evidence'], x: number, y: number, sel: boolean) => {
    const common = { className: `sc-mark ev-${ev}${sel ? ' sel' : ''}` }
    if (ev === 'documented') return <circle cx={x} cy={y} r={6} {...common} />
    if (ev === 'access') return <circle cx={x} cy={y} r={6} {...common} />
    if (ev === 'assumption') return <circle cx={x} cy={y} r={6} {...common} />
    if (ev === 'gap') return <path d={`M${x - 5},${y - 5}L${x + 5},${y + 5}M${x - 5},${y + 5}L${x + 5},${y - 5}`} {...common} />
    return <rect x={x - 5} y={y - 5} width={10} height={10} transform={`rotate(45 ${x} ${y})`} {...common} />
  }
  return (
    <div className="sc-map-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={label} className="sc-map" data-testid="scenario-map">
        <rect width={W} height={H} className="sc-sea" />
        <path d={landPath} className="sc-land" />
        {drawn.filter((d) => d.g.kind === 'line').map(({ r, g }) => <polyline key={r.featureId} points={(g.coordinates as Pt[]).map((c) => px(c).join(',')).join(' ')} className={`sc-coast ev-${r.evidence}`} />)}
        {drawn.map(({ r, g }) => {
          const p = g.kind === 'point' ? g.coordinates : (g.coordinates as Pt[])[Math.floor(g.coordinates.length / 2)]
          const [x, y] = px(p as Pt), sel = selected === r.featureId
          return (
            <g key={r.featureId} role="button" tabIndex={0} aria-pressed={sel} aria-label={`${r.name}: ${r.categories.map((c) => t(`scCat_${c}` as never)).join(', ')}`} data-feature={r.featureId} data-evidence={r.evidence}
              onClick={() => onSelect(sel ? null : r.featureId)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(sel ? null : r.featureId) } }}>
              {r.hypothetical && <circle cx={x} cy={y} r={11} className="sc-hyp" />}
              {shape(r.evidence, x, y, sel)}
              <text x={x + 9} y={y + 4} className="sc-lbl">{r.name.replace(/ \(.*$/, '')}</text>
            </g>
          )
        })}
      </svg>
      <ul className="sc-legend" aria-label={t('scLegend')}>
        <li><svg width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" className="sc-mark ev-documented" /></svg> {t('scLeg_documented')}</li>
        <li><svg width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" className="sc-mark ev-access" /></svg> {t('scLeg_access')}</li>
        <li><svg width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" className="sc-mark ev-assumption" /></svg> {t('scLeg_assumption')}</li>
        <li><svg width="16" height="16" aria-hidden="true"><path d="M3,3L13,13M3,13L13,3" className="sc-mark ev-gap" /></svg> {t('scLeg_gap')}</li>
        <li><svg width="16" height="16" aria-hidden="true"><rect x="3" y="3" width="10" height="10" transform="rotate(45 8 8)" className="sc-mark ev-hypothetical" /></svg> {t('scLeg_hypothetical')}</li>
      </ul>
      <p className="note">{t('scMapNote')}</p>
      {undrawn.length > 0 && <p className="note" data-testid="scenario-undrawn"><b>{t('scNotDrawn')}</b> {undrawn.map((r) => r.name.replace(/ \(.*$/, '')).join(', ')}</p>}
    </div>
  )
}
