// Feed the JSON from review-usage.mjs on stdin. The original pairs are the denominator.
// Count only primary paths and retained direct holder -> observer pairs. A zero is not a proof of inactivity.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { S } from './engines.mjs'
const uses = JSON.parse(readFileSync(0,'utf8'))
const read = (file, prior = false) => {
  const path = 'data/knowledge/'+file+'.json'
  return JSON.parse(prior ? execFileSync('git',['show','e247842:'+path]) : readFileSync(path))
}
const old = read('legs',true), now = read('legs'), links = read('lineages'), prev = read('lineages',true)
const zones = new Map(S.zones.map(z=>[z.id,z]))
function output(row) {console.log(row.join(','))}
output(['kind','group','a','b','effective_start','effective_end','e247842_uses','strong_uses','direction','prior_sources','current_sources','assessment','audience_limit'])
for (const [id,n] of Object.entries(old)) {
  const net=S.networks.find(x=>x.id===id)
  for(const [i,l] of n.legs.entries()){
    const k=now[id].legs[i], {n:count,p}=uses.legs[id+'/'+i]
    if(k.a!==l.a||k.b!==l.b) throw Error('reordered legs')
    const bounds=[net,k,...[...net.core,...net.extended].filter(m=>[k.a,k.b].includes(m.area))]
    const periods=[k.a,k.b].map(id=>S.areas.find(a=>a.id===id).phases)
    const spans=periods[0].flatMap(a=>periods[1].map(b=>{
      const all=[...bounds,a,b]
      return [Math.max(...all.map(x=>x.from??-Infinity)),Math.min(...all.map(x=>x.to??Infinity))]
    })).filter(([a,b])=>a<=b)
    if(!spans.length) throw Error('unreachable '+id+i)
    const grade=!k.refs?.length?'missing-pair':k.scope??(k.contact==='hypothetical'?'qualified':'cited-contact')
    output(['leg',id,k.a,k.b,Math.min(...spans.map(s=>s[0])),Math.max(...spans.map(s=>s[1])),count,p,k.direction,l.refs?.join('|'),k.refs?.join('|'),grade,'role-matrix'])
  }
}
for(const [kind, pairs] of Object.entries(prev.links)) for(const key of pairs) {
  const [a,b]=key.split('>'), {n,p}=uses.links[key], limit=links.limits?.[key], refs=links.refs?.[key]
  const grade=kind==='newcomers'?'no-inheritance':limit?limit.roles.length?'restricted':'blocked':refs?'cited-link':'missing-transfer'
  output(['link',kind,a,b,zones.get(a).to,zones.get(b).from,n,p,'before-to-after',prev.refs?.[key]?.join('|'),refs?.join('|'),grade,limit?.roles.join('|')])
}
