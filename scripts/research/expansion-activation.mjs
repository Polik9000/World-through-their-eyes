// Run after data:build. Count historical records, never generated lookalikes.
// The first two ledger columns are plain status and id (no CSV quoting).
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const read = file => JSON.parse(readFileSync(file, 'utf8'))
const ledger = new Map(readFileSync('data/research/expansion-ledger.csv', 'utf8').trim().split(/\r?\n/).slice(1).map(row => {
  const [status, id] = row.split(',', 2)
  return [id, status]
}))
const ids = [...ledger.keys()].filter(id => ledger.get(id) === 'new')
const last = read('data/verification/2026-12-23-last-queue.json')
const additions = Object.keys(last.claims).filter(id => !ledger.has(id))
if (ids.length !== 99 || additions.length !== 14) throw Error('Expansion cohort mismatch')
const atlas = read('public/data/atlas.json')
const S = read('public/data/settlement.json')
const land = read('public/data/land.json')
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
try {
  const { buildIndex } = await server.ssrLoadModule('/src/lib/resolve.ts')
  const { figureAt, ROLES } = await server.ssrLoadModule('/src/lib/figure.ts')
  const ctx = { index: buildIndex(atlas), S, geometry: read('public/data/geometry.json') }
  // Coordinates from the expansion regression tests plus the Gulf, Baghdad, Paris and Pleshey.
  // Siraf’s mapped coastal point falls in the coarse ocean mask. Use nearby land.
  const sites = [[73.03,21.7],[-89.14,14.84],[14.42,50.08],[-7.03,17.3],[-53.1,-12.5],[-16.54,13.26],
    [71,20.78],[39.65,-4.05],[45,12.85],[96.48,17.33],[102.26,2.24],[129.72,62.03],
    [52.35,27.69],[44.37,33.32],[2.35,48.86],[0.41,51.8]]
  const byId = new Map(atlas.claims.map(c => [c.id, c]))
  const runs = new Map()
  // Resolve only the first documented year. A zone link is necessary but does
  // not guarantee access. A role filter can still exclude the historical record.
  function absentReason(c) {
    const zones = S.zones.filter(z => z.documentedPerspectiveId === c.perspectiveId ||
      Object.values(z.roleDocumented ?? {}).includes(c.perspectiveId))
    if (!zones.length) return 'noLink'
    if (!zones.some(z => z.from <= c.firstDocumentedYear && z.to >= c.firstDocumentedYear)) return 'outsideWindow'
    return 'notObserved'
  }
  function observe(year) {
    if (runs.has(year)) return runs.get(year)
    const result = new Map()
    for (const [lon,lat] of sites) for (const role of ROLES) for (const mode of ['attested','reconstruction']) {
      const o = figureAt(ctx,land,{lon,lat},year,role,mode,'en',null,false).observer
      if (!o) continue
      for (const f of o.resolution.features.values()) {
        const c = f.primary.claim
        for (const id of [c.recon?.contextClaim, ...f.claims.map(v => v.claim.id)]) {
          if (!byId.has(id)) continue
          const kind = mode === 'attested' ? 'attested' : c.recon ? 'contextOnly' : 'reconstructionOnly'
          const previous = result.get(id)
          if (!previous || kind === 'attested' || (kind === 'reconstructionOnly' && previous === 'contextOnly')) result.set(id, kind)
        }
      }
    }
    runs.set(year,result)
    return result
  }
  const names = ['attested', 'reconstructionOnly', 'contextOnly', 'noLink', 'outsideWindow', 'notObserved']
  for (const cohort of [ids, additions]) {
    const groups = Object.fromEntries(names.map(name => [name, []]))
    for (const id of cohort) {
      const c = byId.get(id)
      if (!c) throw Error('Missing expansion claim ' + id)
      const key = observe(c.firstDocumentedYear).get(id) ?? absentReason(c)
      groups[key].push(id)
    }
    const counts = Object.fromEntries(Object.entries(groups).map(([k,v]) => [k,v.length]))
    console.log(cohort.length, JSON.stringify(counts))
    if (process.argv.includes('--ids')) console.log(groups)
  }
} finally {
  await server.close()
}
