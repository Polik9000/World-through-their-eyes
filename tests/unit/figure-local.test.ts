import { describe, expect, it } from 'vitest'
// @ts-expect-error node builtin without types in the app tsconfig
import * as fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { buildIndex, compareResolutions, coverageStats, differentExtent, resolveKnowledge } from '../../src/lib/resolve'
import { figureAt, figureChangeYears } from '../../src/lib/figure'
import { catalogOf } from '../../src/lib/coverage'
import { styleCompare, styleResolution } from '../../src/lib/styles'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'
import { makeT } from '../../src/i18n'
import CompareKey, { overlayKinds } from '../../src/components/CompareKey'
import FigurePanel from '../../src/components/FigurePanel'
import { areaFeatureId, buildObserver, localIdOf, type Evidence, type LocalCtx } from '../../src/lib/local'
import { zoneOf, type Land, type Settlement } from '../../src/lib/settlement'
import { withKnowledgeSources } from '../../src/lib/knowledge/model'
import type { Atlas } from '../../src/lib/types'

const raw = normalise(loadRaw()) as Record<string, unknown>
const atlas = raw as unknown as Atlas
atlas.scenarioIndex = (raw.scenarios as { templates: any[] }).templates.map((t) => ({ id: t.id, title: t.title, role: t.role.label, regionFeatureId: t.region.featureId, validFrom: t.validFrom, validTo: t.validTo, items: t.items.length }))
const index = buildIndex(atlas)
// the app uses public/data/geometry.json (with historical helper shapes and the knowledge areas of the reconstruction layer)
const geo = JSON.parse(fs.readFileSync('public/data/geometry.json', 'utf8')) as GeoJSON.FeatureCollection
// ... and joins the sources of the knowledge model to those of the settlement data when it loads them
const S = withKnowledgeSources(JSON.parse(fs.readFileSync('public/data/settlement.json', 'utf8')) as Settlement)
const land = JSON.parse(fs.readFileSync('public/data/land.json', 'utf8')) as Land
const ctx: LocalCtx = { index, S, geometry: geo }
const ROME = { lon: 12.5, lat: 41.9 }, LUOYANG = { lon: 112.45, lat: 34.62 }, ATHENS = { lon: 23.73, lat: 37.98 }, TENOCH = { lon: -99.13, lat: 19.43 }, CHICAGO = { lon: -87.6, lat: 41.9 }, BEIJING = { lon: 116.4, lat: 39.9 }
const at = (p: { lon: number; lat: number }, y: number, role: any = 'commoner', ev: Evidence = 'reconstruction') => figureAt(ctx, land, p, y, role, ev, 'en')
const who = (p: { lon: number; lat: number }, y: number) => at(p, y).observer?.perspective.name ?? '[none]'
const nRecon = (r: ReturnType<typeof at>) => [...(r.observer?.resolution.features.values() ?? [])].filter((f) => f.status === 'reconstructed').length

