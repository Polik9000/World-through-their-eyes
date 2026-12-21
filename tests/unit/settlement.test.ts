import { describe, expect, it } from 'vitest'
// @ts-expect-error node builtin without types in the app tsconfig
import * as fs from 'node:fs'
import { cultureStrip, isLand, locate, nearestHabitable, type Land, type Settlement } from '../../src/lib/settlement'

const S = JSON.parse(fs.readFileSync('public/data/settlement.json', 'utf8')) as Settlement
const land = JSON.parse(fs.readFileSync('public/data/land.json', 'utf8')) as Land
const at = (lon: number, lat: number, y: number) => locate(S, land, { lon, lat }, y)
const name = (r: ReturnType<typeof at>) => (r.status === 'ok' ? r.primary.name.en : `[${r.status}]`)

describe('settlement: every inhabited place gets a local model (no anchors)', () => {
  it('sweep: every land point on a 2-degree grid resolves, or is explicitly uninhabited, in every sampled year', () => {
    const years = [-3000, -1000, -1, 1, 500, 1000, 1500, 1790]
    const gaps: string[] = []
    for (let lat = -84; lat <= 83; lat += 2) for (let lon = -180; lon <= 180; lon += 2) {
      const p = { lon, lat }
      if (!isLand(land, p)) continue
      for (const y of years) { const r = locate(S, land, p, y); if (r.status === 'no_model') gaps.push(`${lon},${lat}@${y}`) }
    }
    expect(gaps.slice(0, 30)).toEqual([])
  })
})
describe('settlement: examples from the brief', () => {
  it('Tenochtitlan 1500 is Mexica, 1530 Nahua under Spanish rule; Cusco 1500 is Inca; Cahokia 1100 Mississippian Cahokia', () => {
    expect(name(at(-99.13, 19.43, 1500))).toMatch(/Mexica/)
    expect(name(at(-99.13, 19.43, 1530))).toMatch(/Nahua/)
    expect(name(at(-71.97, -13.52, 1500))).toMatch(/Inca/)
    expect(name(at(-90.06, 38.66, 1100))).toMatch(/Cahokia/)
  })
  it('Athens 400 BCE and Philadelphia 1790', () => {
    expect(name(at(23.73, 37.98, -400))).toMatch(/Athenians/)
    expect(name(at(-75.16, 39.95, 1790))).toMatch(/United States/)
  })
  it('different parts of North America in 1400 give different local societies', () => {
    const names = new Set([at(-120, 45, 1400), at(-95, 30, 1400), at(-108, 36, 1400), at(-77, 43, 1400), at(-90, 38.7, 1400), at(-100, 47, 1400), at(-121, 37, 1400), at(-100, 68, 1400)].map(name))
    expect(names.size).toBeGreaterThanOrEqual(7)
  })
  it('the Sahara is inhabited (oasis and pastoral communities), and open sea, Antarctica and unsettled islands are not', () => {
    expect(at(13, 26, 100).status).toBe('ok')
    expect(at(0, 0, 500).status).toBe('ocean')
    expect(at(0, -80, 1000).status).toBe('uninhabited')
    expect(at(-155.5, 19.6, 1000 - 1).status).toBe('uninhabited')
    expect(at(-19, 65, 500).status).toBe('uninhabited')
  })
  it('there is no model beyond 2026, and the year changes the society while the place stays', () => {
    expect(at(-99.13, 19.43, 2027).status).toBe('out_of_range')
    const strip = cultureStrip(S, land, { lon: -99.13, lat: 19.43 })
    expect(strip.length).toBeGreaterThan(4)
    expect(strip[0].from).toBe(-3000)
  })
  it('an unsettled place offers the nearest place where a perspective exists', () => {
    const n = nearestHabitable(S, land, { lon: -19, lat: 65 }, 500)
    expect(n).not.toBeNull()
  })
})

describe('knowledge-area geometry', () => {
  it('every map feature (including the area features) has a finite label anchor, area and kind: the detail map places label markers from them', () => {
    const geo = JSON.parse(fs.readFileSync('public/data/geometry.json', 'utf8')) as GeoJSON.FeatureCollection
    const allAreas = geo.features.filter((f) => String(f.id).startsWith('area-'))
    const areas = allAreas.filter((f) => !String(f.id).startsWith('area-horizon-'))
    expect(allAreas.length - areas.length).toBe(7)
    expect(areas.length).toBe(S.areas.length)
    for (const f of geo.features) {
      const pr = f.properties as { label?: number[]; area?: number; kind?: string }
      expect(Array.isArray(pr.label) && pr.label.length === 2 && pr.label.every(Number.isFinite), String(f.id)).toBe(true)
      expect(Number.isFinite(pr.area) && !!pr.kind, String(f.id)).toBe(true)
    }
  })
})

describe('coastlines in the shipped land mask', () => {
  it.each([[47.51,-18.88],[44.28,-20.28],[46.33,-15.71],[48.24,-21.596],[43.316,-22.587],[49.4,-18.15],[50.105,-13.809]])('Malagasy land %f %f', (lon,lat) => {
    expect(at(lon,lat,1800)).toMatchObject({status:'ok',primary:{id:'malagasy'}})
  })
  it.each([[42,-19],[50.8,-19],[48.5,-21.6],[43.05,-22.59],[49,-25],[45,-13]])('offshore %f %f', (lon,lat) => {
    expect(at(lon,lat,1800).status).toBe('ocean')
  })
  it.each([[80.6,7.3],[138,36],[114,0],[145,-6],[-4,53],[-19,65],[175,-39],[-78,21],[101,0]])('major island %f %f', (lon,lat) => {
    expect(isLand(land,{lon,lat})).toBe(true)
    expect(at(lon,lat,1800).status).toBe('ok')
  })
})

it.each([[-71.25,46.8],[-73.57,45.51],[-38.5,-12.97],[-43.2,-22.9]])('Atlantic settlements near water %f %f', (lon,lat) => {
  expect(at(lon,lat,1700).status).toBe('ok')
})
