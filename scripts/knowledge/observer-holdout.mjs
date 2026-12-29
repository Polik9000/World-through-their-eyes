// Fixed before changing the horizon rules. Paired, disjoint border transects;
// urban + inland observations reserved for the final review.
import {openEngine,ROLES,known,S,land} from './engines.mjs'
const sites = {
  Bamako:[-8,12.64],Ouagadougou:[-1.52,12.37],Kigali:[30.06,-1.94],Lubumbashi:[27.48,-11.67],
  Tashkent:[69.24,41.31],Ulaanbaatar:[106.92,47.92],Harbin:[126.63,45.76],Bishkek:[74.59,42.87],
  Manaus:[-60.02,-3.11],Arequipa:[-71.54,-16.4],Medellin:[-75.58,6.25],Winnipeg:[-97.14,49.9],
  Hobart:[147.32,-42.88],AliceSprings:[133.88,-23.7],Lviv:[24.03,49.84],Graz:[15.44,47.07],
}
const e=await openEngine()
try {
  const {locate}=await e.use('/src/lib/settlement.ts')
  const {statisticalCode}=await e.use('/src/lib/knowledge/spatial.ts')
  const key=p=>{const z=locate(S,land,p,1950).primary?.id,c=statisticalCode(p);return z&&c?z+'-'+c:null}
  const out=[]
  for(const [city,[lon,lat]] of Object.entries(sites))for(const role of ROLES)for(const classic of [false,true]){
    const ctx={...e.ctx,classic},pos={lon,lat}
    const counts=[],strict=[]
    for(const year of [1800,1801,1900,1930,1949,1950,1951,1955,1960,1970,2000,2026]){
      const o=e.observe(pos,year,role,{ctx})
      counts.push(o?o.horizon?.areas.length??0:null)
      strict.push(known(e.observe(pos,year,role,{ctx,evidence:'attested'})).map(([id])=>id).sort())
    }
    out.push({city,role,classic,counts,strict})
  }
  // Directions at 23° and 113°. Include transitions away from both borders, up to 110 km on either side.
  const paths=[]
  for(let lat=-49.6;lat<68;lat+=4)for(let lon=-158.7;lon<170;lon+=4)for(const angle of [23,113]){
    const point=d=>({lon:lon+d*Math.cos(angle*Math.PI/180)/111.2/Math.cos(lat*Math.PI/180),lat:lat+d*Math.sin(angle*Math.PI/180)/111.2})
    const a=key(point(0)),b=key(point(100))
    if(!a||!b||a===b)continue
    let l=0,r=100
    for(let i=0;i<6;i++)if(key(point((l+r)/2))===a)l=(l+r)/2;else r=(l+r)/2
    const points=Array.from({length:23},(_,i)=>point((l+r)/2+10*(i-11)))
    const series=[]
    for(const year of [1930,1949,1950,1970,2000,2026])for(const classic of [false,true]){
      const ctx={...e.ctx,classic},role=ROLES[paths.length%ROLES.length]
      const h=points.map(p=>{const o=e.observe(p,year,role,{ctx});return o?o.horizon?.areas.map(x=>x.id)??[]:null})
      series.push({year,classic,role,h})
    }
    paths.push({a,b,lat,lon,angle,series})
  }
  console.log(JSON.stringify({out,paths}))
} finally {await e.close()}
