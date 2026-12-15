import { describe, expect, it } from 'vitest'
// @ts-expect-error node builtin without types in the app tsconfig
import * as fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { buildIndex, compareResolutions, differentExtent, resolveKnowledge } from '../../src/lib/resolve'
import { figureAt, followPerspective } from '../../src/lib/figure'
import { ANCHORS } from '../../src/lib/anchors'
import { catalogOf } from '../../src/lib/coverage'
import { styleCompare } from '../../src/lib/styles'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'
import { makeT } from '../../src/i18n'
import CompareKey from '../../src/components/CompareKey'
import type { Atlas } from '../../src/lib/types'

const raw = normalise(loadRaw()) as Record<string, unknown>
const atlas = raw as unknown as Atlas
atlas.scenarioIndex = (raw.scenarios as { templates: any[] }).templates.map((t) => ({ id: t.id, title: t.title, role: t.role.label, regionFeatureId: t.region.featureId, validFrom: t.validFrom, validTo: t.validTo, items: t.items.length }))
const index = buildIndex(atlas)
// the app uses public/data/geometry.json (with historical helper shapes such as han-core)
const geo = JSON.parse(fs.readFileSync('public/data/geometry.json', 'utf8')) as GeoJSON.FeatureCollection
const ROME = { lon: 12.5, lat: 41.9 }, LUOYANG = { lon: 112.45, lat: 34.62 }
const at = (p: { lon: number; lat: number }, y: number, role: any = 'commoner') => figureAt(index, geo, p, y, role)

describe('figure as observer: local perspective', () => {
  it('Rome and Han Luoyang in the year 100 give different local perspectives, so the whole map switches', () => {
    const r = at(ROME, 100), c = at(LUOYANG, 100)
    expect(followPerspective(r)).toBe('rome'); expect(r.status).toBe('local')
    expect(followPerspective(c)).toBe('han-china'); expect(c.status).toBe('local')
    expect(resolveKnowledge(index, 'rome', 100).features.size).toBeGreaterThan(0)
  })
  it('a perspective that only wrote about the place is never chosen over a local one', () => {
    const c = at(LUOYANG, 100)
    const rome = c.matches.find((m) => m.perspectiveId === 'rome')
    expect(rome?.locality).toBe('report'); expect(c.follow).not.toBe('rome')
  })
  it('moving the timeline moves the observer at the same place', () => {
    expect(followPerspective(at(ROME, -600))).toBe('greek') // only Greek colonies in southern Italy; Rome is just a small city: sphere at best
    expect(followPerspective(at(ROME, 100))).toBe('rome')
    expect(followPerspective(at(ROME, 800))).toBe('latin-europe')
    expect(at(LUOYANG, 1200).follow).toBeNull() // Jin territory; the atlas has no Jin perspective
  })
  it('uses a clear "none" state where no local perspective is documented', () => {
    const andes = at({ lon: -72, lat: -13 }, 100)
    expect(andes.status).toBe('none'); expect(andes.follow).toBeNull(); expect(andes.ambiguous).toBe(false)
    expect(followPerspective(at(ROME, -2900))).toBeNull()
  })
  it('flags uncertain areas of rule as "sphere", not as home', () => {
    const sahara = at({ lon: 10, lat: 25 }, 100)
    expect(sahara.status).toBe('sphere'); expect(sahara.follow).toBe('rome')
    expect(at({ lon: 14, lat: 37.5 }, -400).status).toBe('sphere') // Greek colonies in Sicily, Rome not yet there
  })
  it('asks the person to choose when two perspectives of the same rank are local', () => {
    ANCHORS.push({ perspectiveId: 'greek', kind: 'home', featureIds: ['greece'], from: -800, to: -30, basis: 'test' }, { perspectiveId: 'rome', kind: 'home', featureIds: ['greece'], from: -146, to: -30, basis: 'test' })
    try { const r = at({ lon: 23.7, lat: 37.97 }, -100); expect(r.ambiguous).toBe(true); expect(r.matches.filter((m) => m.locality === 'home').length).toBeGreaterThan(1) }
    finally { ANCHORS.splice(-2, 2) }
    expect(at({ lon: 23.7, lat: 37.97 }, -300).ambiguous).toBe(false)
  })
  it('roles never invent an individual: scenarios exist only where researched, the collective perspective stays', () => {
    const m = at({ lon: 34.9, lat: 23.9 }, 70, 'merchant')
    expect(m.scenarios.map((s) => s.id)).toContain('red-sea-merchant-mariner')
    for (const role of ['official', 'scholar'] as const) expect(at(ROME, 800, role).scenarios).toEqual([])
    expect(at(ROME, 800, 'official').follow).toBe('latin-europe'); expect(at(ROME, 800, 'official').collectiveOnly).toBe(false)
  })
  it('keeps every anchor consistent with the data', () => {
    const feat = new Set(atlas.features.map((f) => f.id)), geoIds = new Set(geo.features.map((f) => String(f.id ?? f.properties?.id)))
    const P = new Map(atlas.perspectives.map((p) => [p.id, p]))
    for (const a of ANCHORS) {
      const p = P.get(a.perspectiveId)!; expect(p, a.perspectiveId).toBeTruthy()
      expect(a.basis.length).toBeGreaterThan(10); expect(a.from).toBeLessThanOrEqual(a.to); expect(a.from).not.toBe(0); expect(a.to).not.toBe(0)
      expect(a.from, a.perspectiveId).toBeGreaterThanOrEqual(p.existsFrom); expect(a.to, a.perspectiveId).toBeLessThanOrEqual(p.existsTo)
      for (const f of a.featureIds) { expect(feat.has(f), f).toBe(true); expect(geoIds.has(f), f).toBe(true) }
      expect(a.featureIds.length + (a.places?.length ?? 0)).toBeGreaterThan(0)
    }
  })
  it('keeps the manual choice in the URL and drops malformed values', () => {
    const s = { ...DEFAULT_STATE, figure: ROME, figureLock: 'greek' }
    expect(decodeState(encodeState(s))).toMatchObject({ figure: ROME, figureLock: 'greek' })
    expect(encodeState({ ...DEFAULT_STATE, figureLock: 'greek' })).not.toMatch(/fgp=/)
    expect(decodeState('#fg=12.5,41.9&fgp=<x>').figureLock).toBeUndefined()
    expect(encodeState({ ...DEFAULT_STATE, figure: ROME })).not.toMatch(/fgp=/)
  })
})

