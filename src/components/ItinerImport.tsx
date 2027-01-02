import { useState } from 'react'
import type { Network, Route } from '../lib/roads'

// Only the audited snapshot is supported. Exclude null edges and every flagged parent.
const blocked = new Set([13722,27578,28985,31576,31777,31776,31774,31770,31771,31756,31754])
export async function readItiner(file: Blob) {
  const digest = await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
  const hex = Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,'0')).join('')
  if (hex !== 'd9bc631f3b67287c0007ed2c79904f838b262513400177c0dbe44e1ddbd3136f') throw Error('snapshot')
  const groups = new Map<string,Route[]>()
  const stream = file.stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader()
  let rest = ''
  while (true) {
    const {value,done} = await stream.read()
    const lines = (rest+(value??'')).split('\n')
    rest = done ? '' : lines.pop()!
    for (const line of lines) {
      if (!line) continue
      const {id,properties:p,geometry} = JSON.parse(line)
      if (blocked.has(id)) continue
      const period = p.constructionPeriod || '?'
      const rows = groups.get(period) ?? []
      rows.push({id:'it-'+id,name:p.name || '#'+id,path:geometry.coordinates,stops:[],
        certain:p.segmentCertainty==='Certain',source:'Itiner-e #'+id+' · '+p.segmentCertainty,
        url:'https://itiner-e.org/about',license:'CC BY 4.0',bibliography:p.bibliography,
        credit:'Itiner-e © 2024 Brughmans, Pažout, de Soto & Bjerregaard Vahlstrup · '+(p.author??'')})
      groups.set(period,rows)
    }
    if (done) return groups
  }
}

export default function ItinerImport({cs,onView}:{cs:boolean;onView:(n:Network)=>void}) {
  const [groups,setGroups] = useState<Map<string,Route[]>>()
  const [status,setStatus] = useState('')
  const [period,setPeriod] = useState('')
  const [page,setPage] = useState(0)
  const rows = groups?.get(period) ?? []
  const label = (v:string) => v==='?' ? (cs?'Bez datace':'Undated') : v
  return <details className="road-details">
    <summary>Itiner-e · {cs?'místní import':'local import'} (beta)</summary>
    <small>{cs?'Vyber OPTIONAL/roads.ndjson.gz z archivu GIS. Období výstavby nedokládá provoz ve zvoleném roce. Import zůstává v tomto okně.':'Choose OPTIONAL/roads.ndjson.gz from the GIS archive. Construction period does not establish use in the selected year. Import stays in this tab.'}</small>
    <input type="file" accept=".gz" onChange={async e=>{
      const file=e.target.files?.[0]
      if (!file) return
      setGroups(undefined); setPeriod(''); setPage(0); setStatus('…')
      try {setGroups(await readItiner(file));setStatus('')}
      catch {setStatus(cs?'Nelze načíst export z 2. 1. 2027.':'Cannot read the 2027-01-02 snapshot.')}
    }}/>
    <div role="status">{status}</div>
    {groups && <><select style={{maxWidth:'100%'}} value={period} onChange={e=>{setPeriod(e.target.value);setPage(0)}}>
      <option value="">{cs?'Období výstavby':'Construction period'}</option>
      {[...groups.keys()].sort().map(k=><option key={k} value={k}>{label(k)} ({groups.get(k)!.length})</option>)}
    </select>
    {rows.length>500 && <select value={page} onChange={e=>setPage(Number(e.target.value))}>
      {Array.from({length:Math.ceil(rows.length/500)},(_,i)=><option key={i} value={i}>{500*i+1}–{Math.min(rows.length,500*i+500)}</option>)}
    </select>}
    {rows.length>0 && <button onClick={()=>onView({id:'local-import',title:[label(period),label(period)],
      purpose:['Experimentální výběr podle výstavby, bez ověření provozu a terénu.','Experimental construction filter. Use and terrain unverified.'],
      years:[0,0],routes:rows.slice(page*500,page*500+500),perspectives:[],radiusKm:0})}>{cs?'Zobrazit výběr':'Show selection'}</button>}</>}
  </details>
}