describe('figure as observer: a local person, derived from place and year', () => {
  it('the person comes from who lived there: Athens, Mexica, Philadelphia, Chicago and Beijing, never a traveller or a stale perspective', () => {
    expect(who(ATHENS, -400)).toMatch(/Athenians/)
    expect(who(TENOCH, 1500)).toMatch(/Mexica/)
    expect(who({ lon: -75.16, lat: 39.95 }, 1790)).toMatch(/United States/)
    expect(who(CHICAGO, 1400)).not.toBe('[none]'); expect(who(CHICAGO, 1400)).not.toMatch(/Greek|Athen/)
    expect(who(BEIJING, 1500)).toMatch(/Ming|Chin/)
    for (const [p, y] of [[ROME, 100], [LUOYANG, 100], [CHICAGO, 1400], [BEIJING, 1500], [{ lon: 135, lat: -25 }, 1000]] as const) {
      const o = at(p, y).observer!; expect(o, `${p.lon},${p.lat}@${y}`).toBeTruthy()
      expect(o.id.startsWith('local:')).toBe(true); expect(o.resolution.exists).toBe(true)
    }
  })
  it('moving the figure Greece -> America -> Asia changes the whole perspective each time, and no step leaves the previous one behind', () => {
    const a = at(ATHENS, -400).observer!, b = at(CHICAGO, 1400).observer!, c = at(BEIJING, 1500).observer!
    expect(new Set([a.id, b.id, c.id]).size).toBe(3)
    for (const o of [b, c]) { expect(o.perspective.existsFrom).toBeLessThanOrEqual(o.year); expect(o.perspective.existsTo).toBeGreaterThanOrEqual(o.year); expect(o.resolution.features.size).toBeGreaterThan(0) }
    expect(b.zone.areaIds.length + (b.zone.polygons?.length ?? 0)).toBeGreaterThan(0)
  })
  it('at a fixed place, changing the year changes the society (Tenochtitlan 1300, 1500, 1530, 1700) and the place does not move', () => {
    const ids = [1300, 1500, 1530, 1700].map((y) => at(TENOCH, y).zone?.id)
    expect(ids.every(Boolean)).toBe(true); expect(new Set(ids).size).toBeGreaterThanOrEqual(3)
    expect(who(TENOCH, 1530)).toMatch(/Nahua|Spanish|New Spain/)
    const ys = figureChangeYears(ctx, land, TENOCH, 'commoner'); expect(ys.length).toBeGreaterThan(2); expect(ys).not.toContain(0)
    expect([...ys].sort((x, y) => (x < 0 ? x + 1 : x) - (y < 0 ? y + 1 : y))).toEqual(ys)
  })
  it('1 BCE and 1 CE are neighbouring years: both resolve, there is no year 0', () => {
    const a = at(ROME, -1), b = at(ROME, 1)
    expect(a.observer).toBeTruthy(); expect(b.observer).toBeTruthy()
    expect(a.observer!.year).toBe(-1); expect(b.observer!.year).toBe(1)
    expect(figureChangeYears(ctx, land, ROME, 'commoner').every((y) => y !== 0)).toBe(true)
  })
  it('where nobody lived there is no perspective, a reason, and (where possible) the nearest inhabited place; the model stops at 2026', () => {
    const sea = at({ lon: -30, lat: 0 }, 500); expect(sea.observer).toBeNull(); expect(sea.located.status).toBe('ocean')
    expect(at({ lon: 0, lat: -80 }, 500).observer).toBeNull()
    const ice = at({ lon: -165, lat: 20 }, 500); expect(ice.observer).toBeNull()
    expect(at({ lon: -20, lat: 65 }, 500).nearest).toBeTruthy()
    expect(at(ROME, 2027).located.status).toBe('out_of_range'); expect(at(ROME, 2027).observer).toBeNull()
  })
  it('never makes an individual traveller the local person', () => {
    const ind = new Set(atlas.perspectives.filter((p) => p.type === 'individual').map((p) => p.id))
    expect(ind.size).toBeGreaterThan(0)
    for (const z of S.zones) { if (z.documentedPerspectiveId) expect(ind.has(z.documentedPerspectiveId), z.id).toBe(false); for (const v of Object.values(z.roleDocumented ?? {})) expect(ind.has(v!), z.id).toBe(false) }
    for (const [p, y] of [[ROME, 100], [TENOCH, 1500], [{ lon: -155.5, lat: 19.6 }, 1500]] as const) for (const r of at(p, y).reports) if (ind.has(r.perspectiveId)) expect(at(p, y).observer?.id).not.toBe(r.perspectiveId)
  })
})

