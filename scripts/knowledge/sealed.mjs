// Run after data:build in a full Git checkout. No fitting, only export of observations.
// Compare the frozen revisions, never the current checkout's model. See tests/validation/PROTOCOL.md.
import { execFileSync } from 'node:child_process'
import { sealed } from '../../tests/validation/sealed.mjs'
import { openEngine, S } from './engines.mjs'
const versions=['d7ff63e','e247842','46a278f']
const regions=new Set(S.areas.map(a=>a.id))
const reject=new Set(['documented_unknown','legendary','misconception'])
const check=(...args)=>execFileSync('git',['diff','--exit-code',...args],{stdio:'inherit'})
check('abe63cd','--','tests/validation/PROTOCOL.md','tests/validation/sealed.mjs')
check('46a278f','--','data','src/lib','scripts/knowledge/engines.mjs')
function trace(engine,[id,lon,lat,year,role,targets],classic=false) {
  const o=engine.observe({lon,lat},year,role,{ctx:{...engine.ctx,classic}})
  if(!o) return {zone:null,hits:[]}
  const keys=new Set(targets.flatMap(t=>regions.has(t)||t.startsWith('horizon-')?[t,'area-'+t]:[t]))
  const hits=[]
  for(const key of keys) {
    const f=o.resolution.features.get(key)
    if(!f || reject.has(f.primary.claim.knowledgeType))continue
    const c=f.primary.claim, b=c.recon, area=key.replace(/^area-/,'')
    const h=o.horizon?.areas.find(r=>r.id===area)
    const channels=(o.channels??[]).filter(a=>a.targets.includes(area)&&a.roles[role]).map(a=>({
      name:a.name.en, from:a.from,to:a.to,event:a.event,context:a.context?.en,refs:a.refs
    }))
    hits.push({key,grade:f.tier??f.status,ring:b?.ring??'claim',network:b?.networkId,path:b?.path,
      carrier:o.recorded?.get(key)?.carrier?.id,retained:b?.memory,claim:b?b.contextClaim:c.id,
      explanation:b?h?.reason.en:c.description,refs:b?h?.refs:c.sourceIds,...(channels.length?{channels}:{})})
  }
  return {zone:o.zone.id,hits}
}
const result={}
for(const v of versions) {
  const e=await openEngine(v)
  try {
    result[v]=Object.fromEntries(sealed.map(row=>[row[0],trace(e,row)]))
    // Secondary check of the shipped default. Never pool its hits with the experimental engine.
    if(v===versions[2])result.default=Object.fromEntries(sealed.map(row=>[row[0],trace(e,row,true)]))
  } finally { await e.close() }
}
console.log(JSON.stringify(result,null,2))
