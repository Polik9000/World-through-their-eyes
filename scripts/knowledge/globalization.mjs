// Fixed pairs, in longitude/latitude. Second point samples a nearby locality.
// Use independent builds for each revision. Never inspect control until freeze.
import {openEngine,ROLES,known,regionsKnown} from './engines.mjs'
import {study,control} from './global-places.mjs'
const years=[1800,1801,1810,1825,1850,...Array.from({length:17},(_,i)=>1870+i*5),1949,1951,1955,1959,1960,1970,1980,1990,2000,2010,2020,2026].sort((a,b)=>a-b)
const e=await openEngine()
try {
 for(const [city,[x,y]] of Object.entries(process.argv.includes('--control')?control:study))
 for(const offset of [0,1]) for(const classic of [false,true]) for(const role of ROLES) for(const year of years){
  const pos={lon:x+offset*.45,lat:y+offset*.25},ctx={...e.ctx,classic}
  const o=e.observe(pos,year,role,{ctx}),s=e.observe(pos,year,role,{ctx,evidence:'attested'})
  const h=o?.horizon?.areas??[]
  console.log(JSON.stringify({city,offset,classic,role,year,zone:o?.zone.id,area:o?.zone.areaIds[0],
   h:h.map(a=>a.id.slice(8)),firm:h.filter(a=>a.tier==='probable').length,
   r:regionsKnown(o),strict:known(s).flatMap(([,f])=>f.claims.map(v=>v.claim.id)).sort(),
   proxy:h.filter(a=>a.refs.includes('kn-global-school')).length}))
 }
} finally {await e.close()}
