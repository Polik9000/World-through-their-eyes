// Reproduce the independent audit's coverage and provenance counts.
// Optional first argument is the original diffusion commit, before schoolReach accepted a year.
import { atlas, openEngine, table, ROLES, S } from './engines.mjs'
const engine = await openEngine()
const old = process.argv[2] ? await openEngine(process.argv[2]) : null
try {
  const { yearsBetween } = await engine.use('/src/lib/years.ts')
  const { MODEL: model } = await engine.use('/src/lib/knowledge/model.ts')
  const { schoolReach } = await engine.use('/src/lib/knowledge/schooling.ts')
  const { SPOTS } = await engine.use('/tests/fixtures/atlas-world.ts')
  const areas = S.areas.map(a => a.id)
  const legs = Object.values(model.legs).flatMap(n => n.legs)
  const copies = model.carriers.flatMap(c => c.copies)
  const rows = Object.values(model.access).flatMap(a => a.series)
  console.log({
    networks: S.networks.length, legs: legs.length, bilateral: legs.filter(l => l.direction === 'both').length,
    referenced: legs.filter(l => l.refs?.length).length, dated: legs.filter(l => l.from || l.to).length,
    datedAndReferenced: legs.filter(l => (l.from || l.to) && l.refs?.length).length,
    lineageLinks: Object.values(model.lineages.links).flat().length, lineageRefs: Object.keys(model.lineages.refs).length,
    carriers: model.carriers.length, copies: copies.length, events: copies.flatMap(k => k.events).length,
    copiesWithLongGaps: copies.filter(k => k.events.slice(1).some((e, i) => yearsBetween(k.events[i].year, e.year) > 100)).length,
    partialAreas: Object.values(model.access).filter(a => a.partial).length,
    rows: rows.length, missingCountries: rows.filter(r => r.missing).length, incompleteSchool: rows.filter(r => r.incompleteSchool).length,
  })
  // Review all claims at their evidence year wherever a named society
  // is linked. Check every retained view, not just the selected claim.
  const { buildObserver } = await engine.use('/src/lib/local.ts')
  const sampled = new Set(), linked = new Set(), visible = new Set()
  const reopened = new Set(atlas.claims.filter(c => c.verification.level === 'locator_confirmed').map(c => c.id))
  for (const zone of S.zones) {
    const perspectives = new Set([zone.documentedPerspectiveId, ...Object.values(zone.roleDocumented ?? {})])
    for (const claim of atlas.claims) {
      const y = claim.evidenceYear
      if (!perspectives.has(claim.perspectiveId) || y < zone.from || y > zone.to) continue
      linked.add(claim.id)
      for (const role of ROLES) {
        const key = [zone.id, y, role].join('|')
        if (sampled.has(key)) continue
        sampled.add(key)
        const o = buildObserver(engine.ctx, zone, y, role, 'attested', 'en')
        if (o.lineage || o.recorded.size || o.remembered.size || o.horizon || o.networkContacts.length || o.channels.length)
          throw Error('A model layer entered the documented view at ' + key)
        for (const f of o.resolution.features.values()) for (const v of f.claims) {
          const c = v.claim
          if (f.status !== 'documented' || v.state !== 'active' || c.evidenceBasis !== 'direct_evidence' ||
              !['passage_supports','expert_reviewed'].includes(c.verification.level) || c.isReconstruction)
            throw Error('Insufficient local evidence at ' + key + ' for ' + c.id)
          visible.add(c.id)
        }
      }
    }
  }
  console.log('Documented only, regional observers without a pin', {
    atlasClaims: atlas.claims.length, linkedAtEvidenceYear: linked.size, observers: sampled.size,
    distinctVisibleClaims: visible.size, reopened: reopened.size,
    reopenedLinked: [...reopened].filter(id => linked.has(id)).length,
    reopenedVisible: [...reopened].filter(id => visible.has(id)).length,
  })
  // Count chosen explanations. An uncited leg can still have general network references.
  const paths = { all:0, noLegRef:0, anyUnreferenced:0, probable:0, probableWithoutLegRef:0 }
  for (const pos of SPOTS.values()) for (const year of [-2500,-1000,-300,100,600,1000,1300,1491,1550,1700,1790]) for (const role of ROLES) {
    const o = engine.observe(pos, year, role)
    if (!o) continue
    for (const f of o.resolution.features.values()) {
      const b = f.primary.claim.recon
      if (!b?.legIndices?.length) continue
      const refs = b.legIndices.map(i => !!model.legs[b.networkId].legs[i].refs?.length)
      paths.all++
      if (!refs.every(Boolean)) paths.anyUnreferenced++
      if (!refs.some(Boolean)) paths.noLegRef++
      if (f.tier === 'probable') {
        paths.probable++
        if (!refs.some(Boolean)) paths.probableWithoutLegRef++
      }
    }
  }
  console.log('Selected paths with at least one declared leg', paths)
  const series = [['current', (a, y) => schoolReach(model, a, 'commoner', y)]]
  if (old) {
    const { MODEL } = await old.use('/src/lib/knowledge/model.ts')
    const { schoolReach: legacy } = await old.use('/src/lib/knowledge/schooling.ts')
    const oldRows = Object.values(MODEL.access).flatMap(a => a.series)
    const remote = Object.entries(MODEL.access).filter(([,a]) => a.partial)
    console.log('Original statistics', {
      staleByOverTenYears: oldRows.filter(r => r.decade - r.asOf > 10).length,
      remotePromotionsUsingBorrowedOrMissing: remote.filter(([id]) => {
        const row = legacy(MODEL, id, 'commoner').probable?.row
        return row?.borrowed || row?.missing
      }).length,
    })
    series.unshift([old.name, a => legacy(MODEL, a, 'commoner')])
  }
  table(['Commoner, statistical component only', 'Year', 'Probable', 'Possible only', 'No signal'], series.flatMap(([label, fn]) =>
    [1850,1900,1950,1960,1980,2000,2026].map(year => {
      const counts = [0,0,0]
      for (const area of areas) {
        const result = fn(area, year)
        counts[result.probable?.from <= year ? 0 : result.possible?.from <= year ? 1 : 2]++
      }
      return [label, year, ...counts]
    })))
} finally { await engine.close(); await old?.close() }
