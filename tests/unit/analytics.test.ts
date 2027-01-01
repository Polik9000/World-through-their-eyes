import { afterEach, beforeEach, expect, it, vi } from 'vitest'
// @ts-expect-error no node typings in the browser app
import { readFileSync } from 'node:fs'
import { choiceKey, continent, createAnalytics, period } from '../../src/lib/analytics'
import type { Loaded } from '../../src/lib/data'

const data = {
  land: JSON.parse(readFileSync('public/data/land.json', 'utf8')),
  settlement: JSON.parse(readFileSync('public/data/settlement.json', 'utf8')),
} as Loaded
const atlas = 'https://polik9000.github.io/World-through-their-eyes/'
const fetchMock = vi.fn().mockResolvedValue({})
const store = new Map<string,string>()
const names = () => fetchMock.mock.calls.map(([url]) => new URL(url).searchParams.get('p'))
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('navigator', {})
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('location', new URL(atlas + '?private=yes#fg=14.42,50.08&y=1444'))
  vi.stubGlobal('localStorage', {
    getItem: store.get.bind(store), setItem: store.set.bind(store), removeItem: store.delete.bind(store),
  })
})
afterEach(() => {
  store.clear()
  fetchMock.mockClear()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('is silent by default and never replays past choices on consent', () => {
  const a = createAnalytics('test-only')
  expect(a.status()).toBe('pending')
  a.visit(); a.year(1982); a.role('merchant'); a.copied(); a.feature('compare')
  a.choose('allow'); a.visit(); a.visit()
  vi.advanceTimersByTime(900)
  expect(names()).toEqual(['/World-through-their-eyes/'])
  expect(createAnalytics('test-only').status()).toBe('allow')
  a.choose('deny')
  a.visit(); a.feature('worldview')
  expect(createAnalytics('test-only').status()).toBe('deny')
  expect(names()).toHaveLength(1)
})

it('refuses previews, invalid accounts, privacy signals and blocked storage even after consent', () => {
  const a = createAnalytics('test-only')
  a.choose('allow')
  createAnalytics().visit()
  createAnalytics('site.example').visit()
  for (const url of ['https://example.test/World-through-their-eyes/', atlas+'preview/']) {
    vi.stubGlobal('location', new URL(url))
    a.visit()
  }
  vi.stubGlobal('location', new URL(atlas))
  for (const flag of [{ doNotTrack: '1' }, { globalPrivacyControl: true }]) {
    vi.stubGlobal('navigator', flag)
    expect(a.status()).toBe('blocked')
    a.visit(); a.feature('gallery')
  }
  vi.stubGlobal('navigator', {})
  expect(a.status()).toBe('pending')
  vi.stubGlobal('localStorage', { getItem() { throw Error('unavailable') } })
  a.choose('allow'); a.visit()
  expect(fetchMock).not.toHaveBeenCalled()
})

it('fails closed on invalid or expired decisions and honours withdrawal across tabs', () => {
  const a = createAnalytics('test-only')
  for (const bad of ['allow','allow:NaN','allow:'+(Date.now()+1000),'allow:0']) {
    store.set(choiceKey,bad)
    expect(a.status()).toBe('pending')
    a.visit()
  }
  a.choose('allow')
  a.year(1492)
  createAnalytics('test-only').choose('deny')
  vi.advanceTimersByTime(900)
  a.feature('globe')
  a.choose('allow')
  vi.advanceTimersByTime(180 * 86400000)
  a.copied()
  expect(a.status()).toBe('pending')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('sends independent broad categories once per page, except successful copies', () => {
  const a = createAnalytics('test-only')
  a.choose('allow')
  a.role('14.42,50.08'); a.role('official'); a.role('official')
  a.year(-235); a.year(1444)
  a.place(data,{lon:14.42,lat:50.08})
  a.feature('compare'); a.feature('compare')
  a.copied(); a.copied()
  vi.advanceTimersByTime(801)
  expect(names()).toEqual(['role-official','continent-europe','use-compare','link-copied','link-copied','period-500-1499'])
  for (const [url,opts] of fetchMock.mock.calls) {
    const target = new URL(url)
    expect(target.origin + target.pathname).toBe('https://test-only.goatcounter.com/count')
    expect([...target.searchParams.keys()]).toEqual(['p','rnd','e'])
    expect(target.searchParams.get('e')).toBe('1')
    expect(opts).toMatchObject({credentials:'omit',referrerPolicy:'no-referrer'})
  }
})

it('groups placements locally and skips water and ambiguous continent assignments', () => {
  expect(continent(data,{lon:66.97,lat:39.65})).toBe('asia')
  expect(continent(data,{lon:-3.01,lat:16.77})).toBe('africa')
  expect(continent(data,{lon:-99.13,lat:19.43})).toBe('north-america')
  expect(continent(data,{lon:-60,lat:-3})).toBe('south-america')
  expect(continent(data,{lon:134,lat:-25})).toBe('oceania')
  expect(continent(data,{lon:10,lat:-80})).toBe('antarctica')
  expect(continent(data,{lon:0,lat:0})).toBeUndefined()
  const polygon = [[13,49],[15,49],[15,51],[13,51]]
  const areas = ['iberia','sahara'].map(id=>({...data.settlement.areas[0],id,polygon}))
  expect(continent({...data,settlement:{...data.settlement,areas}},{lon:14.42,lat:50.08})).toBeUndefined()
})

it('never sends exact or impossible dates', () => {
  expect([-3000,-1,0,1,499,500,1499,1500,1800,1900,2000,2026,9999].map(period)).toEqual([
    'bce','bce',undefined,'1-499','1-499','500-1499','500-1499','1500-1799','1800-1899','1900-1999','2000-plus','2000-plus',undefined,
  ])
})
