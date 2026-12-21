import fs from 'node:fs'
import polygonClipping from 'polygon-clipping'
import { inlineProps } from './data.mjs'

const read = name => JSON.parse(fs.readFileSync(new URL('../../data/settlement/modern-' + name + '.json', import.meta.url), 'utf8'))
const horizons = read('horizons')
const sources = read('sources')
const windows = read('windows')

/**
 * Allocate the land once, cutting the two joined continental masses at three
 * editorial seams. The rest are whole islands. These masks are contemporary
 * locators only. A continental category never enters settlement or routing.
 */
export function horizonFeatures(settlement, land) {
  const regions = new Map(horizons.map(h => [h.id, []]))
  const ids = horizons.flatMap(h => h.areas)
  if (new Set(ids).size !== ids.length || regions.size !== horizons.length ||
      ids.length !== settlement.areas.length || !settlement.areas.every(a => ids.includes(a.id))) {
    throw Error('Each settlement area must belong to exactly one broad region')
  }
  const assigned = new Set()
  for (const row of windows) {
    if (!Number.isInteger(row.possible) || !Number.isInteger(row.probable) ||
        row.possible < 1801 || row.probable > 2026 || row.possible >= row.probable || !row.areas.length)
      throw Error('Invalid regional information window')
    for (const id of row.areas) {
      if (!ids.includes(id) || assigned.has(id)) throw Error('Unknown or repeated information area ' + id)
      assigned.add(id)
    }
  }
  for (const [id, source] of Object.entries(sources)) {
    if (settlement.bibliography[id] || !source.title || !source.url?.startsWith('https://')) {
      throw Error('Duplicate or malformed modern source ' + id)
    }
    settlement.bibliography[id] = source
  }
  const add = (id, parts) => regions.get('horizon-' + id).push(...parts)
  const split = (parts, id, poly) => {
    const mask = [[...poly, poly[0]]]
    add(id, polygonClipping.intersection(parts, mask))
    return polygonClipping.difference(parts, mask)
  }
  for (const p of land.geometry.coordinates) {
    const [west, south, east, north] = p[0].reduce(([l,b,r,t],[x,y]) =>
      [Math.min(l,x), Math.min(b,y), Math.max(r,x), Math.max(t,y)], [180,90,-180,-90])
    const x = (west + east) / 2, y = (south + north) / 2
    if (west < -125 && east > -50 && south < -40 && north > 40) {
      // Darién. The rest of the line runs offshore.
      add('north-america', split([p], 'south-america', [[-125,-65],[-125,0],[-80,5],[-78,7],[-77.35,8.6],[-68,16],[-26,16],[-26,-65]]))
    } else if (west < 0 && east > 100 && south < -25 && north > 60) {
      // Strait of Gibraltar, Suez, Red Sea, then Aegean, Black Sea, Caucasus and Urals.
      const eurasia = split([p], 'africa', [[-28,-42],[-28,36],[-5.7,35.95],[11.3,37.5],[17,34],[32.3,31.4],[32.55,29.9],[34.3,27.8],[38.8,21.5],[43.3,12.5],[52,14],[58,-42]])
      add('asia', split(eurasia, 'europe', [[-27,86],[-27,34],[25,34],[26.3,39.8],[29,41.1],[30,42],[39,43.6],[48,41.4],[51.5,47],[58,52],[60,60],[67,68],[68,86]]))
    } else if (y < -60) add('antarctica', [p])
    else if (x < -168 && y > 60) add('asia', [p])
    else if ((x < -112 && y < 32) || (x >= 130 && y < 24) || (x > 108 && y < -10)) add('oceania', [p])
    else if (x < -30 || (west < -50 && north > 75)) add(y < 11.1 ? 'south-america' : 'north-america', [p])
    else if ((x < 63 && y < 12) || (x < 39 && y < 34.6) || (x < -5.7 && y < 36)) add('africa', [p])
    else if ((x < 30 && y >= 34.6) || (x < 68 && y > 60)) add('europe', [p])
    else add('asia', [p])
  }
  return horizons.map(({ id, name, label }) => {
    const geometry = { type: 'MultiPolygon', coordinates: regions.get(id) }
    if (!geometry.coordinates.length) throw Error('Empty broad region: ' + id)
    const properties = inlineProps({ id: 'area-' + id, modernName: name.en, kind: 'horizon' }, geometry)
    return { type: 'Feature', id: properties.id, geometry, properties: { ...properties, label, approximate: true } }
  })
}
