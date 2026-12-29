// Run separately in each built checkout. Never mix base data with candidate code.
import {openEngine, ROLES, known, regionsKnown, strength} from './engines.mjs'
const engine = await openEngine()
const {PLACES, SPOTS} = await engine.use('/tests/fixtures/atlas-world.ts')
const cities = {
  Tokyo:[139.76,35.68], Bombay:[72.83,18.95], Calcutta:[88.36,22.57], Singapore:[103.85,1.3],
  Shanghai:[121.47,31.23], Lagos:[3.39,6.45], Accra:[-.2,5.56], Zanzibar:[39.19,-6.16],
  Melbourne:[144.96,-37.81], Auckland:[174.76,-36.85], Boston:[-71.06,42.36], NewYork:[-74,40.71],
  BuenosAires:[-58.38,-34.6], Rio:[-43.18,-22.91], Lima:[-77.04,-12.05], Prague:[14.42,50.08],
  Beirut:[35.5,33.89], Honolulu:[-157.86,21.31], Dakar:[-17.45,14.69], Mombasa:[39.67,-4.05]
}
const points = {...PLACES,...Object.fromEntries(SPOTS)}
for(const [name,[lon,lat]] of Object.entries(cities)) points[name]={lon,lat}
const years = [-1200,-500,100,600,900,1200,1350,1450,1500,1600,1700,1800,1801,1825,1850,1875,1890,1900,1910,1925,1935,1945,1949,1950,1975,2000,2026]
// Hold out different coordinates, including falsification probes. No parameter selection.
// Expected observer, forbidden pre-contact destination, minimum modern nonpolar horizons.
const controls = [
 ['Giza',31.13,29.98,-1200,true,'central-mexico',0],
 ['Nara',135.83,34.68,750,true,'atlantic-brazil',0],
 ['Pisa',10.4,43.72,1150,true,'new-zealand',0],
 ['Djenné',-4.55,13.91,1450,true,'japan',0],
 ['Cholula',-98.31,19.06,1480,true,'iberia',0],
 ['Pacific',-130,0,1939,false,null,0],
 ['Lyon',4.84,45.76,1939,true,null,2],
 ['Osaka',135.5,34.69,1948,true,null,2],
 ['Recife',-34.88,-8.05,1975,true,null,2],
 ['Kumasi',-1.62,6.69,2000,true,null,2],
 ['Suva',178.44,-18.14,2026,true,null,2]
]
try {
 for(const classic of [true,false]){
  const mode=classic?'default':'diffusion', ctx={...engine.ctx,classic}
  const run=(pos,y,r,evidence)=>engine.observe(pos,y,r,{ctx,evidence})
  if(process.argv.includes('--control')){
   for(const [name,lon,lat,y,exists,ban,min] of controls) for(const role of ROLES){
    const o=run({lon,lat},y,role)
    const pass=!!o===exists && (!ban || !regionsKnown(o).includes(ban)) &&
      (o?.horizon?.areas.filter(a=>a.id!=='horizon-antarctica').length??0)>=min
    console.log(JSON.stringify({mode,name,y,role,pass}))
   }
   continue
  }
  for(const [name,pos] of Object.entries(points)) for(const y of years) for(const role of ROLES){
   const o=run(pos,y,role), strict=run(pos,y,role,'attested')
   const claims=known(strict).flatMap(([,f])=>f.claims.map(v=>v.claim.id))
   const features=known(o).map(([id,f])=>id+'='+strength(f)).sort()
   console.log(JSON.stringify({mode,name,y,role,zone:o?.zone.id,area:o?.zone.areaIds[0],
    regions:regionsKnown(o).length,h:o?.horizon?.areas.length??0,claims,features}))
  }
 }
} finally { await engine.close() }
