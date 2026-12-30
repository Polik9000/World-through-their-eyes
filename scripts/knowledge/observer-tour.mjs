// Print the actual targets. A larger area count does not establish accuracy.
import {openEngine,regionsKnown,known} from './engines.mjs'
const engine=await openEngine()
try {
  const {examples}=await engine.use('/src/components/ObserverExamples.tsx')
  const stops=examples.map(({en,lon,lat,year,role})=>[en,lon,lat,year,role])
  for(const [name,x,y,years,role] of [
    ['Rome',12.5,41.9,[1492,1493],'scholar'],
    ['La Isabela',-71.08,19.88,[1492,1494]],
    ['Guangzhou',113.26,23.13,[860],'merchant'],
    ['Inland',113.26,24.13,[860],'merchant'],
    ['Prague',14.42,50.08,[1400,1800,1801,1900,1949,1950,2000,2026]],
    ['Delhi',77.21,28.61,[1949,1950,1951,1955,2000,2026]],
    ['Dakar',-17.45,14.69,[1949,1950,2000,2026]],
    ['Minsk',27.56,53.9,[1949,1950,2000,2026]],
    ['Timbuktu',-3.01,16.77,[1500]],
    ['Manaus',-60.02,-3.11,[1950,2000,2026]],
    ['Alice Springs',133.88,-23.7,[1950,2000,2026]],
  ]) for(const year of years) stops.push([name,x,y,year,role??'commoner'])
  for(const [city,lon,lat,year,role] of stops) for(const classic of [true,false]){
    const o=engine.observe({lon,lat},year,role,{ctx:{...engine.ctx,classic}})
    if(!o) throw new Error('No observer at '+city+' '+year)
    console.log(JSON.stringify({city,year,role,classic,zone:o.zone.id,
      areas:regionsKnown(o),targets:known(o).flatMap(([id])=>id.startsWith('area-')?[]:[id]),
      horizon:o.horizon?.areas.map(a=>a.id)??[],channels:o.channels.flatMap(c=>c.id?[c.id]:[])}))
  }
} finally {await engine.close()}
