import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import * as fs from 'node:fs'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { buildIndex } from '../../src/lib/resolve'
import { figureAt, followPerspective, encodePos, parsePos, ROLES } from '../../src/lib/figure'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'
import { perspectiveName, CS_PERSPECTIVE_IDS } from '../../src/i18n/names'
import type { Atlas } from '../../src/lib/types'

const raw = normalise(loadRaw()) as Record<string, unknown>
const atlas = raw as unknown as Atlas
atlas.scenarioIndex = (raw.scenarios as { templates: any[] }).templates.map((t) => ({ id: t.id, title: t.title, role: t.role.label, regionFeatureId: t.region.featureId, validFrom: t.validFrom, validTo: t.validTo, items: t.items.length }))
const index = buildIndex(atlas)
const geo = JSON.parse((fs as any).readFileSync('public/data/modern_geometry.json', 'utf8')) as GeoJSON.FeatureCollection

describe('figure on the map', () => {
  it('finds documented perspectives for a place and year, and nothing where no evidence exists', () => {
    const rome = figureAt(index, geo, { lon: 12.5, lat: 41.9 }, 80, 'commoner')
    expect(rome.here.length).toBeGreaterThan(0)
    expect(rome.matches.length).toBeGreaterThan(0)
    expect(followPerspective(rome)).toBeTruthy()
    const empty = figureAt(index, geo, { lon: 12.5, lat: 41.9 }, -2900, 'commoner')
    expect(empty.matches).toEqual([]); expect(followPerspective(empty)).toBeNull()
  })
  it('offers role scenarios only for fitting role, place and year', () => {
    const merchant = figureAt(index, geo, { lon: 34.9, lat: 23.9 }, 70, 'merchant')
    expect(merchant.scenarios.map((s) => s.id)).toContain('red-sea-merchant-mariner')
    expect(figureAt(index, geo, { lon: 34.9, lat: 23.9 }, 70, 'official').scenarios).toEqual([])
    expect(figureAt(index, geo, { lon: 34.9, lat: 23.9 }, 700, 'merchant').scenarios).toEqual([])
    expect(figureAt(index, geo, { lon: 34.9, lat: 23.9 }, 70, 'commoner').collectiveOnly).toBe(true)
    expect(ROLES.length).toBe(4)
  })
  it('round-trips the figure and role in the URL and ignores malformed values', () => {
    const s = { ...DEFAULT_STATE, figure: { lon: 12.5, lat: 41.9 }, role: 'scholar' as const }
    expect(decodeState(encodeState(s))).toMatchObject({ figure: { lon: 12.5, lat: 41.9 }, role: 'scholar' })
    expect(encodeState(DEFAULT_STATE)).not.toMatch(/fg=|rl=/)
    expect(parsePos('999,5')).toBeNull(); expect(parsePos('a,b')).toBeNull(); expect(parsePos(encodePos({ lon: 1.234, lat: 2.345 }))).toEqual({ lon: 1.23, lat: 2.35 })
    expect(decodeState('#fg=1,2&rl=bogus').role).toBeUndefined()
  })
  it('has a Czech name for every perspective', () => {
    expect(atlas.perspectives.filter((p) => !CS_PERSPECTIVE_IDS.includes(p.id)).map((p) => p.id)).toEqual([])
    expect(perspectiveName(atlas.perspectives[0], 'cs').shortName).not.toBe(atlas.perspectives[0].shortName)
  })
})
