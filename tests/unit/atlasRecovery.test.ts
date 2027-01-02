import { afterEach, expect, it, vi } from 'vitest'
import { cachedJson } from '../../src/lib/jsonLoader'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'
import { roadsAtYear, type Route } from '../../src/lib/roads'

afterEach(() => { vi.unstubAllGlobals() })

it('shares requests, releases rejected loads and retains successful data', async () => {
  const request = vi.fn().mockResolvedValueOnce(new Response('', { status: 404 }))
    .mockResolvedValueOnce(new Response('[]'))
  vi.stubGlobal('fetch', request)
  const load = cachedJson<unknown[]>('stories.json')
  const first = load()
  expect(load()).toBe(first)
  await expect(first).rejects.toThrow('404')
  const next = load()
  await expect(next).resolves.toEqual([])
  expect(load()).toBe(next)
  expect(request).toHaveBeenCalledTimes(2)
})

it('bounds retries even if the server remains unavailable', async () => {
  const request = vi.fn().mockResolvedValue(new Response('', { status: 503 }))
  vi.stubGlobal('fetch', request)
  await expect(cachedJson('atlas.json')()).rejects.toThrow('503')
  expect(request).toHaveBeenCalledTimes(2)
})

it('recovers from a transient network failure', async () => {
  const request = vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(new Response('{}'))
  vi.stubGlobal('fetch', request)
  await expect(cachedJson('atlas.json')()).resolves.toEqual({})
  expect(request).toHaveBeenCalledTimes(2)
})

it('retains the annual overlay across year changes and omits it when disabled', () => {
  const state = { ...DEFAULT_STATE, ...decodeState('#p=rome&y=70&m=known&roads=1') }
  expect(decodeState(encodeState({ ...state, year: 401 }))).toMatchObject({ roads: true, year: 401 })
  expect(new URLSearchParams(encodeState({ ...state, roads: false })).has('roads')).toBe(false)
})

it('separates modelled lines from place references and gaps', () => {
  const line: Route = { id: 'sample', name: 'sample', years: [70,400], path: [[12,41],[13,42]], source: 'test', url: '' }
  expect(roadsAtYear(400,false,[line])?.routes).toContain(line)
  expect(roadsAtYear(400,true,[line])?.routes).not.toContain(line)
  for (const year of [401,700,1491]) {
    const rows = roadsAtYear(year,false,[line])?.routes
    expect(rows?.length).toBeGreaterThan(0)
    expect(rows?.every(r => r.pointsOnly)).toBe(true)
  }
  expect(roadsAtYear(1300,false,[line])).toBeUndefined()
})
