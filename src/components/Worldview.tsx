import { useId, useMemo, useState, type CSSProperties } from 'react'
import { geoGraticule10, geoPath } from 'd3-geo'
import { witnesses } from '../../data/worldviews'
import type { Lang } from '../i18n'
import type { Loaded } from '../lib/data'
import { modernPoint, pickWitness, REFERENCE_SIZE, referenceProjection, type Detail, type Witness } from '../lib/worldview'
import { forProjection } from './World'
import { HistoricalPlate } from './WorldviewPlates'
import '../worldview.css'

type Props = {
  data: Loaded
  lang: Lang
  witness: string | null
  modern: boolean
  onChange: (id: string, modern: boolean) => void
}

function ReferenceMap({ data, work, current, lang }: {
  data: Loaded; work: Witness; current: Detail; lang: Lang
}) {
  const projection = useMemo(() => referenceProjection(work.id), [work.id])
  const base = useMemo(() => {
    const path = geoPath(projection)
    return <>
      <path d={path({ type: 'Sphere' }) ?? ''} fill="var(--ocean)" stroke="var(--map-line)" />
      <path d={path(forProjection(data.land.geometry)) ?? ''} fill="var(--land)" stroke="var(--coast)" strokeWidth=".8" />
      <path d={path(geoGraticule10()) ?? ''} stroke="var(--map-line)" strokeWidth=".7" opacity=".6" fill="none" />
    </>
  }, [data.land, projection])
  const point = modernPoint(current, data.geometry)
  const pin = point && projection(point)
  const label = current.target?.name[lang]
  const left = !!pin && pin[0] > 685
  return <>
    {base}
    {pin && <g transform={`translate(${pin[0]} ${pin[1]})`}>
      <circle r={17} fill="none" stroke="var(--focus)" strokeWidth="2.5" strokeDasharray={current.target?.disputed ? '5 4' : undefined} />
      <circle r={5} fill="var(--accent)" stroke="var(--bg)" strokeWidth={2} />
      <path d={left ? 'M-12 -12 L-36 -36 H-57' : 'M12 -12 L36 -36 H57'} stroke="var(--text)" fill="none" strokeWidth="2" />
      <text className="wv-reference-label" x={left ? -64 : 64} y={-27} textAnchor={left ? 'end' : 'start'}>
        {label}{current.target?.disputed ? ' ?' : ''}
      </text>
    </g>}
  </>
}

