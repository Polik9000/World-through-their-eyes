import { useId, useRef, useState } from 'react'
import { witnesses } from '../../data/worldviews'
import { initialMeridian } from '../../data/behaim'
import { makeT, type Lang } from '../i18n'
import type { Loaded } from '../lib/data'
import type { Observer } from '../lib/local'
import type { AppState } from '../lib/urlstate'
import { formatPos, type FigurePos } from '../lib/figure'
import { formatYear } from '../lib/years'
import { pickWitness, SEARCH_KM, type PlateId, type Witness } from '../lib/worldview'
import { lands, legDetail, seas, stations } from '../lib/worldviewGeometry'
import { recommendWorldview, type Suggestion } from '../lib/worldviewContext'
import { ObserverControls, WorldviewRelations } from './WorldviewRelations'
import { MapPane } from './WorldviewMaps'
import '../worldview.css'

interface Props {
  data: Loaded
  lang: Lang
  state: AppState
  author: string | null
  name: string
  observer: Observer | null
  onChange: (p: Partial<AppState>) => void
  onInspect?: (featureId:string) => void
  onVisit: (pos: FigurePos, year: number) => void
}
type Selection = { suggestion?: Suggestion; work: Witness; select: (id: PlateId, index?: number, openWork?: boolean) => void }
type Layer = 'historical' | 'modern' | 'pair'

function Context({ state, author:propsAuthor, name, lang, observer, onChange, onVisit, match, work, select, suggestion }: Props & Selection & { match?: Witness }) {
  const cs = lang === 'cs', t = makeT(lang), key = work.contextKey
  const visitor = state.figure
  const from = visitor && !propsAuthor ? (observer?.zone.name[lang] ?? formatPos(visitor)) : name
  const same = match?.id === work.id
  const related = suggestion?.work === work
  return <details className="wv-context" data-testid="wv-context" data-match={match?.id ?? 'none'}>
    <summary>
      <span>{from} · {formatYear(state.year)}{visitor && ' · ' + t(`fgRole_${state.role}`)}</span>
      <small>{same ? (cs ? 'Shoda v katalogu. Přístup k dílu neznáme.' : 'Catalogue match. Access is unknown.')
        : related ? (cs ? 'Historická analogie. Přístup k předloze neznáme.' : 'Historical comparison. Access is unknown.')
        : suggestion ? (cs ? 'K atlasu se váže jiná předloha.' : 'Another work relates to the atlas.')
          : (cs ? 'Pro tuto volbu chybí předloha. Ukazujeme příklad.' : 'No matching work. Showing an example.')}</small>
    </summary>
    {visitor && propsAuthor && <p>{cs ? 'Počty níže patří panáčkovi i při ručně zvolené perspektivě.' : 'Counts below refer to the figure even when a perspective is pinned.'}</p>}
    {visitor && !propsAuthor && <ObserverControls {...{lang,state,onChange}}/>}
    {visitor && observer && <p data-testid="wv-counts">{cs
      ? `Atlas znalostí pro tuto roli uvádí ${observer.counts.documented} doložených položek a ${observer.counts.inferred} odhadů.`
      : `The atlas lists ${observer.counts.documented} documented entries and ${observer.counts.inferred} estimates for this role.`}</p>}
    {visitor && !observer && <p>{cs ? 'Atlas zde nemá místní perspektivu.' : 'The atlas has no local perspective here.'}</p>}
    <p>{cs
      ? `Hledáme dílo podle roku a autora nebo místa (do ${SEARCH_KM} km od bodu v katalogu). Shoda nedokládá, že panáček dílo viděl. Role ani odhad šíření znalostí neurčují tvar mapy.`
      : `Search uses a date and a named author or location (within ${SEARCH_KM} km of a catalogue point). A match cannot establish who saw a work. Role and estimated transmission never set its geometry.`}</p>
    <p>{cs ? 'Analogie vybíráme zvlášť podle prostředí a období. Přesná data používáme jen pro vyhledání. Žádné dílo nepřidává panáčkovi znalosti.' :
      'Analogies are selected separately by setting and period. Exact dates are search anchors. No work adds knowledge to the figure.'}</p>
    {suggestion && !related && <button type="button" onClick={() => select(suggestion.work.id, 0, true)}>{suggestion.work.name[lang]} · {suggestion.work.date[lang]} →</button>}
    {key && <button type="button" data-testid="wv-visit"
      onClick={() => onVisit({ lon:key.site[0], lat:key.site[1] }, work.orderYear)}>
      {cs ? 'Přesunout panáčka do atlasu' : 'Move figure to atlas'} · {key.name[lang]}, {formatYear(work.orderYear)} →</button>}
  </details>
}

