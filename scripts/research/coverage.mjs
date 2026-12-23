#!/usr/bin/env node
// Run after data:build. Count records and exercise the real observer, including
// the effect of removing exactly one local direction while keeping networks.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'

// An optional directory supplies the built data for a second revision.
const root = process.argv[2] ?? '.'
const read = name => JSON.parse(readFileSync(resolve(root, name + '.json'), 'utf8'))
const atlas = read('public/data/atlas'), S = read('public/data/settlement')
const land = read('public/data/land'), geometry = read('public/data/geometry')
const contacts = read('data/settlement/contacts')
const roles = ['commoner', 'merchant', 'traveller', 'official', 'scholar']
const periods = [ [-3000,-1], [1,599], [600,1199], [1200,1491], [1492,1799], [1800,1899], [1900,2026] ]
const checked = c => ['passage_supports','expert_reviewed'].includes(c.verification.level)
const dirs = S.channels.filter(c => c.site)
const server = await createServer({configFile:false, server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true},logLevel:'error'})
try {
  const { buildIndex } = await server.ssrLoadModule('/src/lib/resolve.ts')
  const { buildObserver } = await server.ssrLoadModule('/src/lib/local.ts')
  const { locate } = await server.ssrLoadModule('/src/lib/settlement.ts')
  const index = buildIndex(atlas)
  const roleCounts = rows => Object.fromEntries(roles.map(r => [r,rows.filter(c => c.roles[r]).length]))
  const directions = dirs.map(c => {
    const loc = locate(S,land,c.site,c.from)
    if (loc.status !== 'ok') throw Error(c.id + ' ' + loc.status)
    const without = {...S, channels:S.channels.filter(x => x !== c)}
    const effects = {}
    for (const role of Object.keys(c.roles)) {
      const observe = s => buildObserver({index, S:s, geometry},loc.primary,c.from,role,'reconstruction','en',c.site)
      const before = observe(without), after = observe(S)
      if (!after.channels.includes(c)) throw Error(c.id + ' ineligible origin')
      effects[role] = c.targets.map(id => {
        const key = 'area-' + id
        const old = before.resolution.features.get(key), next = after.resolution.features.get(key)
        if (!next) throw Error(c.id + ' missing ' + id)
        return !old ? 'added' : old.tier !== next.tier ? 'tier changed' : 'unchanged tier'
      })
    }
    return {id:c.id, from:c.from, to:c.to, zone:loc.primary.id, targets:c.targets, effects}
  })
  const periodsSummary = periods.map(([from,to]) => {
    const within = year => from <= year && year <= to
    const cs = atlas.claims.filter(c => within(c.firstDocumentedYear))
    const local = dirs.filter(c => within(c.from))
    return {from,to,claims:cs.length,checked:cs.filter(checked).length,
      perspectives:new Set(cs.map(c=>c.perspectiveId)).size, directions:local.length, ...roleCounts(local)}
  })
  const social = new Set(atlas.perspectives.filter(p=>p.type === 'social_group').map(p=>p.id))
  const effects = directions.map(d=>Object.values(d.effects).flat())
  const summary = {claims:atlas.claims.length, checked:atlas.claims.filter(checked).length,
    socialClaims:atlas.claims.filter(c=>social.has(c.perspectiveId)).length,
    namedZonesWithSources:S.zones.filter(z=>!z.generic && (z.documentedPerspectiveId || z.roleDocumented)).length,
    sites:Object.keys(contacts.sites).length, events:contacts.events.length, directions:dirs.length,
    originZones:new Set(directions.map(d=>d.zone)).size, targets:new Set(dirs.flatMap(c=>c.targets)).size,
    roles:roleCounts(dirs),
    directionsAddingTarget:effects.filter(e=>e.includes('added')).length,
    directionsOnlyChangingTier:effects.filter(e=>!e.includes('added') && e.includes('tier changed')).length,
    directionsUnchanged:effects.filter(e=>e.every(x=>x === 'unchanged tier')).length}
  console.log(JSON.stringify({summary,periods:periodsSummary,directions},null,2))
} finally {
  await server.close()
}
