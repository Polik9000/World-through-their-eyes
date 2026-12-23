// Scenario outputs only. No population weights or historical rates are inputs.
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const dataset = JSON.parse(readFileSync('public/data/settlement.json', 'utf8'))
const server = await createServer({ configFile: false, logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
try {
  const { modernHorizon } = await server.ssrLoadModule('/src/lib/modern.ts')
  const zones = dataset.zones.filter(z => z.generic && z.from === 1801)
  const windows = JSON.parse(readFileSync('data/settlement/modern-windows.json', 'utf8'))
  const byArea = new Map(windows.flatMap(w => w.areas.map(area => [area, w.possible])))
  const groups = new Map([['all', zones]])
  for (const zone of zones) {
    const key = byArea.get(zone.areaIds[0]) ?? 'fallback'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(zone)
  }
  console.log('period_group,year,access,role,areas,possible_only,probable,all_seven_probable')
  for (const [label, group] of groups) {
    for (const year of [1801, 1850, 1870, 1900, 1950, 1975, 2000, 2026]) {
      for (const access of ['baseline','restricted','connected']) {
        for (const role of ['commoner','merchant','traveller','official','scholar']) {
          const rows = group.map(zone => modernHorizon(zone, year, role, access, [])?.areas ?? [])
          const counts = rows.map(row => row.filter(r => r.tier === 'probable').length)
          const probable = counts.reduce((x, y) => x + y, 0)
          console.log([label,year,access,role,group.length,rows.flat().length - probable,
            probable,counts.filter(n => n === 7).length].join(','))
        }
      }
    }
  }
} finally {
  await server.close()
}