const pairs: Partial<Record<PlateId, [PlateId, number, string, string]>> = {
  strabo: ['med', 0, 'Another Mediterranean axis', 'Jiná osa Středomoří'],
  tripartite: ['behaim', 0, 'See a later globe', 'Prozkoumej pozdější glóbus'],
  yuji: ['kangnido', 1, 'Which places stand out?', 'Která místa vynikají?'],
  catawba: ['bamum', 0, 'Another centre of power', 'Jiné centrum moci'],
  bamum: ['catawba', 0, 'Another diplomatic map', 'Jiná diplomatická mapa'],
  mattang: ['tupaia', 0, 'Islands with names', 'Ostrovy se jmény'],
  idrisi: ['ptolemy', 0, 'Where did the outlet go?', 'Kam se ztratil průchod?'],
  ptolemy: ['idrisi', 1, 'Find an open ocean', 'Najdi otevřený oceán'],
  kangnido: ['cheonhado', 1, 'Korea in a later atlas', 'Korea v pozdějším atlasu'],
  cheonhado: ['kangnido', 1, 'See where Japan moved', 'Kam se posunulo Japonsko?'],
  purana: ['babylon', 1, 'Another sea around the world', 'Jiné moře kolem světa'],
  babylon: ['purana', 1, 'What if there are seven seas?', 'Co když je moří sedm?'],
  med: ['ptolemy', 0, 'Read the later woodcut', 'Prozkoumej pozdější dřevořez'],
  behaim: ['mendoza', 0, 'A view from Mexico', 'Pohled z Mexika'],
  mendoza: ['behaim', 0, 'A globe without the Americas', 'Glóbus bez Ameriky'],
  tupaia: ['idrisi', 0, 'Another way to orient a map', 'Jiná orientace mapy'],
}

const alternates: Partial<Record<PlateId, [string,string]>> = {
  strabo: ['Hide the cloak', 'Skrýt plášť'],
  tripartite: ['Turn north up', 'Otočit severem nahoru'],
  yuji: ['Hide the grid', 'Skrýt síť'],
  catawba: ['Hide links', 'Skrýt spoje'],
  bamum: ['Turn north up', 'Otočit severem nahoru'],
  mattang: ['Highlight one pair', 'Zvýraznit jednu dvojici'],
  idrisi: ['Turn north up', 'Otočit severem nahoru'],
  tupaia: ['Hide proposed bearings', 'Skrýt hypotetické směry'],
  purana: ['Double widths', 'Zdvojnásobit šířky'],
  babylon: ['Hide conjectural wedges', 'Skrýt domyšlené cípy'],
  cheonhado: ['Isolate the centre', 'Izolovat střed'],
  mendoza: ['Show only the water frame and X', 'Jen vodní rám a kříž'],
}

const meridian = (n: number) => ((Math.round(n) + 540) % 360 + 360) % 360 - 180

