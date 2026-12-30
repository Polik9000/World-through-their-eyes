import { useState } from 'react'
import { makeT, type Lang } from '../i18n'
import type { Loaded } from '../lib/data'
import { formatPos } from '../lib/figure'
import type { Observer } from '../lib/local'
import { knowledgeProfile } from '../lib/knowledgeProfile'
import { horizons } from '../lib/modern'
import { ROLES, type RoleId } from '../lib/roles'
import type { AppState } from '../lib/urlstate'
import { formatYear, MAX_YEAR, MIN_YEAR, parseYear } from '../lib/years'
import { linksByKind, relationEntries, relationKind, type Suggestion } from '../lib/worldviewContext'

interface Props {
  lang: Lang
  data: Loaded
  observer: Observer | null
  state: AppState
  author: string | null
  name: string
  suggestion?: Suggestion
  onChange: (p: Partial<AppState>) => void
  onInspect?: (id: string) => void
}

export function ObserverControls({lang,state,onChange}: Pick<Props,'lang'|'state'|'onChange'>) {
  const cs = lang === 'cs', t = makeT(lang)
  const [invalid, setInvalid] = useState(false)
  const reset = {witness:null, detailIndex:0, plateStep:undefined, alternatePlate:false, featureId:null, pairedView:false, modernView:false}
  return <form className="wv-local-controls" onSubmit={e=>{
    e.preventDefault()
    const year = parseYear(String(new FormData(e.currentTarget).get('year')))
    if (year == null || year < MIN_YEAR || year > MAX_YEAR) {setInvalid(true); return}
    setInvalid(false)
    onChange({...reset,year,...(state.linkDates ? {yearB:year} : {})})
  }}>
    <label>{cs ? 'Rok' : 'Year'}
      <input key={state.year} data-testid="wv-year" defaultValue={state.year} name="year" required
        aria-invalid={invalid} onChange={()=>setInvalid(false)} />
    </label>
    <button type="submit">{cs ? 'Najít' : 'Find'}</button>
    <label>{t('fgRole')}
      <select value={state.role} onChange={e => onChange({role:e.target.value as RoleId})} data-testid="wv-role">
        {ROLES.map(r => <option key={r} value={r}>{t(`fgRole_${r}`)}</option>)}
      </select>
    </label>
    {invalid && <span role="alert">{cs ? 'Zadej rok od −3000 do 2026 kromě nuly.' : 'Enter a year from −3000 to 2026, excluding zero.'}</span>}
  </form>
}

const layouts = [[], [[50,14]], [[50,14],[50,86]], [[50,14],[20,78],[80,78]],
  [[23,19],[77,19],[23,81],[77,81]], [[50,12],[18,33],[82,33],[24,80],[76,80]],
  [[23,14],[77,14],[17,50],[83,50],[23,86],[77,86]]]
const pageSize = 6

/** A graph of modelled access, with no geographic projection. Every node
 * comes from this exact observer, including the choice of evidence mode. */
