// Fixed pre-revision sample for prioritising pair research, never a measure of truth.
// Run on e247842 data. Index paths by network and zero-based edge, ordered links by key.
import { openEngine, ROLES } from './engines.mjs'
const engine = await openEngine('e247842')
try {
  const { SPOTS, PLACES } = await engine.use('/tests/fixtures/atlas-world.ts')
  const { MODEL } = await engine.use('/src/lib/knowledge/model.ts')
  const points = new Map([...SPOTS.values(), ...Object.values(PLACES)].map(p=>[p.lon+','+p.lat,p]))
  const legs = {}, links = {}
  for (const [id,n] of Object.entries(MODEL.legs)) n.legs.forEach((l,i)=>{legs[id+'/'+i] = {n:0,p:0}})
  for (const k of Object.values(MODEL.lineages.links).flat()) links[k] = {n:0,p:0}
  const hit = (r,firm) => {if(r){r.n++;if(firm)r.p++}}
  const years = [-2500,-1500,-1000,-500,-300,-100,100,300,600,800,1000,1150,1250,1300,1350,1400,1450,1491,1515,1550,1600,1650,1700,1750,1790,1800,1801,1830,1850]
  let views=0
  for (const pos of points.values()) for (const year of years) for (const role of ROLES) {
    const o = engine.observe(pos, year, role)
    if (!o) continue
    views++
    for (const f of o.resolution.features.values()) {
      const b=f.primary.claim.recon
      for (const i of b?.legIndices ?? []) hit(legs[b.networkId+'/'+i],f.tier==='probable')
    }
    for (const m of o.remembered.values()) hit(links[m.holder.zone.id+'>'+o.zone.id],m.tier==='probable')
  }
  console.log(JSON.stringify({points:points.size,years,views,legs,links}))
} finally { await engine.close() }
