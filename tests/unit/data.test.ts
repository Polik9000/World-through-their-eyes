import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { validateAtlas } from '../../scripts/lib/checks.mjs'
import { buildIndex, resolveKnowledge } from '../../src/lib/resolve'
import { buildSearchIndex, search } from '../../src/lib/search'
import { routeProgress, slicePath } from '../../src/lib/transmission'

const prod = () => normalise(loadRaw())
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const errs = (d: unknown) => (validateAtlas(d) as { errors: string[] }).errors

describe('production dataset', () => {
  it('passes validation with no errors', () => { expect(errs(prod())).toEqual([]) })
  it('contains no synthetic fixture ids', () => {
    const d = prod()
    const ids = [...d.claims, ...d.perspectives, ...d.features, ...d.sources].map((x: { id: string }) => x.id)
    expect(ids.filter((i: string) => i.startsWith('synthetic-'))).toEqual([])
  })
  it('gives every claim a citation with a locator', () => {
    for (const c of prod().claims) { expect(c.citations.length).toBeGreaterThan(0); for (const ct of c.citations) expect(ct.locator.length).toBeGreaterThan(1) }
  })
  it('has no year 0 anywhere', () => {
    const d = prod()
    for (const c of d.claims) for (const k of ['earliestPossibleYear', 'latestPossibleYear', 'firstDocumentedYear', 'validUntilYear']) expect(c[k]).not.toBe(0)
    for (const p of d.perspectives) { expect(p.existsFrom).not.toBe(0); expect(p.existsTo).not.toBe(0) }
  })
  it('keeps every claim within its perspective existence', () => {
    const d = prod(); const P = new Map(d.perspectives.map((p: { id: string }) => [p.id, p]))
    for (const c of d.claims) { const p = P.get(c.perspectiveId) as { existsFrom: number; existsTo: number }; expect(c.firstDocumentedYear).toBeGreaterThanOrEqual(p.existsFrom); expect(c.firstDocumentedYear).toBeLessThanOrEqual(p.existsTo) }
  })
  it('stores historical geometry separately from modern geometry and labels it', () => {
    const d = prod()
    expect(d.historicalGeometry.length).toBeGreaterThan(0)
    for (const h of d.historicalGeometry) { expect(h.caveat.length).toBeGreaterThan(20); expect(['schematic_frame', 'size_illustration', 'computed_inference', 'georeferenced_map_extract', 'scholarly_reconstruction', 'cosmological_diagram']).toContain(h.kind) }
  })
  it('shows meaningful change over time for Latin Europe around 1492', () => {
    const d = prod(); const idx = buildIndex(d)
    const r1470 = resolveKnowledge(idx, 'latin-europe', 1470), r1491 = resolveKnowledge(idx, 'latin-europe', 1491), r1493 = resolveKnowledge(idx, 'latin-europe', 1493)
    expect(r1470.features.get('indian-ocean')?.cls).toBe('misconception') // Ptolemy's closed sea...
    expect(r1470.features.get('indian-ocean')?.multiple).toBe(true)       // ...with Fra Mauro's conflicting map listed beside it
    expect(r1491.features.get('indian-ocean')?.cls).toBe('visited')       // Dias (1488) supersedes the misconception
    expect(r1491.features.has('cuba')).toBe(false)
    expect(r1493.features.get('cuba')?.cls).toBe('misconception')
    expect(resolveKnowledge(idx, 'latin-europe', 1510).features.get('cuba')?.cls).toBe('visited') // 'Indies' belief ends 1507
  })
  it('models Columbus: only his own claims by default, community background on request', () => {
    const idx = buildIndex(prod())
    const own = resolveKnowledge(idx, 'columbus', 1495), withC = resolveKnowledge(idx, 'columbus', 1495, { includeCommunity: true })
    expect(own.features.get('cuba')?.cls).toBe('misconception')
    expect(own.features.has('ireland')).toBe(false)
    expect(withC.features.has('ireland')).toBe(true)
    expect(withC.features.get('ireland')?.via).toBe('community')
    expect(resolveKnowledge(idx, 'columbus', 1450).exists).toBe(false)
  })
  it('marks Norse knowledge of Vinland as lost after the last record, not as unknown', () => {
    const idx = buildIndex(prod())
    expect(resolveKnowledge(idx, 'norse', 1100).features.get('northeast-north-america')?.cls).toBe('visited')
    expect(resolveKnowledge(idx, 'norse', 1400).features.has('northeast-north-america')).toBe(false)
  })
  it('keeps explicit ignorance separate from no evidence (Ptolemy, Seneca)', () => {
    const idx = buildIndex(prod())
    expect(resolveKnowledge(idx, 'ptolemy', 150).features.get('southern-africa')?.cls).toBe('documented_unknown')
    expect(resolveKnowledge(idx, 'ptolemy', 150).features.has('japan')).toBe(false)
  })
  it('does not apply to Han China features before the dynasty exists', () => { expect(resolveKnowledge(buildIndex(prod()), 'han-china', -300).exists).toBe(false) })
})

