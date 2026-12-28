// Measure real selected figures at each claim's first documented and evidence dates.
// Full grid, including non-primary claim views and secondary citations. No society override.
import { atlas, openEngine, ROLES } from './engines.mjs'
import { readFileSync } from 'node:fs'
const current = await openEngine()
const { SPOTS,PLACES } = await current.use('/tests/fixtures/atlas-world.ts')
const extras = [[73.03,21.7],[-89.14,14.84],[14.42,50.08],[-7.03,17.3],[-53.1,-12.5],[-16.54,13.26],
  [71,20.78],[39.65,-4.05],[45,12.85],[96.48,17.33],[102.26,2.24],[129.72,62.03],
  [52.35,27.69],[44.37,33.32],[2.35,48.86],[0.41,51.8]].map(([lon,lat])=>({lon,lat}))
const audits = JSON.parse(readFileSync('data/knowledge/audiences.json')).map(a=>a.site)
const points = new Map([...SPOTS.values(),...Object.values(PLACES),...extras,...audits].map(p=>[p.lon+':'+p.lat,p]))
const claims = new Map(atlas.claims.map(c=>[c.id,c]))
const dates = c=>[c.firstDocumentedYear,c.evidenceYear].filter(Boolean)
const years = [...new Set(atlas.claims.flatMap(dates))].sort((a,b)=>a-b)
const labels = ['unseen','context','group-or-inference','strict']
async function sample(e) {
  const best = new Map()
  let views=0
  let checked=0
  for(const [coords,p] of points) {
    if (++checked%25===0) console.error(e.name,checked,points.size)
    for(const y of years) for(const r of ROLES) {
      for(const evidence of ['attested','reconstruction']) {
        const o=e.observe(p,y,r,{evidence})
        if(!o) break
        views++
        for(const f of o.resolution.features.values()) for(const v of f.claims) {
          const c=v.claim, ref=c.recon?.contextClaim ?? c.id
          if(!claims.has(ref) || !dates(claims.get(ref)).includes(y)) continue
          const score=evidence==='attested'?3:c.recon?1:2
          if(e===current && score===3 && (f.status!=='documented'||c.evidenceBasis!=='direct_evidence'|| !['passage_supports','expert_reviewed'].includes(c.verification.level)||v.state!=='active'||c.isReconstruction)) throw Error('strict '+ref)
          if((best.get(ref)?.score??0)<score) best.set(ref,{score,spot:[coords,y,r].join('/')})
        }
      }
    }
  }
  const byClaim=atlas.claims.map(c=>best.get(c.id)??{score:0,spot:''})
  console.error(e.name,{points:points.size,years:years.length,views},Object.fromEntries(labels.map((label,i)=>[label,byClaim.filter(c=>c.score===i).length])))
  return byClaim
}
// --candidate-only resumes the final leg when the two baseline totals are already saved.
const candidateOnly = process.argv.includes('--candidate-only')
const columns=[]
try{
  for(const ref of candidateOnly ? [undefined] : ['d7ff63e','e247842',undefined]) {
    const e=ref?await openEngine(ref):current
    try { columns.push(await sample(e)) } finally { if(ref)await e.close() }
  }
  console.log('claim,perspective,verification,'+(candidateOnly?'':'main,before,')+'after,example_after_lon:lat/year/role')
  atlas.claims.forEach((c,i)=>console.log([c.id,c.perspectiveId,c.verification.level,...columns.map(col=>labels[col[i].score]),columns.at(-1)[i].spot].join(',')))
} finally { await current.close() }
