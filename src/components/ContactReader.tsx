import { useState } from 'react'
import type { Key, T, Lang } from '../i18n'
import { txt, type Channel, type Settlement, type Pos } from '../lib/settlement'
import { ROLES, type RoleId } from '../lib/roles'
import { formatYear } from '../lib/years'

interface Props {
  lang:Lang; t:T; settlement:Settlement
  visit:(point:Pos, year:number, role:RoleId, target:string)=>void
}

// Read the actual channel records so that a new direction automatically gets a
// working entry point. The suggested role is always eligible under baseline access.
export default function ContactReader({lang,t,settlement,visit}:Props) {
  const events = new Map<string,Channel[]>()
  for (const c of settlement.channels) {
    if (!c.id || !c.site) continue
    const id = c.id.split(':')[0]
    if (!events.has(id)) events.set(id,[])
    events.get(id)!.push(c)
  }
  const [id,setId] = useState('taino-return')
  const rows = events.get(id) ?? [...events.values()][0]
  if (!rows) return null
  const event = rows[0]
  return <section className="contact-reader" data-testid="contact-reader">
    <select aria-label={t('contactSelect')} value={id} onChange={e=>setId(e.target.value)}>
      {[...events].map(([key,[c]])=><option key={key} value={key}>{formatYear(c.evidenceYear!)} · {txt(c.name,lang)}</option>)}
    </select>
    <h3>{txt(event.name,lang)}</h3>
    {event.context && <p>{txt(event.context,lang)}</p>}
    <p className="note">{t('contactHint')} {t('traceEnd')}</p>
    <div className="contact-directions">{rows.map(c=>{
      const role = ROLES.find(r=>c.roles[r]==='probable') ?? ROLES.find(r=>c.roles[r])!
      const {lon,lat,name} = c.site!
      return <button key={c.id} data-testid={'visit-'+c.id} onClick={()=>visit({lon,lat},c.from,role,c.targets[0])}>
        <strong>{txt(name,lang)} · {formatYear(c.from)}</strong>
        <span>{t(('fgRole_'+role) as Key)} →</span>
      </button>
    })}</div>
    <details><summary>{t('originSource')}</summary>
      <ul>{event.refs.map(ref=>{
        const {url,title} = settlement.bibliography[ref]
        return <li key={ref}><a href={url} target="_blank" rel="noreferrer">{title}</a></li>
      })}</ul>
    </details>
  </section>
}
