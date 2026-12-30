// Fixed points and roles from Globalization 2.0. Detect shifted cliffs as well
// as losses on the editorial boundary itself. See docs/LOCAL_CONTINUITY.md.
import assert from 'node:assert/strict'
import { openEngine, ROLES, known, regionsKnown } from './engines.mjs'
import { study, control } from './global-places.mjs'

const before = await openEngine(process.argv[2] ?? 'fb14c70')
const after = await openEngine()
const engines = [before, after]
const regional = (engine, pos, year, role) => {
  const ctx = { ...engine.ctx, classic: true }
  const observer = engine.observe(pos, year, role, { ctx })
  if (!observer) return null
  const strict = engine.observe(pos, year, role, { ctx, evidence: 'attested' })
  return {
    zone: observer.zone.id,
    strict: known(strict).flatMap(([,f]) => f.claims.map(v => v.claim.id)).sort(),
    external: regionsKnown(observer),
    all: new Set(known(observer).map(([id]) => id)),
    retained: observer.remembered
  }
}
try {
  for (const [sample, places] of Object.entries({study, control})) {
    const results = new Map()
    for (const [city,[x,y]] of Object.entries(places)) for (const offset of [0,1]) for (const role of ROLES) {
      const pos = { lon: x + offset * .45, lat: y + offset * .25 }
      let previous
      for (let year = 1799; year <= 1851; year++) {
        const pair = engines.map(engine => regional(engine, pos, year, role))
        const [old, next] = pair
        const title = [city, offset, year, role].join(' ')
        assert.equal(old?.zone, next?.zone, title)
        assert.deepEqual(old?.strict, next?.strict, title)
        if (previous?.[0] && old) {
          const row = results.get(year) ?? { valid: 0, old: 0, next: 0, recovered: 0, memory: 0, newLoss: 0, bigOld: 0, bigNext: 0 }
          const [a,b] = pair.map((view,i) => previous[i].external.filter(r => !view.all.has('area-' + r)))
          const kept = a.filter(r => next.all.has('area-' + r))
          row.valid++
          row.old += a.length
          row.next += b.length
          row.recovered += kept.length
          row.memory += kept.filter(r => next.retained.has('area-' + r)).length
          row.newLoss += b.filter(r => !a.includes(r)).length
          row.bigOld += Number(a.length >= 5)
          row.bigNext += Number(b.length >= 5)
          results.set(year, row)
        }
        previous = pair
      }
    }
    const totals = {}
    for (const [year,row] of results) {
      for (const [k,v] of Object.entries(row)) totals[k] = (totals[k] ?? 0) + v
      if (row.old || row.next) console.log(sample, year, JSON.stringify(row))
    }
    console.log(sample, 'total', JSON.stringify(totals))
  }
} finally {
  await Promise.all(engines.map(e => e.close()))
}