function Study(props: Props & Selection & { layer: Layer; match?: Witness }) {
  const { data, lang, state, layer, onChange, work, select } = props
  const cs = lang === 'cs'
  const sources = useId()
  const bibliography = useRef<HTMLDetailsElement>(null)
  const openSources = () => {
    const list = bibliography.current
    if (!list) return
    list.open = true
    list.querySelector('summary')?.focus({preventScroll:true})
    list.scrollIntoView({block:'nearest'})
  }
  const index = state.detailIndex ?? 0
  const detail = work.details[index], id = work.id
  const probe = id === 'behaim' && !!state.alternatePlate && layer === 'pair'
  const [turn, setTurn] = useState(probe ? -104 : [initialMeridian,-154,-58][index])
  const globe = id === 'behaim', med = id === 'med', purana = id === 'purana'
  const step = med ? Math.min(5, state.plateStep ?? [0,2,5][index]) : purana ? state.plateStep ?? 5 : 0
  const variant = probe || (!!state.alternatePlate && !!alternates[id])
  const pair = layer === 'pair', original = layer !== 'modern'
  const next = pairs[id]
  const label = {
    depiction: cs ? 'Na předloze' : 'On the work',
    text: cs ? 'V textu' : 'In the text',
    interpretation: cs ? 'Výklad' : 'Interpretation',
    contested: cs ? 'Sporný výklad' : 'Contested reading',
  }[detail.evidence]
  const drawing = {
    synthesis: cs ? 'Rekonstrukce z více zdrojů' : 'Multi-source reconstruction',
    estimate: cs ? 'Odhad polohy' : 'Estimated position',
    speculation: cs ? 'Spekulativní kresba' : 'Conjectural drawing',
    scheme: cs ? 'Schéma díla' : 'Work schematic',
    experiment: cs ? 'Experiment s dnešním pobřežím' : 'Modern coast experiment',
    text: cs ? 'Rekonstrukce z textu' : 'Reconstruction from a text',
  }[purana && variant ? 'speculation' : detail.drawing ?? work.method]
  const guides: Partial<Record<PlateId, string>> = {
    babylon: cs ? 'Osm čárkovaných cípů je domyšlených.' : 'Eight dashed wedges are conjectural.',
    tupaia: cs ? 'Čárkované směry jsou sporným výkladem.' : 'Dashed bearings are a contested reading.',
    purana: variant ? (cs ? 'Domyšlené šířky 1, 2, 4 … 64.' : 'Conjectural widths 1, 2, 4 … 64.') : (cs ? 'Pro přehled kreslíme stejné šířky.' : 'Widths equalised for legibility.'),
    med: cs ? 'Délky v textu, šířky dnešní.' : 'Textual longitudes, modern latitudes.',
    behaim: cs ? 'Schematické břehy a rozestupy.' : 'Approximate coasts and spacing.',
  }
  const guide = guides[id]
  const changeDetail = (i: number) => {
    if (globe) setTurn([initialMeridian,-154,-58][i])
    onChange({ detailIndex:i, ...(globe ? {alternatePlate:false} : {}), ...(med ? {plateStep:undefined} : {}),
      ...((id === 'mendoza' && i !== 1 || (id === 'babylon' || id === 'cheonhado') && i === 2) ? {alternatePlate:false} : {}) })
  }
  const both = { work, data, lang, index, pair, turn, variant, step, onSelect:changeDetail,
    onTurn:(n: number) => setTurn(meridian(n)), onReset:() => setTurn(probe ? -104 : initialMeridian) }
  const viewportKey = [index, variant, step].join('-')
  const prompt = cs ? 'Co hledat' : 'What to find'
  const modernLabel = detail.target?.name[lang] ?? (cs ? 'Bez přímého protějšku' : 'No direct match')
  const fmt = (n: number) => Intl.NumberFormat(cs ? 'cs' : 'en', { maximumFractionDigits:2 }).format(n) + '°'
  return <>
    <div className="wv-canvas">
      <div className="wv-gap" role="note" data-testid="wv-fit" data-kind={props.suggestion?.work===work ? props.suggestion.kind : 'separate'}>
        {props.suggestion?.work===work ? <>
          <b>{formatYear(state.year)} · {{
            work: cs ? 'Shoda s dílem' : 'Catalogue match',
            tradition: cs ? 'Tradice pro srovnání' : 'Tradition for comparison',
            analogy: cs ? 'Historická analogie' : 'Historical analogy',
          }[props.suggestion.kind]}</b> · {props.suggestion.reason[lang]}
        </> : (cs ? 'Samostatná ukázka. Pro tuto perspektivu a rok nemáme doklad o této představě.'
          : 'Separate example. We lack evidence of this view for the selected perspective and year.')}
        {state.figure && !props.author && props.observer &&
          <button type="button" data-testid="wv-show-relations" onClick={()=>onChange({witness:'relations',detailIndex:0,alternatePlate:false,plateStep:undefined,pairedView:false,modernView:false})}>
            {cs?'Vazby panáčka':'Figure’s links'} →</button>}
      </div>
      <div className="wv-maps" data-pair={pair} data-wide={med}>
        {original && <MapPane key={'old'+viewportKey} {...both} modern={false} />}
        {layer !== 'historical' && <MapPane key={'now'+viewportKey} {...both} modern />}
      </div>
      {(globe || med || (original && alternates[id])) && <div className="wv-instrument">
        {globe && <>
          <button type="button" aria-label={cs ? 'Otočit k západu' : 'Turn west'} onClick={() => both.onTurn(turn - 30)}>←</button>
          <label>{cs ? 'Otáčení' : 'Turn'}
            <input data-testid="wv-turn" type="range" min={-180} max={179} value={turn} onChange={e => both.onTurn(+e.target.value)}/>
          </label>
          <button type="button" aria-label={cs ? 'Otočit k východu' : 'Turn east'} onClick={() => both.onTurn(turn + 30)}>→</button>
          <button type="button" aria-pressed={probe} data-testid="wv-probe" onClick={()=>{
            setTurn(probe ? initialMeridian : -104)
            onChange({witness:id, pairedView:true, modernView:false, detailIndex:0, alternatePlate:!probe})
          }}>{probe ? (cs ? 'Zpět k bodům' : 'Back to pins') : (cs ? 'Země, či voda?' : 'Land or water?')}</button>
        </>}
        {med && <><select data-testid="wv-interval" aria-label={cs ? 'Úsek' : 'Interval'} value={step}
          onChange={e => onChange({plateStep:+e.target.value,detailIndex:legDetail(+e.target.value)})}>
          {stations.slice(1).map((s, i) => <option key={s.name} value={i}>{stations[i].name} – {s.name}</option>)}
        </select>
          <output>Text {fmt(stations[step + 1].delta)} · {cs ? 'dnes' : 'today'} ≈ {fmt(stations[step+1].lon - stations[step].lon)}</output>
        </>}
        {original && purana && <select data-testid="wv-ring" aria-label={cs ? 'Země a moře' : 'Land and sea'}
          value={step} onChange={e=>onChange({plateStep:+e.target.value,detailIndex:1})}>
          {lands.map((land, i) => <option key={land} value={i}>{i+1} · {land} · {seas[lang][i]}</option>)}
        </select>}
        {original && alternates[id] && <button type="button" data-testid="wv-alternate" aria-pressed={variant}
          onClick={() => onChange({alternatePlate:!variant})}>{variant ? '✓ ' : ''}{alternates[id]![cs ? 1 : 0]}</button>}
      </div>}
      {probe && <div className="wv-probe" role="status">{cs
        ? 'Pokus na obou kresbách. Posuň jezdec o kousek doprava a sleduj mířidla. Shoda souřadnic je domyšlená.'
        : 'An experiment on both drawings. Nudge the slider right and watch the crosshairs. Alignment is conjectural.'}</div>}
      <div className="wv-credit">
        {original && <span>{work.method === 'experiment' ? (cs ? 'Výpočetní pokus' : 'Calculated experiment') : (cs ? 'Bez měřítka' : 'Not to scale')}
          {guide && (!(id === 'babylon' || id === 'tupaia') || !variant) && ' · '+guide}</span>}
        {(!original || pair || med) && <span>Natural Earth{work.id === 'babylon' && detail.target && ' · Pleiades'}</span>}
      </div>
    </div>
    <aside className="wv-notes" aria-label={prompt}>
      <div className="wv-heading">
        <p className="drawing-method">{{
          scheme: cs ? 'Schematická rekonstrukce' : 'Schematic reconstruction',
          synthesis: cs ? 'Syntéza více podkladů' : 'Synthesis of sources',
          experiment: cs ? 'Výpočetní experiment' : 'Computational experiment',
          text: cs ? 'Rekonstrukce podle textu' : 'Reconstructed from a text',
        }[work.method]}{detail.drawing==='speculation' && (cs?' · Hypotetická kresba':' · Conjectural drawing')}</p>
        <h2>{work.title[lang]}</h2>
        <p>{work.context[lang]}</p>
      </div>
      <div className="wv-choices" role="group" aria-label={prompt}>
        {work.details.map((d,i) => <button key={i} type="button" data-testid={'wv-point-' + (i + 1)}
          aria-pressed={i === index} onClick={() => changeDetail(i)}><span>{i + 1}</span>{d.label[lang]}</button>)}
      </div>
      <div className="wv-reading" data-testid="wv-reading" aria-live="polite" aria-atomic="true">
        {original && <><strong>{label} · {drawing}</strong>
          <p>{detail.reading[lang]} <button type="button" className="wv-cite"
            aria-label={(cs ? 'Zobrazit prameny ' : 'Show sources ') + detail.refs.join(', ')}
            aria-controls={sources} onClick={openSources}>[{detail.refs.join(', ')}]</button></p></>}
        {layer !== 'historical' && <><strong>{cs ? 'Dnes' : 'Today'} · {modernLabel}{detail.target?.disputed ? ' ?' : ''}</strong>
          <p>{detail.comparison[lang]}</p></>}
      </div>
      <Context {...props}/>
      <details ref={bibliography} id={sources} data-testid="wv-sources" className="wv-sources">
        <summary>{cs ? 'Prameny a výklad' : 'Sources and reading'} ({work.sources.length})</summary>
        <ol>
          {work.sources.map(s => <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a>
            <small>{s.locator}</small>
          </li>)}
        </ol>
      </details>
      <p className="wv-limit">{!cs
        ? 'Each date selects a work. It cannot tell us what an entire society believed. An omission does not prove ignorance.'
        : 'Každé datum vybírá jedno dílo. Neznáme z něj představu celé společnosti. Vynechání místa nedokládá jeho neznalost.'}</p>
      {next && <button className="wv-next" type="button" data-testid="wv-related" onClick={() => select(next[0], next[1], true)}>
        {next[cs ? 3 : 2]} → <small>{pickWitness(witnesses, next[0]).name[lang]}</small></button>}
    </aside>
  </>
}