describe('evidence modes: reconstruction vs documented only', () => {
  it('documented-only has no estimate at all; reconstruction adds clearly marked estimates and leaves the documented part untouched', () => {
    for (const [p, y] of [[TENOCH, 1500], [CHICAGO, 1400], [ROME, 100], [BEIJING, 1500]] as const) {
      const rec = at(p, y, 'commoner', 'reconstruction'), att = at(p, y, 'commoner', 'attested')
      expect(nRecon(att), 'attested').toBe(0); expect(nRecon(rec), 'reconstruction').toBeGreaterThan(0)
      expect(coverageStats(att.observer!.resolution), 'coverageStats is documented-only in both modes').toEqual(coverageStats(rec.observer!.resolution))
      for (const f of rec.observer!.resolution.features.values()) if (f.status === 'reconstructed') { expect(['probable', 'hypothetical']).toContain(f.tier); expect(f.primary.claim.isReconstruction).toBe(true); expect(f.primary.claim.evidenceType).toBe('reasoned_inference') }
    }
  })
  it('an ordinary inhabitant is not handed the knowledge of the whole society: a merchant (with a documented trade perspective) knows more, and reaches further', () => {
    const c = at(TENOCH, 1500, 'commoner').observer!, m = at(TENOCH, 1500, 'merchant').observer!
    expect(m.documentedFrom).toContain('pochteca'); expect(c.documentedFrom).not.toContain('pochteca')
    expect(m.counts.documented + m.counts.inferred).toBeGreaterThan(c.counts.documented + c.counts.inferred)
    expect(m.counts.probable + m.counts.hypothetical).toBeGreaterThan(c.counts.probable + c.counts.hypothetical)
  })
  it('late Plains merchants can have hypothetical overseas contacts, never before the modelled network or in attested-only mode', () => {
    const north = { lon: -100, lat: 47 }, south = { lon: -100, lat: 34 }
    for (const [pos, start, areas, source] of [
      [north, 1738, ['british-isles', 'gaul-france'], 'parks-canada-forks-contact'],
      [south, 1786, ['iberia'], 'hamalainen-spanish-comanche-treaties'],
    ] as const) {
      const modern = at(pos, 1791, 'merchant').observer!, before = at(pos, start - 1, 'merchant').observer!
      const attested = at(pos, 1791, 'merchant', 'attested').observer!, ordinary = at(pos, 1791, 'commoner').observer!
      for (const area of areas) {
        const id = areaFeatureId(area), f = modern.resolution.features.get(id)
        expect(f?.tier, area).toBe('hypothetical')
        expect(f?.status, area).toBe('reconstructed')
        expect(f?.primary.claim.citations, area).toEqual([])
        expect(before.resolution.features.has(id), area).toBe(false)
        expect(attested.resolution.features.has(id), area).toBe(false)
        expect(ordinary.resolution.features.has(id), area).toBe(false)
      }
      expect(modern.backgroundRefs).toContain(source)
    }
  })
  it('generic regional models are labelled low reliability; a documented core society is not', () => {
    let n = 0
    for (let lat = -50; lat <= 60; lat += 22) for (let lon = -150; lon <= 150; lon += 25) {
      const o = at({ lon, lat }, 1000).observer; if (!o?.zone.generic) continue
      n++; expect(o.reliability, `${lon},${lat}`).toBe('low')
    }
    expect(n).toBeGreaterThan(3)
    expect(at(ROME, 100).observer!.reliability).not.toBe('low')
  })
  it('a hand-picked society is honoured while it still applies, and the chosen society is the observer', () => {
    const r = at(TENOCH, 1500); const other = r.candidates.find((z) => z.id !== r.zone!.id)
    if (other) { const p = figureAt(ctx, land, TENOCH, 1500, 'commoner', 'reconstruction', 'en', other.id); expect(p.zone!.id).toBe(other.id); expect(p.observer!.id).toBe(localIdOf(other.id)) }
    expect(figureAt(ctx, land, TENOCH, 1500, 'commoner', 'reconstruction', 'en', 'no-such-zone').zone!.id).toBe(r.zone!.id)
  })
})

describe('figure in the URL', () => {
  it('keeps the figure, role, evidence mode and a manual society, and drops malformed values', () => {
    const s = { ...DEFAULT_STATE, figure: ROME, figureLock: 'local:rome-republic-empire', evidence: 'attested' as const }
    expect(decodeState(encodeState(s))).toMatchObject({ figure: ROME, figureLock: 'local:rome-republic-empire', evidence: 'attested' })
    expect(encodeState({ ...DEFAULT_STATE, figure: ROME })).not.toMatch(/fgp=|ev=/)
    expect(decodeState('#fg=12.5,41.9&fgp=<x>').figureLock).toBeUndefined(); expect(decodeState('#ev=bogus').evidence).toBeUndefined()
    expect(decodeState(encodeState({ ...DEFAULT_STATE, figureLock: 'greek', figure: ROME }))).toMatchObject({ figureLock: 'greek' })
  })
})

