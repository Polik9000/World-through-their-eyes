// Offset grid, reverse sweep, six bisections (<= 0.03125°).
// Reserve only segments separated by >= 0.5° from the original pair.
import {readFileSync} from 'node:fs'
import {openEngine,S,land,ROLES,known} from './engines.mjs'
const original=new Map(readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse).filter(x=>x.key).map(x=>[x.key,x]))
const e=await openEngine()
try {
  const {locate}=await e.use('/src/lib/settlement.ts')
  const zone=p=>locate(S,land,p,1950).primary?.id
  const seen=new Set()
  for(let lat=71;lat>=-55;lat-=2) for(let lon=175;lon>=-177;lon-=2){
    const p={lon,lat}, a=zone(p)
    if(!a)continue
    for(const q of [{lon,lat:lat+2},{lon:lon+2,lat}]){
      const b=zone(q),key=[a,b].sort().join('/')
      if(!b || a===b || seen.has(key))continue
      let left=p,right=q
      for(let i=0;i<6;i++){
        const mid={lon:(left.lon+right.lon)/2,lat:(left.lat+right.lat)/2},m=zone(mid)
        if(m===a)left=mid
        else if(m===b)right=mid
        else break
      }
      const old=original.get(key)?.left
      if(Math.hypot(left.lon-right.lon,left.lat-right.lat)>.03125 ||
        (old && Math.hypot(left.lon-old.lon,left.lat-old.lat)<.5))continue
      seen.add(key)
      for(const y of [1900,1930,1949,1950,1960,1970,2000,2026]) for(const role of ROLES){
        const points=[left,right]
        const views=points.map(pt=>e.observe(pt,y,role))
        const h=views.map(v=>v?.horizon?.areas.length??0)
        const firm=views.map(v=>v?.horizon?.areas.filter(t=>t.tier==='probable').length??0)
        const classic=points.map(pt=>e.observe(pt,y,role,{ctx:{...e.ctx,classic:true}})?.horizon?.areas.length??0)
        const strict=points.map(pt=>known(e.observe(pt,y,role,{evidence:'attested'})).map(([id])=>id).sort())
        console.log(JSON.stringify({key,left,right,y,role,h,firm,classic,strict}))
      }
    }
  }
} finally {await e.close()}
