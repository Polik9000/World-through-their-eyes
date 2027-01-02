import { useState } from 'react'
import { entries, sources } from '../lib/routeCatalogue.json'

export default function RouteCatalogue({cs}:{cs:boolean}) {
  const [query,setQuery] = useState('')
  const labels: Record<string,string> = {
    inca:cs?'Qhapaq Ñan · bez datace':'Qhapaq Ñan · undated',
    sea:cs?'Periplús · 1. století':'Periplus · 1st century',
    silk:cs?'Hedvábné stezky':'Silk Roads',
    'roman-itinerary':cs?'Poutnický itinerář':'Pilgrim itinerary',
  }
  const matches = entries.filter(e => (labels[e.group]+' '+e.name+' '+(e.year??'')).toLowerCase().includes(query.trim().toLowerCase()))
  return <details className="road-details">
    <summary>{cs?'Další úseky v pramenech':'Other records in sources'} ({entries.length})</summary>
    <small>{cs?'Samostatný katalog všech období. Pořadí míst v prameni nedokládá přímé spojení. Rok se vztahuje k dokladu. Průběh tras není ověřen.':'All periods, independent of the map. Source order does not establish a direct connection. Dates refer to evidence. Alignments are unverified.'}</small>
    <input type="search" aria-label={cs?'Hledat v katalogu':'Search catalogue'} placeholder={cs?'Místo nebo rok':'Place or year'} value={query} onChange={e=>setQuery(e.target.value)}/>
    <div aria-live="polite">{matches.length} / {entries.length}</div>
    {matches.map(e=><article key={e.id}>
      <small>{labels[e.group]} {e.year}</small>
      {e.name}<br/>
      <a target="_blank" rel="noopener noreferrer" href={sources[e.source as keyof typeof sources]}>{e.source} · {e.locator} ↗</a>
    </article>)}
  </details>
}
