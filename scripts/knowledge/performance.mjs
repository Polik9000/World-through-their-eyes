// Warm local observer queries only. Run after data:build without parallel tests.
// Use the same positions and years as section 4 of compare.mjs.
import { openEngine, ROLES, table } from './engines.mjs'

const engines = []
try {
  const revisions=process.argv.slice(2)
  for(const commit of revisions.length?revisions:['origin/main']) engines.push(await openEngine(commit))
  const candidate=await openEngine()
  engines.push(candidate)
  if (revisions.length > 1) engines.push({...candidate, name:'default',ctx:{...candidate.ctx,classic:true},close:async()=>{}})
  const { SPOTS } = await candidate.use('/tests/fixtures/atlas-world.ts')
  const years = [-2500, -1000, -300, 100, 600, 1000, 1300, 1491, 1550, 1700, 1790, 1850, 1900, 1950, 2000, 2026]
  const queries = ROLES.flatMap(role => [...SPOTS.values()].flatMap(pos => years.map(year => [pos, year, role])))
  function measure(engine) {
    const samples = []
    let features = 0
    for (const [pos, year, role] of queries) {
      const start = performance.now()
      const observer = engine.observe(pos, year, role)
      samples.push(performance.now() - start)
      features += observer?.resolution.features.size ?? 0
    }
    const mean = samples.reduce((a,b) => a+b, 0) / samples.length
    samples.sort((a,b) => a-b)
    const quantile = p => samples[Math.ceil(samples.length * p) - 1]
    return [features, ...[mean, quantile(0.5), quantile(0.95)].map(ms => ms.toFixed(3))]
  }
  const warm = engines.map(e => measure(e)[0]), rows = []
  for (let round = 1; round <= 4; round++) {
    const order = engines.map((_,i)=>i)
    if (round>2 && order.length>2) order.push(...order.splice(0,2))
    for (const i of round % 2 ? order : order.reverse()) {
      const result = measure(engines[i])
      if (result[0] !== warm[i]) throw Error('Feature count changed between runs')
      rows.push([round, engines[i].name, ...result])
    }
  }
  console.log(`Node ${process.version}. ${queries.length} calls per round per engine, one warm-up round excluded. Time in ms per observer.`)
  table(['Round','Version','Features','Mean','Median','p95'], rows)
} finally {
  for (const engine of engines) await engine.close()
}