describe('comparison', () => {
  const cat = catalogOf(geo)
  it('treats a part of an area and the whole area as different extents, never as shared', () => {
    expect(differentExtent('full', 'partial')).toBe(true); expect(differentExtent(undefined, 'partial')).toBe(true)
    expect(differentExtent('full', 'coastal')).toBe(true); expect(differentExtent('full', undefined)).toBe(false); expect(differentExtent('partial', 'partial')).toBe(false)
  })
  it('draws entries of different extent faint and dashed, never as plainly shared (Latin Europe 1400 vs Abbasid 1000)', () => {
    const a = resolveKnowledge(index, 'latin-europe', 1400), b = resolveKnowledge(index, 'abbasid', 1000)
    const state = compareResolutions(a, b), { styles } = styleCompare(a, b, 'dark', cat)
    const ext = [...state].filter(([, e]) => e.relation === 'same_feature_different_extent')
    expect(ext.length).toBeGreaterThanOrEqual(5)
    for (const [id] of ext) {
      const sts = [...styles.values()].filter((x) => x.base === id); expect(sts.length, id).toBeGreaterThanOrEqual(1)
      if (sts.length === 1) { expect(sts[0].dashed, id).toBe(true); expect(sts[0].opacity, id).toBeLessThan(0.5) } // one shared drawn shape: faint and dashed
      else for (const x of sts) expect(x.opacity === 0.72, id).toBe(false) // two drawn shapes: each side on its own, nothing coloured as shared
    }
  })
  it('Rome and Han 100 differ in extent for at least one shared name, and that is reported', () => {
    const state = compareResolutions(resolveKnowledge(index, 'han-china', 100), resolveKnowledge(index, 'rome', 100))
    expect([...state.values()].some((e) => e.relation === 'same_feature_different_extent')).toBe(true)
  })
  it('the key names A and B with their years and explains grey, shown only for the shadings present', () => {
    const a = resolveKnowledge(index, 'han-china', 100), b = resolveKnowledge(index, 'rome', 100), cmp = compareResolutions(a, b)
    const html = (lang: 'en' | 'cs', overlay: boolean, entries = cmp) => renderToStaticMarkup(createElement(CompareKey, { t: makeT(lang), theme: 'dark', overlay, nameA: 'Han China', nameB: 'Rome', yearA: '100 CE', yearB: '100 CE', entries, resA: a, resB: b }))
    const o = html('en', true)
    expect(o).toContain('Only A: Han China, 100 CE'); expect(o).toContain('Only B: Rome, 100 CE'); expect(o).toContain('not ignorance'); expect(o).toContain('data-key="extent"')
    const cz = html('cs', true); expect(cz).toContain('Jen A: Han China'); expect(cz).toContain('Nejde o neznalost')
    expect(html('en', true, new Map())).not.toContain('data-key="extent"')
    const side = html('en', false); expect(side).toContain('data-pane="A"'); expect(side).toContain('data-pane="B"'); expect(side).not.toContain('data-key="onlyA"')
  })
})
