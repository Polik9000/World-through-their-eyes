// Paired removal of one local-* report at a time, holding the engine and all
// other evidence fixed. Run from the repository root after npm run data:build.
import assert from 'node:assert/strict'
import { openEngine, ROLES, known, strength, atlas } from './engines.mjs'
const engine = await openEngine()
try {
  const { MODEL } = await engine.use('/src/lib/knowledge/model.ts')
  const local = record => record.id?.startsWith('local-')
  const sites = [...MODEL.hubs, ...MODEL.audiences].filter(local)
  for (const classic of [true, false]) {
    const totals = { classic, records:sites.length, comparisons:0, eligible:0, withNewTargets:0, newPoints:0, newRegions:0 }
    for (const row of sites) {
      const without = {
        ...MODEL,
        hubs: MODEL.hubs.filter(r => r !== row),
        audiences: MODEL.audiences.filter(r => r !== row)
      }
      const year = row.year ?? row.from
      const targets = row.targets?.map(t => 'area-'+t) ??
        row.claims.map(id => atlas.claims.find(c => c.id === id).featureId)
      for (const role of ROLES) {
        const eligible = row.role === role || !!row.roles?.[role]
        const at = (model, evidence = 'reconstruction', access = 'baseline') =>
          engine.observe(row.site, year, role, { ctx:{ ...engine.ctx, classic, model, access }, evidence })
        const status = view => targets.map(t => strength(view?.resolution.features.get(t)))
        const strict = model => known(at(model,'attested')).flatMap(([,f]) => f.claims.map(c => c.claim.id)).sort()
        const label = [row.id,role,year].join(' ')
        assert.deepEqual(strict(MODEL),strict(without),label+' changed evidence')
        assert.deepEqual(status(at(MODEL,'reconstruction','restricted')),status(at(without,'reconstruction','restricted')),label+' changed restricted view')
        totals.comparisons++
        const before = status(at(without))
        const here = at(MODEL)
        const after = status(here)
        if (!eligible) {
          assert.deepEqual(before, after, label+' changed outside intended role')
          continue
        }
        totals.eligible++
        assert.ok(here?.channels.includes(row) || known(here).some(([,f]) => f.primary.claim.recon?.audienceId === row.id), label+' is unreachable')
        assert.ok(!after.includes('no'), label+' missing destination')
        const gains = targets.filter((_,i) => before[i] === 'no')
        for (const id of gains) {
          assert.equal(after[targets.indexOf(id)], 'hypothetical', label+' unjustified promotion')
          if (id.startsWith('area-')) totals.newRegions++
          else totals.newPoints++
        }
        if (gains.length) totals.withNewTargets++
        if (process.argv.includes('--detail')) console.log(JSON.stringify({classic,label,gains}))
      }
    }
    console.log(JSON.stringify(totals))
  }
} finally { await engine.close() }
