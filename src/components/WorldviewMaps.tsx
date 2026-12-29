import { memo, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { geoGraticule, geoPath } from 'd3-geo'
import { erdapfel, historicalPins } from '../../data/behaim'
import type { Lang } from '../i18n'
import type { Loaded } from '../lib/data'
import { modernPoint, REFERENCE_SIZE, referenceProjection, type Point, type Witness } from '../lib/worldview'
import { camera, focusPin, globePins, medDetails, medProjection, medX, overview, probeLatitude, rings, rotatingPreview, sampleGlobes,
  screenPoint, sphere, spherePoint, stations, type Camera } from '../lib/worldviewGeometry'
import { forProjection } from './World'
import { HistoricalPlate } from './WorldviewPlates'

const grid = geoGraticule().step([20, 20])()
const oldLand = forProjection(erdapfel)
const parallel: GeoJSON.LineString = {
  type: 'LineString', coordinates: Array.from({length:181}, (_,i)=>[i*2-180,probeLatitude]),
}

type MapProps = {
  work: Witness
  data: Loaded
  modern: boolean
  lang: Lang
  index: number
  variant: boolean
  step: number
  turn: number
}

function ports(modern: boolean) {
  return stations.map(s => [medX(s.lon, modern), 814 - s.lat * 16] as Point)
}

/** Matching is by question only. Neither screen positions nor anonymous
 * areas on the sketch are inverse-projected into modern places. */
export function positions({ work, data, modern, variant, step, turn }: MapProps): (Point | null)[] {
  if (work.id === 'med') {
    const coords = ports(modern)
    return medDetails.map(i => coords[i])
  }
  if (work.id === 'behaim' && !modern) return globePins(turn)
  const project = modern ? referenceProjection(work.id) : null
  return work.details.map((d, i) => {
    if (modern) {
      const p = modernPoint(d, data.geometry)
      if (!p) return null
      return work.id === 'behaim' ? spherePoint(turn, p) : project!(p)
    }
    if (work.id === 'purana') {
      const b = rings(variant)
      if (i === 1) {
        const r = (b[step].sea + b[step].land) / 2
        return [320 + r * .8, 320 + r * .6]
      }
      if (i === 2) return [320 - .6 * b[6].land, 320 - .8 * b[6].land]
    }
    if (!variant) return d.pin
    if (work.id === 'tripartite') return [640-d.pin[1],d.pin[0]]
    if (work.id === 'bamum') return [640-d.pin[0],640-d.pin[1]]
    if (work.id === 'idrisi') return [640 - d.pin[0], 620 - d.pin[1]]
    if ((work.id === 'babylon' || work.id === 'cheonhado') && i === 2) return null
    if (work.id === 'mendoza' && i !== 1) return null
    return d.pin
  })
}

const Globe = memo(function Globe({ modern, turn, land, lang, variant }: Pick<MapProps, 'modern'|'turn'|'lang'|'variant'> & {land: GeoJSON.Geometry}) {
  const [rest, setRest] = useState(turn)
  const preview = useMemo(() => modern ? rotatingPreview(land) : land, [land, modern])
  const moving = modern && turn !== rest
  useEffect(() => {
    if (!moving) return
    const timer = setTimeout(() => setRest(turn), 170)
    return () => clearTimeout(timer)
  }, [moving, turn])
  const projection = sphere(turn)
  const path = geoPath(projection)
  const [px,py] = projection([turn, probeLatitude])!
  const id = 'shade' + useId().replace(/:/g, '')
  const cs = lang === 'cs'
  const labels: [Point, string][] = modern ? [
    [[-99, 45], cs ? 'Severní Amerika' : 'North America'], [[-57, -14], cs ? 'Jižní Amerika' : 'South America'],
    [[21, 6], cs ? 'Afrika' : 'Africa'], [[97, 40], cs ? 'Asie' : 'Asia'], [[135, -24], cs ? 'Austrálie' : 'Australia'],
  ] : [
    [[-139, 43], 'Cathay'], [[28, 1], cs ? 'Afrika' : 'Africa'], [[111, 32], cs ? 'Indie' : 'India'],
    [[18, 54], cs ? 'Evropa' : 'Europe'], [[-97, 6], 'Cipangu'], [[-23, 22], cs ? 'Kanáry' : 'Canaries'],
    [[-65, -17], cs ? 'Oceán' : 'Oceanus'],
  ]
  return <>
    <defs>
      <radialGradient id={id} cx="39%" cy="34%" r="67%">
        <stop stopColor="#fff5c8" stopOpacity=".08" />
        <stop offset=".76" stopColor="#0d2731" stopOpacity=".02" />
        <stop offset="1" stopColor="#091921" stopOpacity=".43" />
      </radialGradient>
    </defs>
    <circle cx="360" cy="330" r="318" stroke="var(--copper)" strokeWidth="1.25" fill="none" />
    {Array.from({ length: 72 }, (_, i) =>
      <path key={i} d={i % 3 === 0 ? 'M360 12v15' : 'M360 12v6'} transform={`rotate(${i * 5} 360 330)`} stroke="var(--copper)" strokeWidth="2" />)}
    <circle cx="360" cy="330" r="297" className={modern ? 'wv-current-sea' : 'wv-sea'}/>
    <path data-testid={modern ? 'wv-coast-now' : 'wv-coast-then'} data-preview={moving} d={path(moving ? preview : land) ?? ''} className={modern ? 'wv-current-land' : 'wv-land'}/>
    <path d={path(grid) ?? ''} stroke={modern ? 'var(--coast)' : '#ece4bc'} strokeWidth="1.1" opacity=".48" fill="none"/>
    <path d={path({ type: 'LineString', coordinates: [[-180,0],[-90,0],[0,0],[90,0],[180,0]] }) ?? ''}
      stroke={modern ? 'var(--text)' : '#ffcc84'} strokeWidth="2" fill="none" strokeDasharray="9 5"/>
    <circle cx="360" cy="330" r="297" fill={`url(#${id})`} />
    {labels.map(([p, name]) => {
      const q = spherePoint(turn, p)
      if (!q || (variant && Math.hypot(q[0]-px,q[1]-py) < 80) || Math.hypot(q[0] - 360, q[1] - 330) > (name.length > 10 ? 230 : 270)) return null
      return <text key={name} x={q[0]} y={q[1]} className={modern ? 'wv-reference-label' : ['Cipangu','Oceanus','Oceán','Kanáry','Canaries'].includes(name) ? 'wv-water-label' : ''}>{name}</text>
    })}
    {variant && <g fill="none" stroke="#fff8d5" strokeWidth="2.5">
      <path d={path(parallel) ?? ''} stroke="#842c1d" strokeWidth="5" />
      <path d={path(parallel) ?? ''} strokeDasharray="9 5"/>
      <g transform={`translate(${px} ${py})`}>
        <circle r="19" stroke="#172e3b" strokeWidth="9"/><circle r="19" strokeWidth="4"/>
        <path d="M0 -34V-11 M0 11V34 M-34 0H-11 M11 0H34" stroke="#172e3b" strokeWidth="6"/>
        <path d="M0 -34V-11 M0 11V34 M-34 0H-11 M11 0H34" />
      </g>
    </g>}
  </>
})

function Mediterranean({ land, modern, step, lang }: {land: GeoJSON.Geometry} & Pick<MapProps, 'modern'|'step'|'lang'>) {
  const coast = useMemo(() => geoPath(medProjection(modern))(land) ?? '', [land, modern])
  const coords = ports(modern)
  const end = coords.at(-1)![0], west = coords[0][0]
  const [a, b] = [coords[step][0], coords[step + 1][0]]
  const longer = medX(stations.at(-1)!.lon)
  const ink = modern ? 'var(--text)' : '#392e25'
  const right = end + 77
  return <>
    <rect x="14" y="25" width={right - 14} height="397" className={modern ? 'wv-current-sea' : 'wv-sea'} />
    <path data-testid={modern ? 'wv-coast-now' : 'wv-coast-then'} d={coast} className={modern ? 'wv-current-land' : 'wv-land'}/>
    <rect x={a} y="25" width={b - a} height="397" fill={modern ? 'var(--focus)' : '#ffad38'} opacity=".24" />
    {coords.map(([x, y], i) => <g key={i}>
      <path d={`M${x} 25 V422`} stroke={ink} strokeWidth={i === step || i === step+1 ? 2.8 : 1.2} strokeDasharray="7 5" />
      <circle cx={x} cy={y} r={6} fill="#b73a23" stroke="white" strokeWidth="2"/>
      {[0, 1, 5, 6].includes(i) && <text className={modern ? 'wv-reference-label' : ''} x={x} y={i === 5 || i === 0 ? 154 : 294}>
        {modern ? ['Gibraltar','Cagliari','','','','Rhodos','İskenderun'][i] : stations[i].name}
      </text>}
    </g>)}
    {modern && <g className="wv-delta" fill="none" stroke="var(--copper)">
      <path d={`M${end} 67H${longer}V422`} strokeWidth="2" strokeDasharray="8 6"/>
      <text x="805" y="221" className="wv-reference-label">{lang === 'cs' ? '≈ 20,5°' : '≈ 20.5°'}</text>
      <path d={`M${end} 355H${longer} m-12 -9 l12 9 -12 9 M${end} 355 l12 -9 m-12 9 l12 9`} strokeWidth="3" />
    </g>}
    <path d={`M${west} 89 v-22 H${end} v22`} stroke={ink} strokeWidth="3" fill="none" />
    <text className={modern ? 'wv-reference-label' : ''} x={(west + end) / 2} y="76">{modern ? (lang === 'cs' ? '≈ 41,5°' : '≈ 41.5°') : '62°'}</text>
  </>
}

const Geography = memo(function Geography({data, work}: Pick<MapProps,'data'|'work'>) {
  const path = geoPath(referenceProjection(work.id))
  return <>
    <path d={path({ type: 'Sphere' }) ?? ''} className="wv-current-sea" />
    <path d={path(forProjection(data.land.geometry)) ?? ''} className="wv-current-land" />
    <path d={path(grid) ?? ''} stroke="var(--coast)" opacity=".55" fill="none" />
  </>
})

const Artwork = memo(function Artwork({ data, work, lang, modern, variant, step, turn }: Omit<MapProps, 'index'>) {
  const land = useMemo(() => work.id === 'behaim' && !modern ? oldLand
    : work.id === 'med' || work.id === 'behaim' ? forProjection(data.land.geometry) : null, [data.land, modern, work.id])
  if (work.id === 'behaim') return <Globe variant={variant} modern={modern} turn={turn} land={land!} lang={lang}/>
  if (work.id === 'med') return <Mediterranean land={land!} modern={modern} lang={lang} step={step} />
  if (modern) return <Geography data={data} work={work}/>
  return <HistoricalPlate id={work.id} lang={lang} step={step} variant={variant}/>
})

type Props = MapProps & {
  pair: boolean
  onTurn: (n: number) => void
  onSelect: (index: number) => void
  onReset: () => void
}

export function MapPane(props: Props) {
  const { data, work, lang, modern, index, pair, turn, step, variant, onSelect, onTurn, onReset } = props
  const globe = work.id === 'behaim', med = work.id === 'med', cs = lang === 'cs'
  const size = modern && !globe && !med ? REFERENCE_SIZE : work.size
  const [w, h] = size
  const points = positions(props)
  const detail = work.details[index], selected = points[index]
  // Some inner seas are only a few drawing units wide. Keep one pin on
  // the centre when they overlap. All three details remain in the text controls.
  const denseRings = work.id === 'purana' && points[1] && Math.hypot(points[1][0]-320, points[1][1]-320) < 100
  const probe = globe && variant
  const [view, setView] = useState<Camera>(overview)
  const [markers, setMarkers] = useState(true)
  const drag = useRef<{ id: number; x: number; y: number; view: Camera; turn: number }>()
  const moving = view.k > 1 || globe
  const start = (e: PointerEvent<HTMLDivElement>) => {
    if (!moving || e.button !== 0 || !e.isPrimary || (e.target as Element).closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view, turn }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const dx = (e.clientX - d.x) / e.currentTarget.clientWidth, dy = (e.clientY - d.y) / e.currentTarget.clientHeight
    if (globe && (variant || d.view.k === 1)) onTurn(d.turn - dx * 180)
    else setView(camera(d.view.k, d.view.x - dx / d.view.k, d.view.y - dy / d.view.k))
  }
  const zoom = (factor: number) => setView(c => probe ? focusPin(c.k * factor, spherePoint(turn, [turn,probeLatitude]), size) : c.k === 1
    ? focusPin(factor, selected, size) : camera(c.k * factor, c.x, c.y))
  const reset = () => { setView(overview); if (globe) onReset() }
  const x = w * (view.x - .5 / view.k), y = h * (view.y - .5 / view.k)
  const here = modern ? (cs ? 'Dnes' : 'Today') : work.date[lang]
  const alt = modern ? detail.comparison[lang] : variant ? ({
    tripartite: cs ? 'Sever nahoře, Asie vpravo.' : 'North up, Asia to the right.',
    bamum: cs ? 'Sever nahoře, východ slunce vpravo.' : 'North up, sunrise on the right.',
    strabo: cs ? 'Osy bez pláště.' : 'Axes without the cloak.',
    yuji: cs ? 'Řeky bez sítě.' : 'Rivers without the grid.',
    mattang: cs ? 'Zvýrazněná dvojice prutů.' : 'One pair of sticks highlighted.',
    catawba: cs ? 'Značky obcí bez spojů.' : 'Settlement signs without links.',
    babylon: cs ? 'Vodní prstenec bez domyšlených cípů.' : 'Water ring without proposed wedges.',
    idrisi: cs ? 'Schéma otočené severem vzhůru. Afrika je dole.' : 'Diagram rotated north up. Africa is at the bottom.',
    tupaia: cs ? 'Ostrovy bez domyšlených směrů.' : 'Island positions without the proposed bearings.',
    cheonhado: cs ? 'Pouze střed s Čínou, Koreou a Japonskem.' : 'The centre with China, Korea and Japan in isolation.',
    mendoza: cs ? 'Pouze modrý rám a kříž.' : 'Blue frame and X in isolation.',
  } as Partial<Record<typeof work.id,string>>)[work.id] ?? work.description[lang] : work.description[lang]
  const active = selected && screenPoint(selected, size, view)
  const target = detail.target
  const caption = modern
    ? (med ? (cs ? 'Dnešní délky' : 'Modern longitudes') : globe ? (cs ? 'Dnešní glóbus' : 'Modern globe') : 'Equal Earth')
    : (work.id === 'tripartite' && variant ? (cs ? 'Otočeno o 90°' : 'Turned 90°')
        : (work.id === 'idrisi' || work.id === 'bamum') && variant ? (cs ? 'Otočeno o 180°' : 'Turned 180°') : work.orientation[lang])
  const samples = useMemo(() => probe && sampleGlobes(data.land, turn), [data.land, probe, turn])
  const landHere = samples && (modern ? samples.today : samples.sketch)
  const offscreen = globe && !selected && (!modern || !!target)
  return <figure className="wv-figure" data-side={modern ? 'now' : 'then'} aria-label={here}>
    <figcaption className="wv-caption"><b>{here}</b>
      {probe ? <span className="wv-sample" data-testid={modern ? 'wv-sample-now' : 'wv-sample-then'}
        data-land={!!landHere}>{landHere ? (cs ? 'Pevnina' : 'Land') : (cs ? 'Voda' : 'Water')}</span>
        : <span>{caption}</span>}
    </figcaption>
    <div className="wv-frame">
      <div className="wv-sheet" style={{ '--ratio': w/h } as CSSProperties}
        data-zoom={view.k} data-move={moving} data-globe={globe && (variant || view.k === 1)}
        role="group" tabIndex={0} aria-label={cs ? 'Výřez mapy. Plus a minus mění zvětšení, šipky posouvají, Home obnoví celek.' : 'Map viewport. Plus and minus zoom, arrows move, Home resets.'}
        onKeyDown={e => {
          if (e.currentTarget !== e.target) return
          const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
          const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
          if (e.key === '+' || e.key === '=') zoom(2)
          else if (e.key === '-') zoom(.5)
          else if (e.key === 'Home') reset()
          else if ((dx || dy) && view.k > 1 && !probe) setView(camera(view.k, view.x + dx*.2/view.k, view.y + dy*.2/view.k))
          else if (dx && globe) onTurn(turn + dx*15)
          else return
          e.preventDefault()
        }}
        onPointerDown={start} onPointerMove={move} onLostPointerCapture={() => { drag.current = undefined }}>
        <svg data-testid={modern && pair ? 'wv-reference' : 'wv-map'} className="wv-plate" role="img"
          viewBox={`${x} ${y} ${w/view.k} ${h/view.k}`} aria-label={here + ' · ' + alt}>
          <title>{alt}</title>
          <Artwork {...{work, data, lang, modern, turn, step, variant}}/>
        </svg>
        {!probe && markers && !modern && points.map((p, i) => {
          if (!p || (denseRings && i === (index === 1 ? 0 : 1))) return null
          const [left, top] = screenPoint(p, size, view)
          if (left < 0 || top < 0 || left > 100 || top > 100) return null
          return <button type="button" className="wv-pin" key={i} aria-pressed={i === index}
            style={{ left: left + '%', top: top + '%', zIndex: i === index ? 2 : 1 }}
            aria-label={`${i+1} · ${work.details[i].label[lang]}`} title={work.details[i].label[lang]} onClick={() => onSelect(i)}>
            <span>{i+1}</span>
          </button>
        })}
        {!probe && markers && modern && active && target && <span className="wv-target" data-testid="wv-target" data-disputed={!!target.disputed}
          style={{ left: active[0]+'%', top: active[1]+'%' }} aria-hidden="true">{target.disputed ? '?' : index + 1}</span>}
      </div>
    </div>
    <div className="wv-nav" role="group" aria-label={(cs ? 'Výřez · ' : 'Viewport · ') + here}>
      <button type="button" aria-label={cs ? 'Oddálit' : 'Zoom out'} disabled={view.k === 1} onClick={() => zoom(.5)}>−</button>
      <button type="button" aria-label={cs ? 'Přiblížit' : 'Zoom in'} disabled={view.k === 6} onClick={() => zoom(2)}>+</button>
      <button type="button" className="wv-reset" onClick={reset}>{cs ? 'Celek' : 'Reset'}</button>
      {probe ? <span>{cs ? 'Pokus · 25° s. š.' : 'Experiment · 25° N'}</span>
        : offscreen ? <button type="button" className="wv-locate" onClick={() => { setView(overview); onTurn(modern ? 138 : historicalPins[index][0]) }}>
        {cs ? 'Na odvrácené straně ↻' : 'On far side ↻'}</button>
        : modern ? <span>{target ? target.name[lang] + (target.disputed ? ' ?' : '') : (cs ? 'Bez protějšku' : 'No direct match')}</span>
        : <button type="button" className="wv-reset" data-testid="wv-pins" aria-pressed={markers}
            onClick={() => setMarkers(!markers)}>{cs ? 'Body' : 'Pins'}</button>}
    </div>
  </figure>
}
