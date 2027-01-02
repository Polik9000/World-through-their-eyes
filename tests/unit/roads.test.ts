import { expect, it } from 'vitest'
import { localNetworks, networks, roadFeatures } from '../../src/lib/roads'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'

const localRoads = (s: Parameters<typeof localNetworks>[0]) => localNetworks(s).length > 0
const cusco = {...DEFAULT_STATE, year:1450, figure:{lon:-71.97, lat:-13.52}}
it('limits the pilot to its display window and normal map', () => {
  expect(localRoads(cusco)).toBe(true)
  expect(localRoads({...cusco, year:1532})).toBe(true)
  for (const year of [1449,1533]) expect(localRoads({...cusco, year})).toBe(false)
  expect(localRoads({...cusco, mode:'compare'})).toBe(false)
})
it('prioritises the actual observer over a regional perspective', () => {
  const inca = {...cusco, perspectiveId:'inca', figure:null}
  expect(localRoads(inca)).toBe(true)
  expect(localRoads({...inca, figure:{lon:14,lat:50}})).toBe(false)
})
it('shares opt-in without changing older links', () => {
  expect(encodeState(cusco)).not.toContain('roads')
  expect(decodeState(encodeState({...cusco, roads:true})).roads).toBe(true)
})
it('never selects a sea route from an invented offshore segment', () => {
  const rome = {...cusco, year:70, perspectiveId:'rome',figure:null}
  expect(localNetworks(rome).map(n=>n.id)).toEqual(['appia','sea'])
  expect(localNetworks({...rome,year:101}).map(n=>n.id)).toEqual(['appia'])
  expect(localNetworks({...rome,figure:{lon:64,lat:11}}).map(n=>n.id)).toEqual([])
  expect(localNetworks({...rome,year:700,figure:{lon:89,lat:43}}).map(n=>n.id)).toEqual(['silk'])
})
it('shares network selection and deduplicates common endpoints', () => {
  for (const n of networks) {
    expect(decodeState(encodeState({...cusco,roads:true,network:n.id})).network).toBe(n.id)
    const features = roadFeatures(n).features
    expect(features.filter(f=>f.geometry.type==='LineString')).toHaveLength(n.routes.filter(r=>!r.pointsOnly).length)
    if (n.routes.length>1) expect(features.some(f=>f.properties.ids.includes(','))).toBe(true)
  }
})

it('retains the ports without drawing either disputed voyage', () => {
  const [sea] = localNetworks({...cusco,year:60,figure:{lon:48.33,lat:14.01}})
  expect(sea.routes).toHaveLength(2)
  expect(roadFeatures(sea).features.map(f=>f.geometry.type)).toEqual(['Point','Point','Point'])
  expect(localNetworks({...cusco,year:60,figure:{lon:54,lat:12.5}})).toEqual([])
})
it('does not export reconstructed lines in attested mode or activate a Wari city', () => {
  const [inca] = localNetworks({...cusco,evidence:'attested'})
  expect(roadFeatures(inca).features.every(f=>f.geometry.type==='Point')).toBe(true)
  expect(localNetworks(cusco)[0].routes.find(r=>r.id==='wari-site')?.pointsOnly).toBe(true)
  expect(localNetworks({...cusco,year:800})).toEqual([])
})
it('limits branches and dates by site', () => {
  const at = (lon:number,lat:number,year:number) => localNetworks({...cusco,figure:{lon,lat},year}).flatMap(n=>n.routes.map(r=>r.id))
  expect(at(93.51,42.82,700)).toEqual(['gobi','turfan'])
  expect(at(88.93,39.23,800)).toEqual(['miran'])
  expect(at(88.93,39.23,640)).toEqual([])
  expect(at(12.49,41.89,-312)).toEqual([])
  expect(at(14.25,41.08,537)).toContain('late-appia')
  expect(at(13.61,41.26,477)).toContain('campania')
})

import { entries, sources } from '../../src/lib/routeCatalogue.json'
it('keeps audit candidates separate and traceable', () => {
  expect(new Set(entries.map(e=>e.id)).size).toBe(73)
  for (const e of entries) {
    expect(sources[e.source as keyof typeof sources]).toMatch(/^https:\/\//)
    expect(e.locator).toBeTruthy()
    expect(e).not.toHaveProperty('path')
  }
})
