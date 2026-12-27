// A paired removal test. Keep all other routes, including other dated events, intact.
// Each target of each eligible role is counted at most once at the start of the episode.
import { openEngine, ROLES, strength, table } from './engines.mjs'

const engine = await openEngine()
try {
  const { MODEL } = await engine.use('/src/lib/knowledge/model.ts')
  const rows = []
  for (const event of MODEL.hubs.filter(c => c.event)) {
    const without = { ...MODEL, hubs: MODEL.hubs.filter(c => c !== event) }
    const changes = []
    for (const classic of [true, false]) {
      let queried = 0, visible = 0, lost = 0
      for (const role of ROLES) {
        const sample = (options = {}, evidence = 'reconstruction') =>
          engine.observe(event.site, event.from, role, { ctx: { ...engine.ctx, classic, ...options }, evidence })
        const full = sample()
        if (!full) throw Error('Missing observer at ' + event.id)
        const eligible = !!event.roles[role]
        // The panel retains the local background for other audiences, labelled context only.
        // Check the actual map for changes to any target, including continental side effects.
        const fingerprint = o => JSON.stringify([...o.resolution.features].map(([key, f]) =>
          [key, strength(f), f.primary.claim.recon?.ring]).sort(([a],[b]) => a.localeCompare(b)))
        for (const access of ['baseline','connected','restricted']) {
          if (eligible && access !== 'restricted') continue
          if (fingerprint(sample({ access })) !== fingerprint(sample({ access, model: without })))
            throw Error([event.id, role, access, classic, 'map changed for excluded role or access'].join(' '))
        }
        const strict = sample({}, 'attested')
        if (strict.channels.length || fingerprint(strict) !== fingerprint(sample({ model: without }, 'attested')))
          throw Error('Event escaped documentary filter at ' + event.id)
        if (!eligible) continue
        if (!full.channels.includes(event)) throw Error('Event missing at ' + event.id)
        const removed = sample({ model: without })
        if (removed.channels.includes(event)) throw Error('Removal failed at ' + event.id)
        for (const target of event.targets) {
          queried++
          if (!full.resolution.features.has('area-' + target)) continue
          visible++
          if (!removed.resolution.features.has('area-' + target)) lost++
        }
      }
      changes.push(queried, visible, lost)
    }
    rows.push([event.id, event.from, ...changes])
  }
  console.log('# Individual removal of each local event\n\nCounts of eligible role and target pairs at the start year and centre of each event. Lost counts targets absent after removing only this event, irrespective of grade. Other paths can keep the target visible. For excluded roles, removing the event must preserve feature keys, grades and primary categories even at enhanced access. The same check applies to all five roles at restricted access and in documentary mode. Kilwa was revised. All other rows are new. These probes are selected from the model itself.')
  table(['Event', 'Year', 'Default queries', 'Visible', 'Lost', 'Beta queries', 'Visible', 'Lost'],
    [...rows, ['Total', '', ...Array.from({ length: 6 }, (_, j) => rows.reduce((a, r) => a + r[j + 2], 0))]])
} finally { await engine.close() }
