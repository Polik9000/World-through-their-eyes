// Fixed pairs, in longitude/latitude. Second point samples a nearby locality.
// Use independent builds for each revision. Never inspect control until freeze.
import {openEngine,ROLES,known,regionsKnown} from './engines.mjs'
const study={
 Prague:[14.42,50.08],Warsaw:[21,52.23],Kyiv:[30.52,50.45],Moscow:[37.61,55.75],
 London:[-.12,51.51],Paris:[2.35,48.86],Lisbon:[-9.14,38.72],Istanbul:[28.97,41.01],
 Cairo:[31.24,30.05],Accra:[-.2,5.56],Lagos:[3.38,6.46],Nairobi:[36.82,-1.29],
 CapeTown:[18.5,-33.95],Dakar:[-17.45,14.69],Addis:[38.76,9],
 Lima:[-77.04,-12.05],Rio:[-43.18,-22.91],BuenosAires:[-58.38,-34.6],Mexico:[-99.13,19.43],
 Santiago:[-70.65,-33.45],Quito:[-78.5,-.2],Boston:[-71.06,42.36],Toronto:[-79.38,43.65],
 Bombay:[72.83,18.95],Delhi:[77.21,28.61],Calcutta:[88.36,22.57],Colombo:[79.87,6.92],
 Shanghai:[121.47,31.23],Tokyo:[139.76,35.68],Manila:[120.98,14.6],Jakarta:[106.83,-6.18],
 Melbourne:[144.96,-37.81],Auckland:[174.76,-36.85],Honolulu:[-157.86,21.31],Suva:[178.44,-18.14]
}
const control={Brno:[16.61,49.19],Minsk:[27.56,53.9],Rabat:[-6.83,34.02],Kano:[8.52,12],Kampala:[32.58,.35],
 Cordoba:[-64.18,-31.42],Bogota:[-74.07,4.71],Pune:[73.86,18.52],Dhaka:[90.41,23.8],
 Osaka:[135.5,34.69],Perth:[115.86,-31.95],Christchurch:[172.63,-43.53],Denver:[-104.99,39.74]}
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
