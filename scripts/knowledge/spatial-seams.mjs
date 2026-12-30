// Negative control: does a new statistical seam appear *inside* the same zone?
import {openEngine,S,land,ROLES} from './engines.mjs'
const now=await openEngine(), old=await openEngine('742009f')
try {
  const {locate}=await now.use('/src/lib/settlement.ts')
  const {statisticalCode:code}=await now.use('/src/lib/knowledge/spatial.ts')
  const zone=p=>locate(S,land,p,1950).primary?.id
  const seen=new Set()
  for(let lat=-56;lat<=72;lat+=2) for(let lon=-178;lon<=176;lon+=2){
    const p={lon,lat}, a=code(p)
    if(!a)continue
    for(const q of [{lon:lon+2,lat},{lon,lat:lat+2}]){
      const b=code(q),key=[a,b].sort().join('/')
      if(!b || a===b || seen.has(key))continue
      let left=p,right=q
      for(let i=0;i<6;i++){
        const mid={lon:(left.lon+right.lon)/2,lat:(left.lat+right.lat)/2},m=code(mid)
        if(m===a)left=mid
        else if(m===b)right=mid
        else break
      }
      if(Math.hypot(left.lon-right.lon,left.lat-right.lat)>.03125 || !zone(left) || zone(left)!==zone(right))continue
      seen.add(key)
      for(const y of [1900,1930,1949,1950,1960,1970,2000,2026]) for(const role of ROLES){
        const [before,h]=[old,now].map(engine=>[left,right].map(pt=>engine.observe(pt,y,role)?.horizon?.areas.length??0))
        console.log(JSON.stringify({key,left,right,y,role,before,h}))
      }
    }
  }
} finally {await now.close();await old.close()}
