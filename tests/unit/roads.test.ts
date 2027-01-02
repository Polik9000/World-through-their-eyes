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
it('selects routes by period and proximity even between ports', () => {
  const rome = {...cusco, year:70, perspectiveId:'rome',figure:null}
  expect(localNetworks(rome).map(n=>n.id)).toEqual(['appia','sea'])
  expect(localNetworks({...rome,year:101}).map(n=>n.id)).toEqual(['appia'])
  expect(localNetworks({...rome,figure:{lon:64,lat:11}}).map(n=>n.id)).toEqual(['sea'])
  expect(localNetworks({...rome,year:700,figure:{lon:89,lat:43}}).map(n=>n.id)).toEqual(['silk'])
})
it('shares network selection and deduplicates common endpoints', () => {
  for (const n of networks) {
    expect(decodeState(encodeState({...cusco,roads:true,network:n.id})).network).toBe(n.id)
    const features = roadFeatures(n).features
    expect(features.filter(f=>f.geometry.type==='LineString')).toHaveLength(n.routes.length)
    if (n.routes.length>1) expect(features.some(f=>f.properties.index===-1)).toBe(true)
  }
})
