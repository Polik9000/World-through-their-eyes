import { afterEach, expect, it, vi } from 'vitest'
import { firstView, openView, preferences, savedView, VIEW_KEY } from '../../src/lib/preferences'
import { DEFAULT_STATE } from '../../src/lib/urlstate'

const known = (id: string) => ['rome', 'greek'].includes(id)
afterEach(() => vi.unstubAllGlobals())

it('keeps observer precision and context, but not panels or playback', () => {
  const view = { ...DEFAULT_STATE, perspectiveId: 'rome', year: 2026, featureId: 'rome', mode: 'compare' as const,
    figure: {lon: 48.265, lat: -21.596}, role: 'traveller' as const, access: 'restricted' as const }
  vi.stubGlobal('localStorage', new MapStorage())
  preferences.setItem(VIEW_KEY, savedView(view, known)!)
  expect(openView('#/', known)).toEqual({ ...view, featureId: null, mode: 'known' })
  expect(openView('#p=greek&y=-1', known)).toEqual({ ...firstView, year: -1 })
  expect(openView('#y=100', known)).toEqual({ ...DEFAULT_STATE, year: 100 })
})
class MapStorage {
  value = ''
  setItem(_: string, value: string) { this.value = value }
  getItem() { return this.value }
}
it.each(['', 'broken', 'p=gone&y=1&m=known', 'p=rome&y=0&m=known', 'p=rome&y=2027&m=known',
  'p=rome&y=-3001&m=known', 'p=rome&y=1xx&m=known', 'p=rome&y=1&m=known&fg=999,0'])('rejects invalid storage %s', raw => {
  vi.stubGlobal('localStorage', { getItem: () => raw })
  expect(openView('', known)).toEqual(firstView)
})
it('continues without browser storage', () => {
  vi.stubGlobal('localStorage', undefined)
  preferences.setItem(VIEW_KEY, 'test')
  preferences.removeItem(VIEW_KEY)
  expect(openView('', known)).toEqual(firstView)
})
