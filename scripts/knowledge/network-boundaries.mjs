// Run after data:build. Optional argument: an older commit (same settlement data).
// Compare feature identities, since a new feature may mask a loss in the net count.
import { createHash } from 'node:crypto'
import { openEngine, ROLES, S } from './engines.mjs'
import { study, control } from './global-places.mjs'

const engine = await openEngine(process.argv[2])
try {
  const { SPOTS, PLACES } = await engine.use('/tests/fixtures/atlas-world.ts')
  const island = [[47.51,-18.88],[44.28,-20.28],[46.33,-15.71],[48.24,-21.596],
    [43.316,-22.587],[49.4,-18.15],[50.105,-13.809]]
  const points = [...SPOTS.values(), ...Object.values(PLACES),
    ...[...Object.values(study), ...Object.values(control), ...island].map(([lon,lat]) => ({lon,lat}))]
  const sites = new Map(points.map(p => [[p.lon,p.lat].join(','), p]))
  const { MODEL } = await engine.use('/src/lib/knowledge/model.ts')
  // Include the Madagascar report endpoint even when running against a pre-fix commit.
  const strict = createHash('sha256')
  const cutoffs = [...S.networks.map(n => n.to), 1861]
  const ends = [...new Set(cutoffs.flatMap(end => [end, end + MODEL.params.witnessYears]))].sort((a,b) => a-b)
  const ctx = { ...engine.ctx, classic: true, access: 'baseline' }
  console.log(engine.name, sites.size, 'sites ×', ROLES.length, 'roles')
  for (const end of ends) {
    let pairs = 0, affected = 0, lost = 0, network = 0, islandLoss = 0
    const reasons = new Map()
    for (const p of sites.values()) for (const role of ROLES) {
      for (const year of [end, end + 1]) {
        const o = engine.observe(p, year, role, { ctx, evidence: 'attested' })
        strict.update(JSON.stringify([p.lon, p.lat, year, role, o?.zone.id, [...o?.resolution.features ?? []]]))
      }
      const view = year => engine.observe(p, year, role, { ctx })
      const before = view(end), after = view(end + 1)
      if (!before || !after) continue
      pairs++
      let changed = false
      for (const [id, feature] of before.resolution.features) {
        if (after.resolution.features.has(id)) continue
        changed = true
        lost++
        const basis = feature.primary.claim.recon
        if (basis?.ring === 'network' || basis?.ring === 'network_extended') network++
        if (before.zone.areaIds.includes('madagascar') && id === 'area-swahili-coast') islandLoss++
        const key = basis?.ring === 'memory' ? 'memory' : basis?.networkId ?? basis?.ring ?? feature.status
        reasons.set(key, (reasons.get(key) ?? 0) + 1)
      }
      if (changed) affected++
    }
    console.log({ end, pairs, affected, lost, network, islandLoss, reasons: Object.fromEntries(reasons) })
  }
  console.log('Attested views', strict.digest('hex'))
} finally {
  await engine.close()
}