function Sheet({ data, lang, modern, work }: Pick<Props, 'data' | 'lang' | 'modern'> & { work: Witness }) {
  // Remount for a different document. Comparing maps deliberately keeps the selected question.
  const [index, setIndex] = useState(0)
  const detail = work.details[index]
  const cs = lang === 'cs'
  const [width, height] = modern ? REFERENCE_SIZE : work.size
  const insight = {
    depiction: cs ? 'Na předloze' : 'On the map',
    interpretation: cs ? 'Odborný výklad' : 'Interpretation',
    contested: cs ? 'Sporný výklad' : 'Contested reading',
  }[detail.evidence]
  const group = cs ? 'Co na mapě hledat' : 'What to look for'
  const modernLabel = detail.target?.name[lang] ?? (cs ? 'Bez přímého protějšku' : 'No direct match')
  const sources = useId()
  const description = modern ? modernLabel + '. ' + detail.comparison[lang] : work.description[lang]
  return <>
    <figure className="wv-figure">
      <div className="wv-frame">
        <div className="wv-sheet" style={{ '--ratio': width / height } as CSSProperties}>
          <svg data-testid="wv-map" className="wv-plate" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={description}>
            <title>{description}</title>
            {modern ? <ReferenceMap data={data} work={work} current={detail} lang={lang} />
              : <HistoricalPlate id={work.id} lang={lang} />}
          </svg>
          {!modern && work.details.map((d, i) =>
            <button type="button" className="wv-pin" key={i} aria-pressed={i === index}
              style={{ left: d.pin[0] / width * 100 + '%', top: d.pin[1] / height * 100 + '%' }}
              aria-label={`${i + 1} · ${d.label[lang]}`} title={d.label[lang]} onClick={() => setIndex(i)}>
              <span>{i + 1}</span>
            </button>)}
        </div>
      </div>
      <figcaption className="wv-caption">
        {modern ? <>
          <span>{cs ? 'Dnešní pobřeží · sever nahoře' : 'Modern coastlines · north up'}</span>
          <span>Equal Earth · Natural Earth{work.id === 'babylon' && detail.target && ' · Pleiades'}</span>
        </> : <>
          <span>{cs ? 'Vlastní schéma bez měřítka' : 'Our schematic · not to scale'}</span>
          <span>{work.orientation[lang]}</span>
        </>}
      </figcaption>
    </figure>
    <aside className="wv-notes" aria-label={group}>
      <div className="wv-heading">
        <h2>{work.title[lang]}</h2>
        <p>{work.context[lang]}</p>
      </div>
      <div className="wv-choices" role="group" aria-label={group}>
        {work.details.map((d,i) => <button key={i} type="button" data-testid={'wv-point-' + (i + 1)}
          aria-pressed={i === index} onClick={() => setIndex(i)}>
          <span>{i + 1}</span>{d.label[lang]}
        </button>)}
      </div>
      <div className="wv-reading" data-testid="wv-reading" aria-live="polite" aria-atomic="true">
        <strong>{modern ? modernLabel + (detail.target?.disputed ? ' ?' : '') : insight}</strong>
        <p>{modern ? detail.comparison[lang] : detail.reading[lang]} <sup aria-describedby={sources}>[{detail.refs.join(', ')}]</sup></p>
      </div>
      <details id={sources} data-testid="wv-sources" className="wv-sources">
        <summary>{cs ? 'Prameny a výklad' : 'Sources and reading'} ({work.sources.length})</summary>
        <ol>
          {work.sources.map((s, i) => <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a>
            <small>{s.locator}</small>
          </li>)}
        </ol>
      </details>
      <p className="wv-limit">{cs
        ? 'Každé datum vybírá konkrétní mapu. Schéma zachycuje vybrané rysy tohoto díla. Nelze z něj vyčíst, jak se měnily představy celé společnosti.'
        : 'Each date selects a specific map. The diagram highlights features of that work. It cannot show how an entire society’s worldview changed over time.'}</p>
    </aside>
  </>
}

export default function Worldview({ data, lang, witness, modern, onChange }: Props) {
  const work = pickWitness(witnesses, witness)
  const cs = lang === 'cs'
  const n = witnesses.indexOf(work)
  const date = cs ? 'Období a předloha' : 'Period and map'
  return <section className="wv" aria-label={cs ? 'Historické představy o světě' : 'Historical Worldview'}
    data-testid="worldview" data-witness={work.id} data-layer={modern ? 'modern' : 'historical'}>
    <div className="wv-header">
      <span className="wv-kicker" data-testid="wv-scope">{cs ? 'Rekonstrukce vybrané mapy' : 'Selected map reconstruction'} · Beta</span>
      <div className="wv-picker">
        <button type="button" disabled={!n} aria-label={cs ? 'Starší mapa' : 'Earlier map'}
          onClick={() => onChange(witnesses[n - 1].id, modern)}>‹</button>
        <select data-testid="wv-select" aria-label={date} value={work.id} onChange={e => onChange(e.target.value, modern)}>
          {witnesses.map(w => <option key={w.id} value={w.id}>{w.date[lang]} · {w.name[lang]}</option>)}
        </select>
        <button type="button" disabled={n === witnesses.length - 1} aria-label={cs ? 'Pozdější mapa' : 'Later map'}
          onClick={() => onChange(witnesses[n + 1].id, modern)}>›</button>
      </div>
      <div className="wv-layers" role="group" aria-label={cs ? 'Porovnat s dneškem' : 'Compare with today'}>
        <button type="button" data-testid="wv-historical" aria-pressed={!modern}
          onClick={() => onChange(work.id, false)}>{cs ? 'Historické schéma' : 'Historical diagram'}</button>
        <button type="button" data-testid="wv-modern" aria-pressed={modern}
          onClick={() => onChange(work.id, true)}>{cs ? 'Dnešní mapa' : 'Modern map'}</button>
      </div>
    </div>
    <Sheet key={work.id} work={work} data={data} lang={lang} modern={modern} />
  </section>
}
