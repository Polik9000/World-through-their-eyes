// When a map of the world came within reach after 1800: thresholds on invented figures, then the real figures by region (data/knowledge/modern-access.json).
import { describe, expect, it } from 'vitest'
import { figuresAt, schoolReach } from '../../src/lib/knowledge/schooling'
import { MODEL, paramsWith, type AccessRow, type AreaAccess, type KnowledgeModel } from '../../src/lib/knowledge/model'
import { ROLES, type RoleId } from '../../src/lib/roles'
import { model } from '../fixtures/knowledge-world'

const row = (decade: number, low: number, high = low, o: Partial<AccessRow> = {}): AccessRow => ({ decade, low, high, ...o })
const from = (series: AccessRow[], role: RoleId, o: Partial<AreaAccess> & { connected?: boolean; params?: Partial<KnowledgeModel['params']> } = {}) => {
  const { connected, params, ...access } = o, r = schoolReach(model({ access: { a: { countries: ['X'], series, ...access } }, params }), 'a', role, connected)
  return [r.possible?.from ?? null, r.probable?.from ?? null]
}

describe('Schooling figures set the dates, the occupation sets the threshold', () => {
  const GROWING = [row(1880, 1), row(1890, 5), row(1900, 12), row(1910, 21), row(1920, 36), row(1930, 55)]
  it('each occupation is reached when schooling gets down to its position in society', () => {
    expect(Object.fromEntries(ROLES.map(r => [r, from(GROWING, r)]))).toEqual({ commoner: [1910, 1930], merchant: [1900, 1920], traveller: [1900, 1920], official: [1890, 1910], scholar: [1890, 1910] })
  })
  it('there is no fixed head start: the same occupations lie decades apart in one region and together in another', () => {
    const lead = (s: AccessRow[]) => from(s, 'commoner')[0]! - from(s, 'scholar')[0]!
    expect(lead(GROWING)).toBe(20)
    expect(lead([row(1900, 0), row(1910, 60)])).toBe(0)
    expect(lead([row(1870, 3), row(1950, 25)])).toBe(80)
  })
  it('the strongest country decides what is possible, the weakest what is probable', () => {
    expect(from([row(1900, 2, 60), row(1950, 55, 90)], 'commoner')).toEqual([1870, 1950].map(() => expect.any(Number)))
    expect(from([row(1900, 2, 60), row(1950, 55, 90)], 'commoner')).toEqual([1900, 1950])
    expect(from([row(1900, 2, 60)], 'commoner')).toEqual([1900, null])
  })
  it('radio supports a guess on its own and completes schooling, but never replaces it', () => {
    expect(from([row(1950, 5, 5, { radio: 40 })], 'commoner')).toEqual([1950, null])
    expect(from([row(1950, 25, 25, { radio: 40 })], 'commoner')).toEqual([1950, 1950])
    expect(from([row(1950, 25, 25, { radio: 19 })], 'commoner')).toEqual([1950, null])
    expect(from([row(1950, 5, 5, { radio: 5, radioHigh: 40 })], 'commoner')).toEqual([1950, null])
  })
  it('a figure borrowed from a neighbour, or one with a country missing, carries only a guess', () => {
    expect(from([row(1950, 90, 90, { borrowed: true })], 'scholar')).toEqual([1950, null])
    expect(from([row(1950, 90, 90, { missing: 1 }), row(1960, 90)], 'scholar')).toEqual([1950, 1960])
  })
  it('in a remote part of a larger country ordinary people need school and radio, and a generation in between', () => {
    const remote = [row(1920, 80, 80), row(1950, 90, 90, { radio: 50 }), row(1980, 95, 95, { radio: 90 })]
    expect(from(remote, 'commoner', { partial: true })).toEqual([1950, 1980])
    expect(from(remote, 'scholar', { partial: true })).toEqual([1920, 1920])
    expect(from(remote, 'commoner')).toEqual([1920, 1920])
  })
  it('adults of the first statistic had learnt earlier: a guess one generation back, never more', () => {
    expect(from([row(1870, 60)], 'commoner')).toEqual([1840, 1870])
    expect(from([row(1870, 40)], 'commoner')).toEqual([1870, null])
    expect(from([row(1870, 60)], 'commoner', { from: 1860 })).toEqual([1860, 1870])
    expect(from([row(1870, 60)], 'commoner', { params: { schoolBackcastYears: 0 } })).toEqual([1870, 1870])
  })
  it('literacy counts only once printed school maps are attested', () => {
    expect(from([row(1800, 70, 70, { basis: 'literacy' }), row(1820, 70, 70, { basis: 'literacy' })], 'commoner')).toEqual([1820, 1820])
    expect(from([row(1810, 70, 70, { basis: 'literacy' })], 'commoner', { params: { literacyFrom: 1815 } })).toEqual([1815, 1815])
  })
  it('a later, lower figure takes nothing back', () => {
    expect(from([row(1900, 30), row(1910, 5, 5), row(1920, 55)], 'commoner')).toEqual([1900, 1920])
  })
  it('a port of call and access to print put anybody on a level with a scholar', () => {
    expect(from(GROWING, 'commoner', { connected: true })).toEqual(from(GROWING, 'scholar'))
  })
  it('without figures there is no estimate', () => { expect(schoolReach(model(), 'a', 'scholar')).toEqual({}) })
})

