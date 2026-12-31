import type {ReactNode} from 'react'
import type {Lang, T} from '../i18n'
import type {Resolution} from '../lib/resolve'
import type {RoleId} from '../lib/roles'
import {ROLES} from '../lib/roles'
import {examples, ObserverExamples, type Example} from './ObserverExamples'
import {knowledgeProfile} from '../lib/knowledgeProfile'

const paths = {
  atlas: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  sphere: 'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
  compare: 'M3 4h7v16H3zm11 0h7v16h-7z',
  compass: 'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M16 8l-2.5 5.5L8 16l2.5-5.5z',
  person: 'M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0M5 21v-2a7 7 0 0 1 14 0v2z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
  stack: 'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  menu: 'M3 6h18M3 12h18M3 18h18',
  clock: 'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M12 7v5l4 2',
  share: 'M12 15V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2',
}
export function Icon({name}: {name:keyof typeof paths}) {
  return <svg className="glyph" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

type Props = {
  t:T; lang:Lang; intro:boolean; dismiss:()=>void; start:(e:Example)=>void
  perspective:string; change:()=>void; role:RoleId; setRole:(role:RoleId)=>void
  placing:boolean; place:()=>void; pin:{lon:number;lat:number}|null
  res:Resolution; names:Map<string,string>; inspect:(id:string)=>void; index:()=>void
  children:ReactNode; attested:boolean
}

export function AtlasPanel(p:Props) {
  const {t,lang,pin}=p
  const example=examples.find(e=>e.lon===pin?.lon && e.lat===pin.lat && e.year===p.res.year && e.role===p.role)
  const rows=[...p.res.features.values()]
  const estimate=rows.filter(f=>f.status==='reconstructed').length
  return <aside className="observer" aria-label={t('fgFigure')}>
    {p.intro && <section className="invitation" aria-label={t('introTitle')} data-testid="intro">
      <button className="q-close" aria-label={t('close')} data-testid="intro-skip" onClick={p.dismiss}>×</button>
      {example && <small className="live-example">{example[lang]} · {example.year}</small>}
      <h2>{t('atlasQuestion')}</h2>
      <p>{t('atlasTry')}</p>
      <small>{t('otherExample')}</small>
      <ObserverExamples lang={lang} visit={p.start}/>
      <button className="own-place" onClick={p.place}><Icon name="person"/>{t('atlasElsewhere')}</button>
    </section>}
    <div className="identity">
      <small>{t('p6HistoricalPerspective')}</small>
      <button className="observer-title" data-testid="choose-perspective" onClick={p.change} title={p.perspective}>
        <span>{p.perspective}</span> <span aria-hidden="true">⌄</span>
      </button>
      <div className="pin-row">
        <select data-testid="role-select" aria-label={t('fgRole')} title={t('fgRoleHint')} value={p.role}
          onChange={e=>p.setRole(e.target.value as RoleId)}>
          {ROLES.map(r=><option key={r} value={r}>{t(`fgRole_${r}`)}</option>)}
        </select>
        <button data-testid="figure-place" aria-pressed={p.placing} onClick={p.place}>
          <Icon name="person"/>{p.placing?t('cancelMove'):pin?t('movePin'):t('placePin')}
        </button>
      </div>
    </div>
    {p.children}
    <div className="gazetteer">
      <button data-testid="open-index" onClick={p.index}><Icon name="list"/>{t('atlasPlaces')} <b>{rows.length}</b></button>
      <p>{p.attested && pin ? t('fgEvAttested') : estimate ? t('estimateCount').replace('{n}',String(estimate)) : t('atlasInspect')}</p>
      <ul>{rows.slice(0,4).map(f=><li key={f.featureId}>
        <button onClick={()=>p.inspect(f.featureId)}>
          <span>{p.names.get(f.featureId) ?? f.primary.claim.historicalName}</span>
          <small>{t(`support${knowledgeProfile(f).support}`)}</small>
        </button>
      </li>)}</ul>
      <p>{t('p6GreyLandNoRelevantEvidence')}</p>
    </div>
  </aside>
}
