// Spatial regression tests: historical regions must not carry unrelated overseas polygons, and a claim's `coverage`
// must select a geometry that matches it. Regression for the bug where Ancient Greece (300 BCE) coloured French Guiana.
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { buildIndex, resolveKnowledge } from '../../src/lib/resolve'
import { coverageTarget } from '../../src/components/MapView'

type Pos = [number, number]
type Feat = { id: string; properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } }
const data = normalise(loadRaw())
const geo: { features: Feat[] } = data.modernGeometry // generated reference outlines + hand-authored inline shapes, exactly as the app loads them
const byId = new Map<string, Feat>(geo.features.map((f) => [String(f.id ?? f.properties.id), f]))
const spec = new Map<string, { geometry: { type: string; allowDisjoint?: boolean } }>(data.features.map((f: { id: string; geometry: { type: string } }) => [f.id, f]))

const polygons = (g: Feat['geometry']): Pos[][][] => (g.type === 'Polygon' ? [g.coordinates as Pos[][]] : g.type === 'MultiPolygon' ? (g.coordinates as Pos[][][]) : [])
const bbox = (rings: Pos[][]) => { const b = [180, 90, -180, -90]; for (const r of rings) for (const [x, y] of r) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) } return b }
const area = (rings: Pos[][]) => { const b = bbox(rings); return (b[2] - b[0]) * (b[3] - b[1]) }
const gap = (a: number[], b: number[]) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]))
const inBox = (g: Feat['geometry'], box: number[]) => polygons(g).every((p) => { const b = bbox(p); return b[0] >= box[0] && b[1] >= box[1] && b[2] <= box[2] && b[3] <= box[3] })

describe('modern-outline features carry no unrelated overseas polygons', () => {
  it('every country-outline feature is one connected region (no component > 6° from the main body) unless explicitly a multi-island group', () => {
    for (const f of data.features) {
      if (f.geometry.type !== 'countries' || f.geometry.allowDisjoint) continue
      const g = byId.get(f.id)!; const ps = polygons(g.geometry).map(bbox).sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))
      for (const p of ps.slice(1)) expect(gap(ps[0], p), `${f.id} has a component far from its main body`).toBeLessThanOrEqual(6)
    }
  })
  const REGION: Record<string, [number, number, number, number]> = {
    gaul: [-6, 41, 9, 52], iberia: [-11, 35, 5, 45], britain: [-11, 49, 3, 61], ireland: [-11, 51, -5, 56], italy: [6, 36, 19, 48],
    scandinavia: [4, 54, 32, 72], germania: [5, 47, 20, 56], japan: [128, 30, 146, 42], india: [60, 5, 98, 38], greece: [19, 34, 30, 42],
  }
  for (const [id, box] of Object.entries(REGION)) it(`${id} stays inside its home region`, () => { expect(inBox(byId.get(id)!.geometry, box)).toBe(true) })
  it('Gaul contains no French Guiana, Caribbean, Indian Ocean or Pacific territory', () => {
    for (const p of polygons(byId.get('gaul')!.geometry)) { const b = bbox(p); expect(b[0] > -6 && b[2] < 10 && b[1] > 41 && b[3] < 52).toBe(true) }
  })
  it('Iberia has no Canary, Madeira or Azores components; Scandinavia no Svalbard or Jan Mayen; Japan no Ryukyu or Hokkaido', () => {
    for (const p of polygons(byId.get('iberia')!.geometry)) expect(bbox(p)[0]).toBeGreaterThan(-11)
    for (const p of polygons(byId.get('scandinavia')!.geometry)) expect(bbox(p)[3]).toBeLessThan(72)
    for (const p of polygons(byId.get('japan')!.geometry)) { const b = bbox(p); expect(b[0]).toBeGreaterThan(128); expect(b[3]).toBeLessThan(42) }
  })
  it('records, in features.json, the reason for every clipped country outline', () => {
    for (const f of data.features) if (f.geometry.home || f.geometry.exclude) expect(f.geometryNotes, f.id).toMatch(/excluded|removed|overseas/i)
  })
})

describe('claim coverage selects a matching geometry', () => {
  const have = new Set(byId.keys())
  it('every polygon feature has coastal and point variants and they lie within the base shape bounds', () => {
    for (const f of data.features) {
      if (!['countries', 'circle'].includes(f.geometry.type)) continue
      const pt = byId.get(`${f.id}~point`); expect(pt, `${f.id}~point`).toBeTruthy()
      const base = bbox(polygons(byId.get(f.id)!.geometry).flat()); const c = pt!.geometry.coordinates as Pos
      expect(c[0] >= base[0] && c[0] <= base[2] && c[1] >= base[1] && c[1] <= base[3]).toBe(true)
    }
  })
  it('a coastal band is much smaller than the shape it is derived from', () => {
    for (const f of data.features) {
      const band = byId.get(`${f.id}~coastal`); if (!band || f.geometry.type !== 'countries') continue
      const a = polygons(band.geometry).reduce((s, p) => s + area(p), 0), full = polygons(byId.get(f.id)!.geometry).reduce((s, p) => s + area(p), 0)
      expect(a, f.id).toBeLessThanOrEqual(full * 1.05)
    }
  })
  it('selects the variant by coverage and falls back to the full shape', () => {
    expect(coverageTarget('gaul', 'coastal', have)).toBe('gaul~coastal')
    expect(coverageTarget('gaul', 'point', have)).toBe('gaul~point')
    expect(coverageTarget('gaul', 'local', have)).toBe('gaul~point')
    expect(coverageTarget('gaul', 'full', have)).toBe('gaul')
    expect(coverageTarget('gaul', 'partial', have)).toBe('gaul')
    expect(coverageTarget('tyre', 'coastal', have)).toBe('tyre')
  })
  it('every claim with coastal/point/local coverage on a polygon feature has a variant to draw', () => {
    for (const c of data.claims) {
      if (!['coastal', 'point', 'local'].includes(c.coverage)) continue
      const f = spec.get(c.featureId)!; if (!['countries', 'circle', 'inline'].includes(f.geometry.type)) continue
      const isPoly = f.geometry.type !== 'inline' || ['Polygon', 'MultiPolygon'].includes((f.geometry as unknown as { geojson: { type: string } }).geojson.type)
      if (isPoly) expect(have.has(`${c.featureId}~${c.coverage === 'coastal' ? 'coastal' : 'point'}`), c.id).toBe(true)
    }
  })
})

describe('Ancient Greece around 300 BCE', () => {
  const idx = buildIndex(data), r = resolveKnowledge(idx, 'greek', -300)
  it('records a documented Greek presence at Massalia, not across the whole of Gaul', () => {
    expect(r.features.get('massalia')?.cls).toBe('visited')
    expect(r.features.get('gaul')?.cls).toBe('indirect')
    expect(byId.get('massalia')!.geometry.type).toBe('Point')
  })
  it('treats Okeanos as a cosmological belief in reconstruction space, not a circle on the modern map', () => {
    expect(spec.get('okeanos')!.geometry.type).toBe('unlocated')
    expect(byId.has('okeanos')).toBe(false)
    expect(spec.get('atlantic-ocean')!.geometry.type).toBe('inline')
    expect(data.historicalGeometry.some((h: { id: string; perspectiveId: string }) => h.id === 'greek-okeanos-ring' && h.perspectiveId === 'greek')).toBe(true)
    const c = data.claims.find((x: { id: string }) => x.id === 'greek-atlantic-ocean-misconception--440')
    expect(c.featureId).toBe('okeanos')
  })
})