export default function Worldview(props: Props) {
  const { lang, state, onChange, author } = props
  const cs = lang === 'cs'
  const suggestion = recommendWorldview(witnesses, {...state, author}, props.observer)
  const match = suggestion?.kind==='work' ? suggestion.work : undefined
  const relations = state.witness==='relations' || (!state.witness && !suggestion)
  const work = pickWitness(witnesses, state.witness ?? suggestion?.work.id ?? null)
  const n = relations ? -1 : witnesses.indexOf(work)
  const root = useRef<HTMLElement>(null)
  const layer: Layer = state.pairedView ? 'pair' : state.modernView ? 'modern' : 'historical'
  const select = (witness: PlateId, detailIndex = 0, openWork = false) => {
    onChange({witness, detailIndex, alternatePlate:false, plateStep:undefined, ...(openWork ? {modernView:false} : {})})
    if (root.current) root.current.scrollTop = 0
  }
  const date = cs ? 'Období a předloha' : 'Period and work'
  const layers = [['historical',cs ? 'Předloha' : 'Historical'], ['pair',cs ? 'Porovnat' : 'Compare'], ['modern',cs ? 'Dnes' : 'Today']] as const
  return <section ref={root} className="wv" aria-label={cs ? 'Historické představy o světě' : 'Historical Worldview'}
    data-testid="worldview" data-witness={relations?'relations':work.id} data-layer={relations?'relations':layer}>
    <div className="wv-header">
      <span className="wv-kicker" data-testid="wv-scope">{cs ? 'Rekonstrukce vybrané mapy a souvislosti' : 'Map reconstruction and context'} · Beta</span>
      <div className="wv-picker">
        <button type="button" disabled={n<=0} aria-label={cs ? 'Starší dílo' : 'Earlier work'}
          onClick={() => select(witnesses[n - 1].id)}>‹</button>
        <select data-testid="wv-select" aria-label={date} value={relations?'relations':work.id} onChange={e => {
          if (e.target.value==='relations') onChange({witness:'relations',detailIndex:0,plateStep:undefined,alternatePlate:false,pairedView:false,modernView:false})
          else select(e.target.value as PlateId)
        }}>
          <option value="relations">{cs?'Vazby panáčka':'Figure’s links'}</option>
          {witnesses.map(w => <option key={w.id} value={w.id}>{w.name[lang]} · {w.date[lang]}</option>)}
        </select>
        <button type="button" disabled={n === witnesses.length - 1} aria-label={cs ? 'Pozdější dílo' : 'Later work'}
          onClick={() => select(witnesses[n + 1].id)}>›</button>
      </div>
      {!relations && <div className="wv-layers" role="group" aria-label={cs ? 'Porovnat s dneškem' : 'Compare with today'}>
        {layers.map(([l, label]) => <button key={l} type="button" data-testid={'wv-'+l} aria-pressed={layer === l}
          onClick={() => onChange({ witness:work.id, ...(work.id === 'behaim' && l !== 'pair' ? {alternatePlate:false} : {}), modernView:l === 'modern', pairedView:l === 'pair' })}>{label}</button>)}
      </div>}
    </div>
    {!relations && state.witness && state.witness !== work.id && <p className="wv-invalid" role="status">{cs ? 'Tuto předlohu nemáme. Ukazujeme Behaimův glóbus.' : 'Unknown work. Showing the Behaim globe.'}</p>}
    {relations ? <WorldviewRelations {...props} suggestion={suggestion} key={[state.year,state.role,state.evidence,state.figure?.lon,state.figure?.lat].join('/')}/>
      : <Study key={work.id} {...props} work={work} match={match} suggestion={suggestion} layer={layer} select={select}/>}
    {!relations && <div className="wv-time" role="group" aria-label={cs ? 'Pořadí děl' : 'Works in chronological order'}>
      {witnesses.map((w, i) => <button key={w.id} type="button" aria-pressed={i === n} onClick={() => select(w.id)}
        aria-label={w.name[lang] + ' · ' + w.date[lang]} title={w.name[lang] + ' · ' + w.date[lang]}>{w.date[lang]}</button>)}
      <label>{cs ? 'Dílo' : 'Work'} {n+1}/{witnesses.length}
        <input type="range" data-testid="wv-time" min="0" max={witnesses.length-1} step="1" value={n}
          aria-valuetext={work.name[lang]+' · '+work.date[lang]} onChange={e => select(witnesses[+e.target.value].id)} />
      </label>
    </div>}
  </section>
}
