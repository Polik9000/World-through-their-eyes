import { expect, it } from 'vitest'
import { localRoads } from '../../src/lib/roads'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'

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
