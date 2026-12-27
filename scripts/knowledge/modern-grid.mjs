// Reproducible coverage measurements on the 95 reference map points.
// No occupancy weights. No reading knowledge of the continent back into its regions.
import { openEngine, regionsKnown, table } from './engines.mjs'
const years=[1850,1900,1950,1975,2000,2026]
const beta=await openEngine()
const {SPOTS}=await beta.use('/tests/fixtures/atlas-world.ts')
const {MODEL}=await beta.use('/src/lib/knowledge/model.ts')
const rows=[]
async function measure(e,name,ctx) {
  for (const role of ['commoner','scholar','merchant','official','traveller']) for (const year of years) {
    let count=0,all=0,some=0,probable=0,hyp=0,detail=0,net=0
    for (const pos of SPOTS.values()) {
      const o=e.observe(pos,year,role,{ctx})
      if(!o) continue
      count++
      const horizons=[...o.resolution.features.values()].filter(f=>f.featureId.startsWith('area-horizon-'))
      all+=Number(horizons.length===7)
      some+=Number(horizons.length>0)
      probable+=horizons.filter(f=>f.tier==='probable').length
      hyp+=horizons.filter(f=>f.tier==='hypothetical').length
      detail+=regionsKnown(o).length
      net+=Number(!!o.horizon?.refs.includes('kn-internet'))
    }
    rows.push([name,role,year,count,some,all,probable,hyp,detail,net])
  }
}
try {
  for(const commit of ['d7ff63e','e247842']) {
    const e=await openEngine(commit)
    try { await measure(e,commit,e.ctx) } finally { await e.close() }
  }
  await measure(beta,'default',{...beta.ctx,classic:true})
  await measure(beta,'beta',beta.ctx)
  console.log('# Modern coverage at fixed placements\n\nOne land point per reference area. All = all seven continental horizons at either tier. Nonlocal = summed number of reconstructed regions outside the chosen society. Online = placements displaying dated internet context. None of these counts measures accuracy.')
  table(['Engine','Role','Year','Pins','Any','All','Probable','Hypothetical','Nonlocal','Online'],rows)
  console.log('\n## Additional modern events at their own sites\n\nSame coordinates, baseline access. Each row counts targets reachable there in the specified role by any route, and those that actually expose the new channel.')
  const before=await openEngine('e247842')
  try {
    table(['Site','Year','Role','Targets','Pre','Beta','With event'],MODEL.hubs.filter(c=>c.event&&c.from>=1801).flatMap(c=>Object.keys(c.roles).map(role=>{
      const sample=e=>e.observe(c.site,c.from,role)
      const count=o=>c.targets.filter(id=>o?.resolution.features.has('area-'+id)).length
      const o=sample(beta)
      return [c.id,c.from,role,c.targets.length,count(sample(before)),count(o),o?.channels.includes(c)?count(o):0]
    })))
  } finally { await before.close() }
} finally { await beta.close() }
