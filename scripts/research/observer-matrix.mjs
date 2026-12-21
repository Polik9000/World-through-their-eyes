#!/usr/bin/env node
// Print an audit from the actual typed observer model and production data.
// Vite loads the same TS and JSON modules as the browser, without an HTTP listener.
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'))
const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }, logLevel: 'error',
})
try {
  const { buildIndex } = await server.ssrLoadModule('/src/lib/resolve.ts')
  const { buildObserver } = await server.ssrLoadModule('/src/lib/local.ts')
  const { figureAt } = await server.ssrLoadModule('/src/lib/figure.ts')
  const { horizons } = await server.ssrLoadModule('/src/lib/modern.ts')
  const S = read('settlement'), land = read('land')
  const ctx = { index: buildIndex(read('atlas')), S, geometry: read('geometry') }
  const zones = S.zones.filter(z => z.generic && z.from === 1801)
  console.log('Regional scenarios without a specific port, ordinary inhabitant, baseline access')
  console.log('year,zones,possible_only,probable,all_targets,all_probable')
  for (const year of [1801, 1850, 1900, 1925, 1945, 1950, 1960, 1975, 1990, 2000, 2026]) {
    const rows = zones.map(zone => buildObserver(ctx, zone, year, 'commoner', 'reconstruction', 'en').horizon?.areas ?? [])
    const probable = a => a.tier === 'probable'
    const n = rows.flat().filter(probable).length
    const complete = rows.filter(row => row.length === horizons.length)
    console.log([year, rows.length, rows.flat().length - n, n, complete.length, complete.filter(r => r.every(probable)).length].join(','))
  }
  console.log('At a fixed point in Rome with the same role and access')
  console.log('year,regions,continents,probable_continents,direct_only')
  for (const year of [100, 1800, 1850, 1900, 1950, 1975, 2000, 2026]) {
    const at = evidence => figureAt(ctx, land, {lon: 12.5, lat: 41.9}, year, 'commoner', evidence, 'en', null, false).observer
    const ordinary = at('reconstruction')
    const broad = ordinary.horizon?.areas ?? []
    console.log([year, ordinary.resolution.features.size - broad.length, broad.length,
      broad.filter(a => a.tier === 'probable').length, at('attested').resolution.features.size].join(','))
  }
} finally {
  await server.close()
}