describe('figure panel states', () => {
  const panel = (lang: 'en' | 'cs', o: { pos?: any; year?: number; manual?: string | null; mode?: string; ev?: Evidence }) => {
    const year = o.year ?? 100, pos = o.pos ?? ROME, ev = o.ev ?? 'reconstruction'
    return renderToStaticMarkup(createElement(FigurePanel, { onWorldview: () => {}, onInspect: () => {}, diffusion: true, onDiffusion: () => {}, t: makeT(lang), atlas, settlement: S, pos, yearLabel: String(year), role: 'commoner', evidence: ev, result: figureAt(ctx, land, pos, year, 'commoner', ev, lang), lang, mode: o.mode ?? 'known', manual: o.manual ?? null,
      onAuto: () => {}, onPick: () => {}, onFollow: () => {}, onEvidence: () => {}, onNearest: () => {}, onScenario: () => {}, onRemove: () => {} }))
  }
  it('shows who the figure is, marks it automatic, and states what is documented vs estimated and how reliable', () => {
    const h = panel('en', {})
    expect(h).toContain('figure-panel collapsed'); expect(h).toContain('aria-expanded="false"')
    expect(h).toContain('data-testid="figure-auto-badge"'); expect(h).toContain('data-status="local"'); expect(h).toContain('data-testid="figure-knowledge"'); expect(h).toContain('data-testid="figure-reliability"')
    expect(h).toContain('estimate'); expect(h).toContain('data-tier="probable"')
    expect(panel('en', { ev: 'attested' })).not.toContain('data-tier="probable"')
  })
  it('works in Czech too', () => {
    const cz = panel('cs', {}); expect(cz).toContain('Jste'); expect(cz).toContain('automaticky'); expect(cz).toContain('Spolehlivost rekonstrukce'); expect(cz).not.toContain('You are')
  })
  it('a hand-made choice is labelled as such, with a way back to automatic', () => {
    const h = panel('en', { manual: localIdOf('rome-republic-empire') }); expect(h).toContain('data-testid="figure-manual-badge"'); expect(h).toContain('data-testid="figure-auto"')
    const d = panel('en', { manual: 'greek' }); expect(d).toContain('data-status="manual-doc"'); expect(d).toContain('Chosen by hand')
  })
  it('in journey and actual the panel says the map is not the figure\'s view', () => {
    for (const mode of ['journey', 'actual']) expect(panel('en', { mode }), mode).toContain('data-testid="figure-mode-note"')
    expect(panel('en', { mode: 'known' })).not.toContain('figure-mode-note')
  })
  it('where nobody lived the panel says so and offers the nearest place', () => {
    const h = panel('en', { pos: { lon: -20, lat: 65 }, year: 500 })
    expect(h).toContain('data-status="none"'); expect(h).toContain('No local perspective here'); expect(h).toContain('figure-nearest')
  })
})

describe('comparison of reconstructed local perspectives', () => {
  const cat = catalogOf(geo)
  it('two local people can be compared; every entry that rests on an estimate is flagged, drawn lighter and dashed, and kept apart from documented relations', () => {
    const a = at(ROME, 100).observer!.resolution, b = at(LUOYANG, 100).observer!.resolution
    const state = compareResolutions(a, b), { styles } = styleCompare(a, b, 'dark', cat)
    const est = [...state].filter(([, e]) => e.recon)
    expect(est.length).toBeGreaterThan(0)
    for (const [id, e] of est) { expect(e.relation).toBe('involves_reconstruction'); for (const x of [...styles.values()].filter((v) => v.base === id)) { expect(x.pattern).toBe('recon'); expect(x.dashed).toBe(true); expect(x.opacity).toBeLessThanOrEqual(0.4) } }
    const attA = at(ROME, 100, 'commoner', 'attested').observer!.resolution, attB = at(LUOYANG, 100, 'commoner', 'attested').observer!.resolution
    expect([...compareResolutions(attA, attB).values()].some((e) => e.recon)).toBe(false)
  })
  it('the key names the estimate when one is drawn', () => {
    const a = at(ROME, 100).observer!.resolution, b = at(LUOYANG, 100).observer!.resolution, c = styleCompare(a, b, 'dark', cat).styles
    expect(overlayKinds(c, 'dark').estimate).toBe(true)
    const html = renderToStaticMarkup(createElement(CompareKey, { t: makeT('en'), theme: 'dark', overlay: true, nameA: 'A', nameB: 'B', yearA: '100', yearB: '100', entries: compareResolutions(a, b), resA: a, resB: b, stylesA: c, stylesB: styleResolution(b, 'dark', undefined, cat) }))
    expect(html).toContain('data-key="estimate"')
  })
})

