// Spatial regression tests: historical regions must not carry unrelated overseas polygons, and a claim's `coverage`
// must select a geometry that matches it. Regression for the bug where Ancient Greece (300 BCE) coloured French Guiana.
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { buildIndex, resolveKnowledge } from '../../src/lib/resolve'
// @ts-expect-error plain ESM script modules
import { validateAtlas, specHash, scriptHash } from '../../scripts/lib/checks.mjs'
import { isEarthReferenced } from '../../src/lib/types'
import { catalogOf, drawTarget } from '../../src/lib/coverage'
import { simpleAtlas, styleCompare, styleResolution } from '../../src/lib/styles'
import { compareResolutions } from '../../src/lib/resolve'
import { claim, syntheticAtlas } from '../fixtures/synthetic'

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
  const cat = catalogOf({ features: [...byId.values()] as never })
  it('a coastal band exists for every polygon that a coastal claim uses, and is smaller than the shape', () => {
    for (const c of data.claims) {
      if (c.coverage !== 'coastal') continue
      const f = spec.get(c.featureId)!; const g = byId.get(c.featureId)!
      if (!g || !['Polygon', 'MultiPolygon'].includes(g.geometry.type)) continue
      const band = byId.get(`${c.featureId}~coastal`); expect(band, `${c.id} needs ${c.featureId}~coastal`).toBeTruthy()
      if (f.geometry.type === 'countries') expect(polygons(band!.geometry).reduce((n, p) => n + area(p), 0)).toBeLessThanOrEqual(polygons(g.geometry).reduce((n, p) => n + area(p), 0) * 1.05)
    }
  })
  it('point variants exist only for features with a declared anchor (no arbitrary representative points)', () => {
    for (const [id, f] of byId) if (id.endsWith('~point')) expect((spec.get(f.properties.base as string)!.geometry as { anchor?: unknown }).anchor, id).toBeTruthy()
  })
  it('drawTarget narrows by coverage and never silently falls back to the full polygon', () => {
    expect(drawTarget('gaul', 'coastal', cat)).toMatchObject({ id: 'gaul~coastal', narrowed: true, unresolved: false })
    expect(drawTarget('gaul', 'full', cat)).toMatchObject({ id: 'gaul', narrowed: false })
    expect(drawTarget('gaul', 'partial', cat)).toMatchObject({ id: 'gaul', narrowed: false })
    expect(drawTarget('gaul', 'local', cat)).toMatchObject({ id: 'gaul', unresolved: true }) // no sourced anchor: outline only
    expect(drawTarget('gaul', 'point', cat).unresolved).toBe(true)
    expect(drawTarget('massalia', 'point', cat)).toMatchObject({ id: 'massalia', unresolved: false }) // a point feature needs no narrowing
    expect(drawTarget('okeanos', 'point', cat)).toMatchObject({ unresolved: false }) // unlocated: nothing is drawn at all
  })
  it('every production claim resolves to a drawn target that matches its coverage', () => {
    for (const c of data.claims) { const t = drawTarget(c.featureId, c.coverage, cat); if (t.narrowed) expect(cat.have.has(t.id), c.id).toBe(true) }
  })
  it.each(['documented_unknown','legendary','misconception'] as const)('simple atlas never fills %s as known', knowledgeType => {
    const atlas = syntheticAtlas([claim({ id:'c1', perspectiveId:'synthetic-empire', featureId:'synthetic-a', knowledgeType, firstDocumentedYear:10, coverage:'full' })])
    const r = resolveKnowledge(buildIndex(atlas), 'synthetic-empire', 50)
    const full = styleResolution(r, 'light', undefined, cat)
    const simple = simpleAtlas(full, r, 'light')
    expect(simple.get('synthetic-a')).toMatchObject({opacity:0, tone:'outline', dashed:false, pattern:''})
    expect(full.get('synthetic-a')!.pattern).not.toBe('')
    expect([...simple.keys()]).toEqual([...full.keys()])
  })
  it('an unresolved claim is drawn as an unfilled dashed outline, not a full-colour polygon', () => {
    const atlas = syntheticAtlas([claim({ id: 'c1', perspectiveId: 'synthetic-empire', featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: 0 + 10, coverage: 'local' })])
    const r = resolveKnowledge(buildIndex(atlas), 'synthetic-empire', 50)
    const catA = catalogOf({ features: [{ id: 'synthetic-a', geometry: { type: 'Polygon' } }] })
    const st = styleResolution(r, 'dark', undefined, catA).get('synthetic-a')!
    expect(simpleAtlas(new Map([['synthetic-a', st]]), r, 'dark').get('synthetic-a')).toMatchObject({opacity:0, tone:'outline'})
    expect(st.opacity).toBe(0); expect(st.dashed).toBe(true); expect(st.unresolved).toBe(true)
  })
})

