// Screening flags can overlap. They explain model inputs, never historical causation.
import {readFileSync} from 'node:fs'
import {openEngine,S,land} from './engines.mjs'
const read=file=>readFileSync(file,'utf8').trim().split('\n').map(JSON.parse).filter(x=>x.y===1949 && x.h)
const before=read(process.argv[2]), after=read(process.argv[3])
const e=await openEngine()
try {
  const {locate}=await e.use('/src/lib/settlement.ts')
  const {statisticalCode,atPoint,nationalBands}=await e.use('/src/lib/knowledge/spatial.ts')
  const {MODEL}=await e.use('/src/lib/knowledge/model.ts')
  const {schoolProxy,nameExposure}=await e.use('/src/lib/knowledge/earlySchool.ts')
  const {haversineKm}=await e.use('/src/lib/reach.ts')
  const groups=new Map()
  for (const [i,r] of after.entries()){
    if(r.key!==before[i].key || r.role!==before[i].role)throw Error('Different samples')
    const pts=[r.left,r.right]
    const inputs=pts.map(p=>{
      const id=locate(S,land,p,r.y).primary.areaIds[0],code=statisticalCode(p)
      const model=atPoint(MODEL,id,p)
      const band=nationalBands[code]?.filter(([y])=>y<=r.y).at(-1)?.[1]??-1
      const ok=schoolProxy(model,id,r.role,r.y,false)??nameExposure(model,id,r.role,r.y,false)
      return {id,code:code??'?',partial:!!model.access[id].partial,mismatch:code && !MODEL.access[id].countries.includes(code),band,eligible:!!ok}
    })
    const [a,b]=inputs
    const big=h=>Number(Math.abs(h[0]-h[1])>=5)
    const row=groups.get(r.key)??{pair:a.id+'/'+b.id,lon1:r.left.lon,lat1:r.left.lat,lon2:r.right.lon,lat2:r.right.lat,
      km:haversineKm(...pts).toFixed(2),codes:a.code+'/'+b.code,outside:Number(inputs.some(t=>t.mismatch)),
      partial:Number(inputs.some(t=>t.partial)),bands:a.band+'/'+b.band,before:0,after:0,bothEligibleLarge:0}
    row.before+=big(before[i].h)
    row.after+=big(r.h)
    if(a.eligible && b.eligible)row.bothEligibleLarge+=big(r.h)
    groups.set(r.key,row)
  }
  const lines=[...groups.values()].sort((a,b)=>b.after-a.after || b.before-a.before)
  console.log(Object.keys(lines[0]).join(','))
  for(const row of lines)console.log(Object.values(row).join(','))
} finally {await e.close()}
