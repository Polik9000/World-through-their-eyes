// One short transect per distinct zone pair, independent of educational outcomes.
// Also sweep every year, using the school component alone without local reports.
import {openEngine,S,land,ROLES} from './engines.mjs'
const engine=await openEngine()
try {
  const {locate}=await engine.use('/src/lib/settlement.ts')
  const {modernHorizon}=await engine.use('/src/lib/modern.ts')
  const zone=p=>locate(S,land,p,1950).primary?.id
  const seen=new Set()
  for(let lat=-56;lat<=72;lat+=2) for(let lon=-178;lon<=176;lon+=2){
    const p={lon,lat}, a=zone(p)
    if(!a)continue
    for(const q of [{lon:lon+2,lat},{lon,lat:lat+2}]){
      const b=zone(q),key=[a,b].sort().join('/')
      if(!b || a===b || seen.has(key))continue
      let left=p,right=q
      for(let i=0;i<4;i++){
        const mid={lon:(left.lon+right.lon)/2,lat:(left.lat+right.lat)/2},m=zone(mid)
        if(m===a)left=mid
        else if(m===b)right=mid
        else break
      }
      if(Math.hypot(left.lon-right.lon,left.lat-right.lat)>.125)continue
      seen.add(key)
      for(const y of [1900,1930,1949,1950,1960,1970,2000,2026]) for(const role of ROLES){
        const h=[left,right].map(pt=>engine.observe(pt,y,role)?.horizon?.areas.length??0)
        console.log(JSON.stringify({key,left,right,y,role,h}))
      }
    }
  }
  const zones=S.zones.filter(z=>z.from<=1870 && z.to>=2026)
  for(let y=1870;y<=2026;y++){
    let count=0,firm=0
    for(const z of zones)for(const r of ROLES){
      const items=modernHorizon(z,y,r,'baseline')?.areas??[]
      count+=items.length
      firm+=items.filter(a=>a.tier==='probable').length
    }
    console.log(JSON.stringify({y,count,firm,n:zones.length*ROLES.length}))
  }
} finally {await engine.close()}