describe('The figures of real regions', () => {
  const dates = (area: string, role: RoleId = 'commoner', connected = false) => { const r = schoolReach(MODEL, area, role, connected); return [r.possible?.from ?? Infinity, r.probable?.from ?? Infinity] }
  it('every region has figures and every occupation a date, and nobody is ahead of the scholars', () => {
    for (const area of Object.keys(MODEL.access)) for (const role of ROLES) {
      const [possible, probable] = dates(area, role), [first, firm] = dates(area, 'scholar')
      expect(possible, `${area} ${role}`).toBeLessThanOrEqual(2020)
      expect(possible).toBeLessThanOrEqual(probable)
      expect(first).toBeLessThanOrEqual(possible)
      expect(firm).toBeLessThanOrEqual(probable)
      expect(possible).toBeGreaterThanOrEqual(paramsWith().literacyFrom)
    }
  })
  it('regions differ by a century, and no number of years separates two occupations everywhere', () => {
    const first = Object.keys(MODEL.access).map(a => dates(a)[0])
    expect(Math.max(...first) - Math.min(...first)).toBeGreaterThanOrEqual(100)
    const leads = new Set(Object.keys(MODEL.access).map(a => dates(a)[0] - dates(a, 'scholar')[0]))
    expect(leads.size).toBeGreaterThan(5)
  })
  it('most ordinary people had been to school in North America before France, in France before Italy, in Italy before Egypt and in Egypt before the Ganges plain', () => {
    const firm = ['mid-atlantic', 'gaul-france', 'italy', 'nile-egypt', 'ganges'].map(a => dates(a)[1])
    for (let i = 1; i < firm.length; i++) expect(firm[i], String(firm)).toBeGreaterThan(firm[i - 1])
  })
  it('the engine and the explanation read the same row', () => {
    for (const [area, a] of Object.entries(MODEL.access)) for (const y of [1870, 1955, 2026]) expect(figuresAt(MODEL, area, y)).toBe(a.series.filter(r => r.decade <= y).at(-1) ?? null)
  })
  it('with every threshold at the strict end nobody gets a date earlier, at the lenient end nobody a later one', () => {
    const at = (side: 'low' | 'high') => ({ ...MODEL, params: paramsWith('schoolShare', side) })
    for (const area of Object.keys(MODEL.access)) for (const role of ROLES) {
      const [low, mid, high] = [at('low'), MODEL, at('high')].map(m => schoolReach(m, area, role)), y = (s?: { from: number }) => s?.from ?? Infinity
      expect(y(low.possible)).toBeLessThanOrEqual(y(mid.possible)); expect(y(mid.possible)).toBeLessThanOrEqual(y(high.possible))
      expect(y(low.probable)).toBeLessThanOrEqual(y(mid.probable)); expect(y(mid.probable)).toBeLessThanOrEqual(y(high.probable))
    }
  })
})
