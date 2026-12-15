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
import { styleCompare, styleResolution } from '../../src/lib/styles'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'
import { makeT } from '../../src/i18n'
import CompareKey, { overlayKinds } from '../../src/components/CompareKey'
import FigurePanel from '../../src/components/FigurePanel'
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
  it('moving the timeline moves the observer at the same place, and gives none where nothing is documented', () => {
    expect(followPerspective(at(ROME, 100))).toBe('rome')
    expect(followPerspective(at(ROME, -509))).toBe('rome')
    expect(followPerspective(at(ROME, -600))).toBeNull() // before the Roman perspective; no Greek colony at Rome
    expect(followPerspective(at(ROME, 800))).toBeNull() // the atlas anchors no medieval perspective at Rome
    expect(at(LUOYANG, 1200).follow).toBeNull()
  })
  it('regression: the Sahara in 100 and Rome in -600 never get a Roman or Greek perspective', () => {
    const sahara = at({ lon: 10, lat: 25 }, 100), r600 = at(ROME, -600)
    for (const r of [sahara, r600]) { expect(r.status).toBe('none'); expect(r.follow).toBeNull(); expect(r.matches.filter((m) => m.locality !== 'report')).toEqual([]) }
  })
  it('whole modern macro-regions are never local: Greece, Sicily, Anatolia, Britain, Iberia, Mesopotamia, Iceland, medieval Europe and China', () => {
    const cases: [string, { lon: number; lat: number }, number][] = [
      ['Athens -400', { lon: 23.73, lat: 37.97 }, -400], ['Sicily -400', { lon: 14, lat: 37.5 }, -400], ['Anatolia 100', { lon: 32.8, lat: 39.9 }, 100],
      ['Britain 100', { lon: -1.5, lat: 52.5 }, 100], ['Iberia 100', { lon: -3.7, lat: 40.4 }, 100], ['Mesopotamia 900', { lon: 44.4, lat: 33.3 }, 900],
      ['Iceland 1000', { lon: -19, lat: 64.9 }, 1000], ['Paris 1200', { lon: 2.35, lat: 48.85 }, 1200], ['Beijing 1200', { lon: 116.4, lat: 39.9 }, 1200],
      ['Naples 100', { lon: 14.27, lat: 40.85 }, 100], ['Tarim basin 100', { lon: 80, lat: 39 }, 100], ['Cairo 900', { lon: 31.2, lat: 30.05 }, 900],
    ]
    for (const [name, p, y] of cases) { const r = at(p, y); expect(r.status, name).toBe('none'); expect(r.follow, name).toBeNull() }
  })
  it('uses a clear "none" state where no local perspective is documented', () => {
    const andes = at({ lon: -72, lat: -13 }, 100)
    expect(andes.status).toBe('none'); expect(andes.follow).toBeNull(); expect(andes.ambiguous).toBe(false)
    expect(followPerspective(at(ROME, -2900))).toBeNull()
  })
  it('keeps the places that rest on atlas claims: Cusco 1500, Tenochtitlan 1500, Assur -800, Thebes -1400', () => {
    expect(at({ lon: -71.97, lat: -13.52 }, 1500).follow).toBe('inca')
    expect(at({ lon: -99.13, lat: 19.43 }, 1500).follow).toBe('mexica')
    expect(at({ lon: 43.26, lat: 35.46 }, -800).follow).toBe('assyria'); expect(at({ lon: 43.26, lat: 35.46 }, -900).follow).toBeNull()
    expect(at({ lon: 32.63, lat: 25.66 }, -1400).follow).toBe('egypt-new-kingdom')
    expect(at({ lon: -71.97, lat: -13.52 }, 1600).follow).toBeNull() // after the window of the claim
  })
  it('flags uncertain areas of rule as "sphere", not as home (checked with a temporary anchor)', () => {
    ANCHORS.push({ perspectiveId: 'greek', kind: 'sphere', featureIds: ['rome'], radiusKm: 50, from: -800, to: -30, basis: { en: 'test', cs: 'test' }, evidence: [], gap: 'test' })
    try { const r = at(ROME, -600); expect(r.status).toBe('sphere'); expect(r.follow).toBe('greek') } finally { ANCHORS.pop() }
  })
  it('asks the person to choose when two perspectives of the same rank are local (temporary anchor)', () => {
    ANCHORS.push({ perspectiveId: 'greek', kind: 'home', featureIds: ['rome'], radiusKm: 50, from: -800, to: -30, basis: { en: 'test', cs: 'test' }, evidence: [], gap: 'test' })
    try { const r = at(ROME, -100); expect(r.ambiguous).toBe(true); expect(r.matches.filter((m) => m.locality === 'home').length).toBeGreaterThan(1) } finally { ANCHORS.pop() }
    expect(at(ROME, -100).ambiguous).toBe(false)
  })
  it('roles never invent an individual: scenarios exist only where researched, the collective perspective stays', () => {
    const m = at({ lon: 34.9, lat: 23.9 }, 70, 'merchant')
    expect(m.scenarios.map((s) => s.id)).toContain('red-sea-merchant-mariner')
    for (const role of ['official', 'scholar'] as const) expect(at(ROME, 800, role).scenarios).toEqual([])
    expect(at(ROME, 100, 'official').follow).toBe('rome'); expect(at(ROME, 100, 'official').collectiveOnly).toBe(false)
  })
  it('keeps every anchor consistent with the data and its evidence', () => {
    const feat = new Map(atlas.features.map((f) => [f.id, f])), geoById = new Map(geo.features.map((f) => [String(f.id ?? f.properties?.id), f])), geoIds = new Set(geoById.keys())
    const P = new Map(atlas.perspectives.map((p) => [p.id, p])), claims = new Map((atlas.claims as any[]).map((c) => [c.id, c]))
    expect(ANCHORS.length).toBeGreaterThan(0)
    for (const a of ANCHORS) {
      const p = P.get(a.perspectiveId)!; expect(p, a.perspectiveId).toBeTruthy()
      expect(a.basis.en.length).toBeGreaterThan(10); expect(a.basis.cs.length).toBeGreaterThan(10); expect(a.gap.length).toBeGreaterThan(0)
      expect(a.from).toBeLessThanOrEqual(a.to); expect(a.from).not.toBe(0); expect(a.to).not.toBe(0)
      expect(a.from, a.perspectiveId).toBeGreaterThanOrEqual(p.existsFrom); expect(a.to, a.perspectiveId).toBeLessThanOrEqual(p.existsTo)
      expect(a.featureIds.length).toBeGreaterThan(0); expect(a.evidence.length, a.perspectiveId).toBeGreaterThan(0)
      let polygons = 0
      for (const id of a.featureIds) {
        const f = feat.get(id)!; expect(f, id).toBeTruthy(); expect(geoIds.has(id), id).toBe(true)
        const g = f.geometry.type // never a modern country outline, a schematic circle or a box
        expect(['point', 'inline'], `${id}: ${g}`).toContain(g)
        const shape = geoById.get(id)!.geometry.type
        if (shape === 'Point') { expect(a.radiusKm, id).toBeGreaterThan(0); expect(a.radiusKm, id).toBeLessThanOrEqual(50) } else { polygons++; expect(shape, id).toBe('Polygon'); expect(a.radiusKm).toBe(0) }
      }
      expect(polygons, a.perspectiveId).toBeLessThanOrEqual(1)
      for (const cid of a.evidence) {
        const c = claims.get(cid); expect(c, cid).toBeTruthy(); expect(c.perspectiveId, cid).toBe(a.perspectiveId)
        if (!a.featureIds.includes(c.featureId)) expect(a.gap, `${cid} is on ${c.featureId}, so the gap must say so`).toMatch(/claim/i)
        if (c.earliestPossibleYear != null) expect(a.from, cid).toBeGreaterThanOrEqual(c.earliestPossibleYear)
      }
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

describe('figure panel states', () => {
  const panel = (lang: 'en' | 'cs', o: { pos?: any; year?: number; locked?: string | null; mode?: string; current?: string }) => {
    const year = o.year ?? 100, pos = o.pos ?? ROME
    return renderToStaticMarkup(createElement(FigurePanel, { t: makeT(lang), atlas, pos, year, yearLabel: String(year), role: 'commoner', result: at(pos, year), current: o.current ?? 'rome', locked: o.locked ?? null, lang, mode: o.mode ?? 'known', onAuto() {}, onFollow() {}, onScenario() {}, onRemove() {} }))
  }
  it('a manual lock is shown as chosen by hand and never as the automatic local perspective', () => {
    const h = panel('en', { pos: LUOYANG, locked: 'rome', current: 'rome' })
    expect(h).toContain('data-status="locked"'); expect(h).toContain('Chosen by hand: Rome'); expect(h).toContain('not documented as local'); expect(h).toContain('Automatic choice here would be')
    expect(h).not.toContain('Local perspective:')
    const ok = panel('en', { locked: 'rome' }); expect(ok).toContain('documented as local to this place'); expect(ok).not.toContain('not documented as local')
  })
  it('without a lock the local perspective and its basis are shown, in Czech too', () => {
    const cz = panel('cs', {}); expect(cz).toContain('Místní perspektiva'); expect(cz).toContain('Strabón'); expect(cz).not.toContain('Strabo,')
    expect(panel('en', {})).toContain('Strabo')
  })
  it('in compare, journey and actual the panel says the map is not the figure\'s view', () => {
    for (const mode of ['compare', 'journey', 'actual']) { const h = panel('en', { mode, current: 'han-china' }); expect(h, mode).toContain('data-testid="figure-mode-note"'); expect(h, mode).toMatch(/not the figure(&#x27;|')s view/) }
    expect(panel('en', { mode: 'known' })).not.toContain('figure-mode-note')
  })
  it('where nothing is local the panel says so and that the map is not the figure\'s view', () => {
    const h = panel('en', { pos: { lon: 10, lat: 25 }, current: 'rome' })
    expect(h).toContain('data-status="none"'); expect(h).toContain('No local perspective is documented'); expect(h).toContain('still shows')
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
  const keyHtml = (lang: 'en' | 'cs', overlay: boolean, a: any, b: any, name = ['Han China', 'Rome'], yr = ['100 CE', '100 CE']) => {
    const cmp = compareResolutions(a, b), c = overlay ? styleCompare(a, b, 'dark', cat).styles : null
    return renderToStaticMarkup(createElement(CompareKey, { t: makeT(lang), theme: 'dark', overlay, nameA: name[0], nameB: name[1], yearA: yr[0], yearB: yr[1], entries: cmp, resA: a, resB: b,
      stylesA: c ?? styleResolution(a, 'dark', undefined, cat), stylesB: styleResolution(b, 'dark', undefined, cat) }))
  }
  it('the key names A and B with their years and explains grey', () => {
    const a = resolveKnowledge(index, 'han-china', 100), b = resolveKnowledge(index, 'rome', 100)
    const o = keyHtml('en', true, a, b)
    expect(o).toContain('Only A: Han China, 100 CE'); expect(o).toContain('Only B: Rome, 100 CE'); expect(o).toContain('not ignorance')
    const cz = keyHtml('cs', true, a, b); expect(cz).toContain('Jen A: Han China'); expect(cz).toContain('Nejde o neznalost')
    const side = keyHtml('en', false, a, b); expect(side).toContain('data-pane="A"'); expect(side).toContain('data-pane="B"'); expect(side).not.toContain('data-key="onlyA"')
  })
  it('the overlay key is read from the styles actually drawn, over many real pairs and years', () => {
    const ps = atlas.perspectives.filter((p) => p.type !== 'aggregate'), seen = { extent: 0, separate: 0, differ: 0, both: 0 }
    for (const y of [-300, 100, 1000, 1400, 1700]) for (const pa of ps) for (const pb of ps) {
      if (pa.id >= pb.id) continue
      const a = resolveKnowledge(index, pa.id, y), b = resolveKnowledge(index, pb.id, y); if (!a.exists || !b.exists) continue
      const { styles, state } = styleCompare(a, b, 'dark', cat), k = overlayKinds(styles, 'dark'), html = keyHtml('en', true, a, b, [pa.shortName, pb.shortName])
      const has = (key: string) => html.includes(`data-key="${key}"`)
      expect([has('onlyA'), has('onlyB'), has('both'), has('differ'), has('extent'), has('separate')], `${pa.id}/${pb.id} ${y}`).toEqual([k.onlyA, k.onlyB, k.both, k.differ, k.extent, k.separate])
      // independent check on the drawn shapes: a faint dashed shared shape <=> the "extent" item; hatched shared shape <=> "differ"
      const drawn = [...styles.values()].filter((s) => s.opacity > 0)
      expect(drawn.some((s) => s.color !== '#f6c453' && s.color !== '#6aa8ff' && s.dashed && s.opacity < 0.5), `${pa.id}/${pb.id} ${y} extent`).toBe(k.extent)
      expect(drawn.some((s) => s.pattern === 'hatch'), `${pa.id}/${pb.id} ${y} hatch`).toBe(k.differ)
      // a different extent with a shared drawing is never plainly shared; with different drawings it is two separate shapes: one of the two items must show
      for (const [id, e] of state) if (e.relation === 'same_feature_different_extent') {
        const vis = [...styles.values()].filter((x) => x.base === id && x.opacity > 0)
        for (const x of vis) expect(x.color === '#4cc9a4' && !(x.dashed && x.opacity < 0.5), `${pa.id}/${pb.id} ${y} ${id} drawn as plainly shared`).toBe(false)
        if (vis.length === 2) expect(k.separate, `${pa.id}/${pb.id} ${y} ${id}`).toBe(true)
        if (vis.length === 1 && vis[0].color === '#4cc9a4') expect(k.extent).toBe(true)
      }
      if (k.extent) seen.extent++; if (k.separate) seen.separate++; if (k.differ) seen.differ++; if (k.both) seen.both++
    }
    expect(seen.extent + seen.separate).toBeGreaterThan(0); expect(seen.both + seen.differ).toBeGreaterThan(0)
  })
  it('the side-by-side key lists only the classes drawn in each pane', () => {
    const a = resolveKnowledge(index, 'han-china', 100), b = resolveKnowledge(index, 'rome', 100)
    const sa = styleResolution(a, 'dark', undefined, cat), sb = styleResolution(b, 'dark', undefined, cat)
    const html = keyHtml('en', false, a, b)
    for (const [pane, st, res] of [['A', sa, a], ['B', sb, b]] as const) {
      const part = html.split(`data-pane="${pane}"`)[1].split('</ul>')[0]
      const drawn = new Set([...st.values()].filter((s) => s.opacity > 0).map((s) => res.features.get(s.base)?.cls))
      for (const c of ['visited', 'reliable', 'indirect', 'mentioned', 'legendary', 'misconception', 'documented_unknown']) expect(part.includes(`data-key="${c}"`), `${pane} ${c}`).toBe(drawn.has(c as any))
    }
  })
})