export function WorldviewRelations({lang, data, observer, state, author, name, onChange, onInspect, suggestion}: Props) {
  const cs=lang==='cs', t=makeT(lang)
  const [selected,setSelected]=useState(0)
  const person=author ? null : observer
  const entries = relationEntries(person)
  const current = Math.min(selected, Math.max(0,entries.length-1))
  const start = current-current%pageSize
  const page = entries.slice(start,start+pageSize)
  const points=layouts[page.length]
  const focus=entries[current]
  const profile=knowledgeProfile(focus)
  const names = new Map([
    ...data.atlas.features.map(f=>[f.id,f.modernName] as const),
    ...[...data.settlement.areas,...horizons].map(a=>['area-'+a.id,a.name[lang]] as const),
  ])
  const title = (i: number) => entries[i].primary.claim.historicalName || names.get(entries[i].featureId) || entries[i].featureId
  const claim=focus?.primary.claim, basis=claim?.recon
  const from = person?.zone.name[lang] ?? (!author && state.figure ? formatPos(state.figure) : name)
  const reason=person?.horizon?.areas.find(a=>'area-'+a.id===focus?.featureId)?.reason[lang]
  const network=basis?.networkId && data.settlement.networks.find(n=>n.id===basis.networkId)?.name[lang]
  return <>
    <div className="wv-canvas wv-network" data-testid="wv-relations">
      <div className="wv-gap" role="note">{suggestion ? suggestion.reason[lang] :
        cs ? 'Pro tuto volbu nemáme vhodnou historickou mapu. O představě jednotlivce nevíme dost.' :
          'No suitable historical map for this selection. We lack evidence of an individual’s mental picture.'}</div>
      <h2>{from} · {formatYear(state.year)}</h2>
      {!author && state.figure && <ObserverControls {...{lang,state,onChange}}/>}
      {focus ? <>
        <div className="wv-orbit" role="group" aria-label={cs?'Možné vazby k místům':'Possible connections to places'}>
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            {points.map(([x,y],i)=><line key={i} x1="50" y1="50" x2={x} y2={y}
              stroke={start+i===current?'var(--accent)':'var(--muted)'} vectorEffect="non-scaling-stroke"
              strokeWidth={start+i===current?3:1.75} strokeDasharray={page[i].status==='documented'?undefined:'5 4'} />)}
          </svg>
          <strong>{t(`fgRole_${state.role}`)}</strong>
          {page.map((item,i)=><button type="button" key={item.featureId}
            className="wv-place" style={{left:points[i][0]+'%', top:points[i][1]+'%'}}
            data-testid="wv-place" data-feature={item.featureId} data-support={item.status}
            aria-pressed={start+i===current} onClick={()=>setSelected(start+i)}>
            <span>{title(start+i)}</span>
            <small>{linksByKind[relationKind(item)][lang]}</small>
          </button>)}
        </div>
        {entries.length>pageSize && <div className="wv-pages">
          <button type="button" aria-label={cs?'Předchozí místa':'Previous places'} disabled={!start} onClick={()=>setSelected(start-pageSize)}>‹</button>
          <span>{start+1}–{start+page.length} / {entries.length}</span>
          <button type="button" data-testid="wv-next-places" aria-label={cs?'Další místa':'Next places'}
            disabled={start+pageSize>=entries.length} onClick={()=>setSelected(start+pageSize)}>›</button>
        </div>}
        <div className="wv-credit">{cs?'Plná čára značí doklad pro skupinu, přerušovaná odhad. Směry a vzdálenosti nemají význam.'
          :'Solid lines show group evidence, dashed lines estimates. Direction and distance have no meaning.'}</div>
      </> : <div className="wv-absence" role="status" data-testid="wv-absence">
        <h3>{cs?'Chybějí podklady pro nákres':'Too little evidence for a diagram'}</h3>
        <p>{person ? (cs?'Schéma vyžaduje dvě místa, z toho aspoň jedno mimo pouhý odhad okolí domova.':'A diagram needs two places, including one beyond a home-area estimate.') :
          cs?'Pro schéma vazeb umísti panáčka na obydlené místo a zvol jeho místní perspektivu.':'For a relationship diagram, place the figure at an inhabited site and use its local perspective.'}</p>
        <p>{cs?'V nabídce nahoře můžeš prozkoumat jiná díla.':'Use the menu above to explore separate works.'}</p>
      </div>}
    </div>
    <aside className="wv-notes wv-relationship-notes" aria-label={cs?'Vazby a doklady':'Connections and evidence'}>
      <div className="wv-heading">
        <h2>{cs?'Schéma vazeb':'Relationship diagram'}</h2>
        <p>{cs?'Experimentální rekonstrukce možného přístupu ke zprávám. Rozložení jsme navrhli my. Čáry neukazují trasy ani hranice.'
          :'Experimental reconstruction of possible access to information. The layout is ours. Lines give no routes or boundaries.'}</p>
      </div>
      {focus && <div className="wv-reading" aria-live="polite" data-testid="wv-connection">
        <strong>{linksByKind[relationKind(focus)][lang]} · {t(`support${profile.support}`)}</strong>
        <h3>{title(current)}</h3>
        <p>{t(`scope${profile.scope}`)}</p>
        {reason ? <p>{reason}</p> : focus.status==='documented' ? <p>{claim.description}</p> :
          <p>{network || person?.recorded.get(focus.featureId)?.carrier.name[lang] || (basis?.memory && formatYear(basis.memory.lastYear)) ||
            (cs?'Vazbu odhadujeme pro tento rok, místo a roli. Přístup jednotlivce neznáme.':'This link is estimated for this year, place and role. Individual access is unknown.')}</p>}
        {onInspect && <button type="button" className="wv-next" data-testid="wv-inspect" onClick={()=>onInspect(focus.featureId)}>
          {cs?'Prozkoumat v atlasu':'Inspect in atlas'} →</button>}
      </div>}
      {suggestion && <button type="button" className="wv-next" onClick={()=>onChange({witness:null,detailIndex:0})}>
        {suggestion.work.name[lang]} · {suggestion.work.date[lang]} →</button>}
      <p className="wv-limit">{cs?'Z nákresu nelze vyčíst představu celé společnosti. Chybějící vazba není dokladem neznalosti.'
        :'The diagram cannot tell us what an entire society believed. A missing link does not prove ignorance.'}</p>
    </aside>
  </>
}