describe('comparison', () => {
  const cat = catalogOf(geo)
  it('treats a part of an area and the whole area as different extents, never as shared', () => {
    expect(differentExtent('full', 'partial')).toBe(true); expect(differentExtent(undefined, 'partial')).toBe(true)
    expect(differentExtent('full', 'coastal')).toBe(true); expect(differentExtent('full', undefined)).toBe(false); expect(differentExtent('partial', 'partial')).toBe(false)
  })
  // Some formerly shared regions now resolve to specific ports or unlocated accounts.
  it.each([
    ['abbasid', 1000, ['sri-lanka']],
    ['rome', 150, ['britain', 'iberia', 'egypt', 'levant', 'italy']],
  ] as const)('draws differences in extent faint and dashed, never as plainly shared (Latin Europe 1400 vs %s %i)', (id, year, expected) => {
    const a = resolveKnowledge(index, 'latin-europe', 1400), b = resolveKnowledge(index, id, year)
    const state = compareResolutions(a, b), { styles } = styleCompare(a, b, 'dark', cat)
    const ext = [...state].filter(([, e]) => e.relation === 'same_feature_different_extent')
    expect(ext.map(([fid]) => fid)).toEqual(expect.arrayContaining([...expected]))
    // The Gulf itinerary now locates Kulam itself, not the coast of India.
    if (id === 'abbasid') expect(b.features.has('india')).toBe(false)
    for (const [id] of ext) {
      const sts = [...styles.values()].filter((x) => x.base === id); expect(sts.length, id).toBeGreaterThanOrEqual(1)
      if (sts.length === 1) { expect(sts[0].dashed, id).toBe(true); expect(sts[0].opacity, id).toBeLessThan(0.5) } // one shared drawn shape: faint and dashed
      else for (const x of sts) expect(x.opacity === 0.72, id).toBe(false) // two drawn shapes: each side on its own, nothing coloured as shared
    }
  })
  it('keeps Shendu and Daqin out of modern India and Levant shapes in the Han and Rome comparison', () => {
    const han = resolveKnowledge(index, 'han-china', 100)
    for (const id of ['india', 'levant']) expect(han.features.has(id)).toBe(false)
    for (const id of ['shendu', 'daqin-report']) {
      expect(han.features.has(id)).toBe(true)
      expect(atlas.features.find(f => f.id === id)?.geometry.type).toBe('unlocated')
    }
    const { styles } = styleCompare(han, resolveKnowledge(index, 'rome', 100), 'dark', cat)
    expect(overlayKinds(styles, 'dark')).toMatchObject({ separate: false, differ: false, both: false, extent: false })
  })
  it('retains the separate-extent and differing-class comparison with documented examples', () => {
    const a = resolveKnowledge(index, 'latin-europe', 1154), b = resolveKnowledge(index, 'norse', 1154)
    expect([...compareResolutions(a,b).values()].some(e => e.relation === 'same_feature_different_extent')).toBe(true)
    expect(overlayKinds(styleCompare(a,b,'dark',cat).styles, 'dark')).toMatchObject({ separate: true, differ: true, both: false, extent: false })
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

describe('Directed information channels', () => {
  const east = {lon:-75.16,lat:39.95}
  it('separates travel, membership and correspondence', () => {
    const target='area-british-isles'
    const plains={lon:-100,lat:47}
    const travel=at(plains,1791,'traveller').observer!
    expect(travel.reachKm).toBe(at(plains,1791,'merchant').observer!.reachKm)
    expect(travel.resolution.features.has(target)).toBe(false)
    // The letters can support a hypothesis for a traveller. Without separate
    // evidence of continuity the succession itself cannot raise that tier.
    const link=(year:number)=>{ const f=at(east,year,'traveller').observer!.resolution.features.get(target); return [f?.tier,f?.primary.claim.recon?.ring] }
    expect(link(1800)).toEqual(['hypothetical','information'])
    expect(link(1806)).toEqual(['hypothetical','information'])
    expect(at(east,1800,'merchant').observer!.resolution.features.get(target)?.tier).toBe('probable')
    expect(decodeState(encodeState({...DEFAULT_STATE,figure:east,role:'traveller'})).role).toBe('traveller')
  })
  it('does not generalise the 1710 delegation to a society, to earlier years or beyond one generation', () => {
    const person=(year:number,ev:Evidence='reconstruction') =>
      figureAt(ctx,land,{lon:-75,lat:43},year,'official',ev,'en','haudenosaunee').observer!
    expect(person(1710).zone.id).toBe('haudenosaunee')
    expect(person(1710).resolution.features.get('area-british-isles')?.tier).toBe('hypothetical')
    for(const o of [person(1709),person(1710,'attested'),person(1711,'attested')])
      expect(o.resolution.features.has('area-british-isles')).toBe(false)
    // The envoys did not forget London on their way home. As the reach of their report is only a hypothesis, the model keeps it for one generation.
    for(const year of [1711,1740]) expect(person(year).resolution.features.get('area-british-isles')).toMatchObject({tier:'hypothetical',primary:{claim:{recon:{ring:'memory',memory:{lastYear:1710}}}}})
    expect(person(1741).resolution.features.has('area-british-isles')).toBe(false)
  })
  it('dates news of the cable to the event and lets it fade within a generation', () => {
    const london={lon:-.12,lat:51.51}
    const news=(y:number)=>at(london,y,'scholar').observer!.resolution.features.get('area-northeast-woodlands')
    expect(news(1865)).toBeUndefined()
    expect(news(1866)?.tier).toBe('hypothetical')
    expect(news(1866)?.primary.claim.recon?.ring).toBe('information')
    for (const year of [1867,1896]) expect(news(year)?.primary.claim.recon?.memory?.lastYear).toBe(1866)
    expect(news(1897)).toBeUndefined()
  })
  it('distinguishes Philadelphia, Indigenous neighbours, and the Plains', () => {
    const target = 'area-british-isles'
    expect(at(east,1360,'merchant').observer?.resolution.features.has(target)).toBe(false)
    for (const year of [1700,1791,1800]) {
      const o = at(east,year,'merchant').observer!
      expect(o.resolution.features.get(target)?.primary.claim.recon?.ring).toBe('information')
      expect(o.networks.some(n=>n.id.includes('plains'))).toBe(false)
      expect(o.resolution.features.has('area-italy')).toBe(false)
      expect(at(east,year,'scholar','attested').observer!.resolution.features.has(target)).toBe(false)
    }
    const reader=at(east,1791,'scholar').observer!
    expect(reader.resolution.features.get('area-gaul-france')?.tier).toBe('probable')
    expect(reader.reachKm).toBeLessThan(500)
    const lenape=figureAt(ctx,land,east,1700,'scholar','reconstruction','en','lenape')
    expect(lenape.zone?.id).toBe('lenape')
    expect(lenape.observer!.resolution.features.has(target)).toBe(false)
  })
  it('distinguishes colonial society from Nahua intermediaries', () => {
    const target='area-iberia'
    for (const [id,tier] of [['nahua-new-spain','hypothetical'],['new-spain-colonial','probable']]) {
      const person=figureAt(ctx,land,TENOCH,1700,'official','reconstruction','en',id)
      expect(person.zone?.id).toBe(id)
      expect(person.observer?.resolution.features.get(target)?.tier).toBe(tier)
    }
    expect(at(TENOCH,1700).observer?.resolution.features.has(target)).toBe(false)
  })
  it('communication does not require travel or imply personal knowledge', () => {
    const pos={lon:47.51,lat:-18.88}
    const person=(year:number,access:LocalCtx['access'],ev:Evidence='reconstruction') =>
      figureAt({...ctx,access},land,pos,year,'commoner',ev,'cs').observer!
    const link='area-british-isles'
    expect(person(1931,'connected').resolution.features.has(link)).toBe(false)
    expect(person(1932,'connected').resolution.features.get(link)?.tier).toBe('hypothetical')
    expect(person(2026,'restricted').resolution.features.has(link)).toBe(false)
    expect(person(2026,'connected','attested').resolution.features.size).toBe(0)
    expect(person(2026,'connected').reachKm).toBe(person(2026,'restricted').reachKm)
    expect(person(2026,'connected').resolution.features.size).toBeLessThan(S.areas.length/2)
    expect(decodeState(encodeState({...DEFAULT_STATE,figure:pos,access:'connected'})).access).toBe('connected')
    expect(figureChangeYears(ctx,land,pos)).toEqual(expect.arrayContaining([1801,1850,1900,1932,1950,1960,1990,2023]))
  })
  it('compares the same sites across six inhabited continents and Madagascar', () => {
    for(const [lon,lat] of [[-75.16,39.95],[-38.43,-12.9],[12.5,41.9],[47.51,-18.88],[139.7,35.7],[151.1,-33.9],[31.23,30.04]]) {
      const series = [500,1500,1800,1900,1950,2000,2026].map(y=>{
        const o=at({lon,lat},y,'scholar').observer!
        expect(o,lon+','+lat+'@'+y).toBeTruthy()
        if(y>1800){
          expect(o.epoch).toBeDefined()
          expect(o.counts.documented).toBe(0)
          expect(o.zone.generic).toBe(true)
        }
        return [o.zone.id,o.counts.documented,o.counts.probable,o.counts.hypothetical]
      })
      if(import.meta.env.VITE_REPORT) console.log('SERIES',JSON.stringify({lon,lat,series}))
    }
  })
})