describe('invalid dataset handling', () => {
  it('rejects a claim citing an unknown source', () => { const d = clone(prod()); d.claims[0].citations[0].sourceId = 'nope'; expect(errs(d).join('\n')).toMatch(/unknown source/) })
  it('rejects a claim without citations', () => { const d = clone(prod()); d.claims[0].citations = []; expect(errs(d).length).toBeGreaterThan(0) })
  it('rejects year 0', () => { const d = clone(prod()); d.claims[0].firstDocumentedYear = 0; expect(errs(d).length).toBeGreaterThan(0) })
  it('rejects a claim outside the perspective existence (individual outside lifetime)', () => {
    const d = clone(prod()); const c = d.claims.find((x: { perspectiveId: string }) => x.perspectiveId === 'columbus'); c.firstDocumentedYear = 1400; c.earliestPossibleYear = null
    expect(errs(d).join('\n')).toMatch(/outside the existence/)
  })
  it('rejects anachronistic citations', () => {
    const d = clone(prod()); const c = d.claims.find((x: { id: string }) => x.id === 'greek-egypt-visited--440'); c.firstDocumentedYear = -100
    expect(errs(d).join('\n')).toMatch(/anachronism/)
  })
  it('rejects evidence types that the cited sources cannot support', () => {
    const d = clone(prod()); const c = d.claims.find((x: { evidenceType: string }) => x.evidenceType === 'contemporary_map'); c.evidenceType = 'primary_source'
    expect(errs(d).join('\n')).toMatch(/requires a cited source of kind/)
  })
  it('detects duplicate claims and ids', () => {
    const d = clone(prod()); const dup = clone(d.claims[3]); dup.id = 'another-id'; d.claims.push(dup, clone(d.claims[2]))
    const e = errs(d).join('\n'); expect(e).toMatch(/duplicate of claim/); expect(e).toMatch(/duplicate id/)
  })
  it('rejects broken supersession and references', () => {
    const d = clone(prod()); d.claims[0].supersedes = ['missing']; d.claims[1].perspectiveId = 'nobody'; d.claims[2].featureId = 'atlantis'
    const e = errs(d).join('\n'); expect(e).toMatch(/supersedes unknown/); expect(e).toMatch(/unknown perspective/); expect(e).toMatch(/unknown feature/)
  })
  it('rejects invalid geometry (open ring, out-of-range coordinates, geometry for unlocated places)', () => {
    const d = clone(prod())
    d.modernGeometry.features[0].geometry.coordinates[0][0][0] = [999, 0]
    const e1 = errs(d).join('\n'); expect(e1).toMatch(/invalid coordinate/)
    const d2 = clone(prod()); d2.historicalGeometry[0].geometry.coordinates[0].pop(); expect(errs(d2).join('\n')).toMatch(/not closed|fewer than 4/)
    const d3 = clone(prod()); d3.modernGeometry.features.push({ type: 'Feature', id: 'waqwaq', properties: {}, geometry: { type: 'Point', coordinates: [0, 0] } }); expect(errs(d3).join('\n')).toMatch(/unlocated/)
  })
  it('rejects aggregates that include individuals and claims owned by aggregates', () => {
    const d = clone(prod()); d.perspectives.find((p: { id: string }) => p.id === 'all-peoples').members.push('columbus'); expect(errs(d).join('\n')).toMatch(/aggregates may only combine/)
  })
  it('rejects maps without a licence and modern reconstructions offered as overlays', () => {
    const d = clone(prod()); d.maps[0].image.license = ''; d.maps.find((m: { kind: string }) => m.kind === 'modern_reconstruction').overlayPolicy = 'georeferenced_overlay_allowed'
    const e = errs(d).join('\n'); expect(e).toMatch(/licence/); expect(e).toMatch(/overlays/)
  })
})

describe('search and transmissions', () => {
  const atlas = prod()
  it('finds features by modern and historical names, ignoring diacritics', () => {
    const idx = buildSearchIndex(atlas)
    expect(search(idx, 'taprobane')[0].featureId).toBe('sri-lanka')
    expect(search(idx, 'Cipango').map((h) => h.featureId)).toContain('japan')
    expect(search(idx, 'kassiterides')[0].featureId).toBe('britain')
    expect(search(idx, 'sarandib')[0].featureId).toBe('sri-lanka')
    expect(search(idx, 'x')).toEqual([])
  })
  it('computes route progress with timing uncertainty and slices paths', () => {
    const t = atlas.transmissions.find((x: { id: string }) => x.id === 'columbus-first-voyage')
    expect(routeProgress(t, 1491)).toBe(0); expect(routeProgress(t, 1493)).toBe(1)
    const mid = routeProgress(atlas.transmissions.find((x: { id: string }) => x.id === 'portuguese-india-route'), 1493)
    expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1)
    expect(slicePath([[0, 0], [10, 0], [10, 10]], 0.5)).toEqual([[0, 0], [10, 0]])
    expect(slicePath([[0, 0], [10, 0]], 0.25)).toEqual([[0, 0], [2.5, 0]])
    expect(slicePath([[0, 0], [10, 0]], 0)).toEqual([])
  })
})

describe('historical map viewer image checks', () => {
  it('accepts the declared aspect ratio and rejects a different one or a degenerate image', async () => {
    const { aspectOk } = await import('../../src/components/WorldMapViewer')
    expect(aspectOk(1920, 1063, 1920, 1063)).toBe(true)
    expect(aspectOk(1600, 886, 1920, 1063)).toBe(true) // downscaled copy
    expect(aspectOk(1, 1, 1920, 1063)).toBe(false) // a 1-pixel placeholder is not the map
    expect(aspectOk(1000, 1000, 1920, 1063)).toBe(false)
    expect(aspectOk(0, 0, 1920, 1063)).toBe(false)
  })
})