describe('overlay comparison respects each side\'s coverage', () => {
  const cat = { have: new Set(['synthetic-a', 'synthetic-a~coastal', 'synthetic-b']), points: new Set<string>() }
  const mk = (ca: 'coastal' | 'full', cb: 'coastal' | 'full') => {
    const atlas = syntheticAtlas([
      claim({ id: 'a1', perspectiveId: 'synthetic-empire', featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: 150, coverage: ca }),
      claim({ id: 'b1', perspectiveId: 'synthetic-kingdom', featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: 150, coverage: cb }),
    ]); const idx = buildIndex(atlas)
    return { a: resolveKnowledge(idx, 'synthetic-empire', 200), b: resolveKnowledge(idx, 'synthetic-kingdom', 200) }
  }
  it('coastal knowledge versus whole-region knowledge of the same feature is NOT drawn as shared', () => {
    const { a, b } = mk('coastal', 'full')
    const { styles, state } = styleCompare(a, b, 'dark', cat)
    expect(styles.get('synthetic-a~coastal')?.color).not.toBe(styles.get('synthetic-a')?.color)
    expect([...styles.keys()].sort()).toEqual(['synthetic-a', 'synthetic-a~coastal'])
    expect(state.get('synthetic-a')!.relation).toBe('same_feature_different_extent')
  })
  it('both coastal: shared, drawn on the coastal band only (the full polygon is not coloured)', () => {
    const { a, b } = mk('coastal', 'coastal'); const { styles } = styleCompare(a, b, 'dark', cat)
    expect([...styles.keys()]).toEqual(['synthetic-a~coastal'])
  })
  it('both full: shared on the whole shape', () => {
    const { a, b } = mk('full', 'full'); const { styles, state } = styleCompare(a, b, 'dark', cat)
    expect([...styles.keys()]).toEqual(['synthetic-a']); expect(state.get('synthetic-a')!.relation).toBe('both_agree')
  })
  it('compareResolutions reports the extent difference without needing geometry', () => {
    const { a, b } = mk('coastal', 'full'); expect(compareResolutions(a, b).get('synthetic-a')!.relation).toBe('same_feature_different_extent')
  })
})

describe('geometry reproducibility and the weakest former circles', () => {
  const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
  const errs = (d: unknown) => (validateAtlas(d) as { errors: string[] }).errors
  it('the committed geometry file carries the hashes of the specs and script it was built from', () => {
    const m = (data.modernGeometry as { meta?: { specHash: string; scriptSha256: string } }).meta!
    expect(m.specHash).toBe(specHash(data.features)); expect(m.scriptSha256).toBe(scriptHash())
  })
  it('validation fails when a geometry spec changes without regenerating modern_geometry.json', () => {
    const d = clone(data); d.modernGeometry = data.modernGeometry
    d.features.find((f: { id: string }) => f.id === 'gaul').geometry.home = [-5, 41, 9, 52]
    expect(errs(d).some((e) => /stale/.test(e))).toBe(true)
  })
  it('Guanahani is unlocated and disputed (no circle), and the Indian Ocean and island groups are not discs', () => {
    expect(spec.get('guanahani')!.geometry.type).toBe('unlocated'); expect(byId.has('guanahani')).toBe(false)
    for (const id of ['indian-ocean', 'atlantic-ocean', 'azores-madeira', 'lesser-antilles']) expect(spec.get(id)!.geometry.type, id).not.toBe('circle')
    expect(data.features.filter((f: { geometry: { type: string } }) => f.geometry.type === 'circle').length).toBeLessThanOrEqual(10)
  })
  it('island groups are real island outlines inside their boxes', () => {
    expect(inBox(byId.get('azores-madeira')!.geometry, [-31.5, 32.3, -16.2, 39.8])).toBe(true)
    expect(inBox(byId.get('lesser-antilles')!.geometry, [-63.6, 11.8, -59.3, 18.7])).toBe(true)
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
    expect(spec.get('atlantic-ocean')!.geometry.type).toBe('seaBox')
    const ring = data.historicalGeometry.find((h: { id: string }) => h.id === 'greek-okeanos-ring')
    expect(ring.perspectiveId).toBe('greek'); expect(ring.coordinateSpace).toBe('diagram')
    expect(ring.geometry).toBeUndefined(); expect(JSON.stringify(ring.diagram)).not.toMatch(/-?\d+\.\d+,\s*-?\d+\.\d+/) // no lon/lat pairs
    expect(isEarthReferenced(ring)).toBe(false)
    // only Earth-referenced reconstructions can reach the map layer
    const reachMap = data.historicalGeometry.filter(isEarthReferenced)
    expect(reachMap.every((h: { geometry: unknown }) => !!h.geometry)).toBe(true); expect(reachMap.some((h: { id: string }) => h.id === 'greek-okeanos-ring')).toBe(false)
    expect(ring.basis).toMatch(/does not claim that every Greek/)
    const c = data.claims.find((x: { id: string }) => x.id === 'greek-atlantic-ocean-misconception--440')
    expect(c.featureId).toBe('okeanos')
  })
})
