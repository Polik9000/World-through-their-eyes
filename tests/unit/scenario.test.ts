import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { validateAtlas } from '../../scripts/lib/checks.mjs'
import { buildIndex } from '../../src/lib/resolve'
import { buildPersona } from '../../src/lib/persona'
import { compareScenarios, compareWithIndividual, defaultQuery, drawGeometry, resolveScenario, SCENARIO_CATEGORIES, weakestLevel } from '../../src/lib/scenario'
import { decodeScenarioSide, encodeScenarioSide, type ScenarioSideState } from '../../src/lib/urlstate'
import type { Atlas, ScenarioFile } from '../../src/lib/types'

const raw = normalise(loadRaw())
const atlas = raw as unknown as Atlas
const file = raw.scenarios as ScenarioFile
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const errs = (d: unknown) => (validateAtlas(d) as { errors: string[] }).errors
const q = (templateId: string, year: number, over: Record<string, unknown> = {}) => ({ ...(file.templates.some((t) => t.id === templateId) ? defaultQuery(file.templates.find((t) => t.id === templateId)!, year) : { templateId, year, literacy: 'unspecified', networks: null, hypotheticalTravel: [] }), ...over })
const run = (templateId: string, year: number, over: Record<string, unknown> = {}) => resolveScenario(file, atlas, q(templateId, year, over) as never)
const ids = (r: ReturnType<typeof run>, cat?: string) => r.items.filter((i) => !cat || i.category === cat).map((i) => i.id)

describe('scenario data', () => {
  it('ships at least four researched templates and states what is unsupported', () => {
    expect(file.templates.length).toBeGreaterThanOrEqual(4)
    expect(file.unsupportedRoles.length).toBeGreaterThanOrEqual(3)
    expect(file.unsupportedRoles.some((u) => /Moravia|Bohemia/.test(u.label))).toBe(true)
  })
  it('production data validates', () => { expect(errs(raw)).toEqual([]) })
  it('never contains authored hypothetical, probability or radius fields', () => {
    const s = JSON.stringify(file)
    expect(s).not.toMatch(/"(probability|confidencePercent|radius|radiusKm)"/)
    for (const t of file.templates) for (const i of t.items) expect((SCENARIO_CATEGORIES as readonly string[]).includes(i.category) && i.category !== ('user_hypothetical' as never)).toBe(true)
  })
  it('every template states a gap, and no gap cites a source as evidence', () => {
    for (const t of file.templates) { const gaps = t.items.filter((i) => i.category === 'insufficient_evidence'); expect(gaps.length).toBeGreaterThan(0); for (const g of gaps) expect(g.citations).toEqual([]) }
  })
  it('no scenario item is marked expert reviewed', () => {
    for (const t of file.templates) for (const i of t.items) expect(i.verification.level).not.toBe('expert_reviewed')
  })
  it('rejects broken scenario data', () => {
    const d = clone(raw); d.scenarios.templates[0].items[0].featureId = 'nowhere'
    expect(errs(d).some((e: string) => /unknown feature "nowhere"/.test(e))).toBe(true)
    const d2 = clone(raw); d2.scenarios.templates[0].items[0].citations = [{ sourceId: 'nope', locator: 'x1' }]
    expect(errs(d2).some((e: string) => /unknown source "nope"/.test(e))).toBe(true)
    const d3 = clone(raw); d3.scenarios.templates[0].items = d3.scenarios.templates[0].items.filter((i: { category: string }) => i.category !== 'insufficient_evidence')
    expect(errs(d3).some((e: string) => /evidence gap/.test(e))).toBe(true)
    const d4 = clone(raw); const it = d4.scenarios.templates[0].items.find((i: { category: string }) => i.category === 'insufficient_evidence'); it.citations = [{ sourceId: 'periplus', locator: 'section 1' }]
    expect(errs(d4).some((e: string) => /must not cite/.test(e))).toBe(true)
    const d5 = clone(raw); d5.scenarios.templates[0].items[0].requires = { networks: ['no-such-network'] }
    expect(errs(d5).some((e: string) => /unknown network/.test(e))).toBe(true)
    const d6 = clone(raw); d6.scenarios.templates[0].items[1].verification = { level: 'expert_reviewed', checkedBy: 'ai_assistant' }
    expect(errs(d6).some((e: string) => /expert_reviewed requires/.test(e))).toBe(true)
  })
})

describe('scenario resolution', () => {
  it('is deterministic', () => { expect(run('red-sea-merchant-mariner', 70)).toEqual(run('red-sea-merchant-mariner', 70)) })
  it('answers unsupported combinations with an explanation, not an empty result', () => {
    const early = run('red-sea-merchant-mariner', 10)
    expect(early).toMatchObject({ available: false, reason: 'outside_period' }); expect(early.detail).toMatch(/covers 40 to 100/); expect(early.items).toEqual([])
    const lit = run('red-sea-merchant-mariner', 70, { literacy: 'not_literate' })
    expect(lit).toMatchObject({ available: false, reason: 'unsupported_literacy' }); expect(lit.detail).toMatch(/non-literate/)
    expect(run('nope', 70)).toMatchObject({ available: false, reason: 'unknown_template' })
    expect(run('red-sea-merchant-mariner', 70, { networks: ['made-up'] })).toMatchObject({ available: false, reason: 'unknown_network' })
    expect(run('roman-reader-pliny', 90, { literacy: 'unspecified' })).toMatchObject({ available: false, reason: 'unsupported_literacy' })
    expect(run('mexica-pochteca', 1486, { literacy: 'literate' })).toMatchObject({ available: false, reason: 'unsupported_literacy' })
  })
  it('respects the template boundaries exactly', () => {
    expect(run('red-sea-merchant-mariner', 39).available).toBe(false); expect(run('red-sea-merchant-mariner', 40).available).toBe(true)
    expect(run('red-sea-merchant-mariner', 100).available).toBe(true); expect(run('red-sea-merchant-mariner', 101).available).toBe(false)
  })
  it('keeps evidence categories separate: access is never promoted to documented experience', () => {
    const r = run('roman-reader-pliny', 80)
    expect(r.available).toBe(true)
    expect(r.counts.named_individual + r.counts.comparable_individuals).toBe(0)
    const muz = r.features.find((f) => f.featureId === 'muziris')!
    expect(muz.evidence).toBe('access'); expect(muz.categories).toEqual(['information_access'])
    for (const i of r.items) expect(i.category === 'user_hypothetical').toBe(false)
  })
  it('a Florentine factor: his own postings are first-hand, the Cathay road is report', () => {
    const r = run('florentine-factor-bardi', 1340)
    const by = (id: string) => r.items.find((i) => i.id === id)!
    expect(by('ffb-cyprus').basis).toBe('first_hand'); expect(by('ffb-hangzhou').basis).toBe('reported_by_others')
    expect(r.features.find((f) => f.featureId === 'hangzhou')!.categories).toEqual(['named_individual'])
    expect(r.items.some((i) => i.id === 'ffb-gap-travel')).toBe(true)
  })
  it('changing the information network changes the output only where an item requires it', () => {
    const on = run('florentine-factor-bardi', 1340), off = run('florentine-factor-bardi', 1340, { networks: ['company-correspondence'] })
    expect(on.available && off.available).toBe(true)
    const lost = ids(on).filter((i) => !ids(off).includes(i))
    expect(lost.length).toBeGreaterThan(5)
    for (const id of lost) expect(file.templates.find((t) => t.id === 'florentine-factor-bardi')!.items.find((i) => i.id === id)!.requires?.networks).toContain('route-merchants')
    expect(ids(off).every((i) => ids(on).includes(i))).toBe(true) // nothing appears from switching a network off
    expect(off.withheld.map((w) => w.itemId).sort()).toEqual(lost.sort()); for (const w of off.withheld) expect(w.why).toMatch(/Requires the information network/)
    expect(off.features.find((f) => f.featureId === 'hangzhou')).toBeUndefined()
  })
  it('the same inputs with a different year change claim-sourced items by their own dates', () => {
    const early = run('song-trade-inspector', 1210), late = run('song-trade-inspector', 1250)
    expect(early.items.some((i) => i.origin === 'claim')).toBe(false)
    expect(late.items.some((i) => i.origin === 'claim')).toBe(true)
    expect(early.withheld.some((w) => w.itemId.startsWith('claim:') && /1242/.test(w.why))).toBe(true)
    const pochteca = run('mexica-pochteca', 1450), later = run('mexica-pochteca', 1490)
    expect(ids(pochteca).filter((i) => i.startsWith('claim:')).length).toBeLessThan(ids(later).filter((i) => i.startsWith('claim:')).length)
  })
  it('claim-sourced items keep the verification level of the claim they come from', () => {
    const r = run('song-trade-inspector', 1250)
    for (const i of r.items.filter((x) => x.origin === 'claim')) expect(i.verification).toBe(atlas.claims.find((c) => c.id === i.claimIds[0])!.verification.level)
  })
  it('an item with linked claims is only as verified as its weakest source', () => {
    expect(weakestLevel(['passage_supports', 'locator_confirmed'])).toBe('locator_confirmed'); expect(weakestLevel([])).toBe('unreviewed')
    const r = run('roman-reader-pliny', 80)
    expect(r.items.find((i) => i.id === 'rrp-sri-lanka')!.verification).toBe('passage_supports')
  })
  it('hypothetical travel is accepted only where the role documents it, and adds no evidence', () => {
    const base = run('red-sea-merchant-mariner', 70)
    const hyp = run('red-sea-merchant-mariner', 70, { hypotheticalTravel: ['muziris', 'thina', 'london'] })
    expect(hyp.rejectedTravel.map((r) => r.featureId).sort()).toEqual(['london', 'thina'])
    const h = hyp.items.filter((i) => i.category === 'user_hypothetical'); expect(h.map((i) => i.featureId)).toEqual(['muziris'])
    expect(h[0].statement).toMatch(/your hypothesis and adds no documented knowledge/)
    // every authored item is identical with and without the hypothesis
    expect(hyp.items.filter((i) => i.category !== 'user_hypothetical')).toEqual(base.items)
    expect(hyp.features.find((f) => f.featureId === 'muziris')!.hypothetical).toBe(true)
    expect(hyp.features.find((f) => f.featureId === 'muziris')!.categories).toContain('comparable_individuals')
    expect(hyp.verification).toBe(base.verification)
  })
  it('a hypothetical journey to a place with no documented item is labelled as such', () => {
    const r = run('florentine-factor-bardi', 1340, { hypotheticalTravel: ['khanbaliq'], networks: ['company-correspondence'] })
    const h = r.items.find((i) => i.id === 'user:khanbaliq')!; expect(h.statement).toMatch(/no documented item for this place/)
    expect(r.features.find((f) => f.featureId === 'khanbaliq')!.evidence).toBe('hypothetical')
  })
  it('unspecified assumptions are surfaced, with their ids', () => {
    const r = run('florentine-factor-bardi', 1340); expect(r.assumptions.map((a) => a.id)).toEqual(['A-ffb-1'])
  })
  it('only sourced points and coastline lines are drawn, never region outlines', () => {
    const f = (id: string) => atlas.features.find((x) => x.id === id)
    expect(drawGeometry(f('muziris'))?.kind).toBe('point'); expect(drawGeometry(f('venice'))?.kind).toBe('point'); expect(drawGeometry(f('east-africa-coast'))?.kind).toBe('line')
    for (const id of ['india', 'china', 'thina', 'indian-ocean', 'sri-lanka', 'egypt']) expect(drawGeometry(f(id))).toBeNull()
    expect(drawGeometry(undefined)).toBeNull()
  })
})

describe('scenario comparison', () => {
  it('a changed role at the same date gives a real, evidence-based difference', () => {
    const a = run('red-sea-merchant-mariner', 80), b = run('roman-reader-pliny', 80)
    const c = compareScenarios(a, b)
    expect(c.comparable).toBe(true)
    // places named in both, but on different kinds of evidence
    const named = (ids: string[]) => ids.map((id) => c.rows.find((r) => r.featureId === id)!.name)
    expect(c.differentEvidence).toEqual(expect.arrayContaining(named(['muziris', 'india', 'sri-lanka', 'berenike'])))
    expect(c.differentEvidence).not.toContain(c.rows.find((r) => r.featureId === 'thina')?.name) // a stated gap is not evidence
    const muz = c.rows.find((r) => r.featureId === 'muziris')!
    expect(muz.a).toEqual(['comparable_individuals']); expect(muz.b).toEqual(['information_access'])
    // places only one side has evidence for
    expect(c.onlyA).toEqual(expect.arrayContaining(named(['barygaza', 'rhapta', 'thina']))); expect(c.onlyB).toEqual(expect.arrayContaining(named(['ocelis', 'coptos', 'china'])))
    expect(c.documentedOnlyA).toContain(named(['barygaza'])[0]); expect(c.documentedOnlyB).toEqual([])
  })
  it('the same place under two roles differs in what is recorded, not just in label', () => {
    const a = run('red-sea-merchant-mariner', 80), b = run('roman-reader-pliny', 80)
    expect(a.items.find((i) => i.id === 'rsm-taprobane')!.statement).toMatch(/stretch west/)
    expect(b.items.find((i) => i.id === 'rrp-sri-lanka')!.statement).toMatch(/envoys/)
    expect(a.items.find((i) => i.id === 'rsm-taprobane')!.statement).not.toEqual(b.items.find((i) => i.id === 'rrp-sri-lanka')!.statement)
  })
  it('is symmetric where it should be and refuses unavailable sides', () => {
    const a = run('red-sea-merchant-mariner', 80), b = run('roman-reader-pliny', 80)
    const ab = compareScenarios(a, b), ba = compareScenarios(b, a)
    expect(ab.onlyA).toEqual(ba.onlyB); expect(ab.namedInBoth).toEqual(ba.namedInBoth)
    const bad = run('roman-reader-pliny', 10)
    expect(compareScenarios(a, bad)).toMatchObject({ comparable: false }); expect(compareScenarios(a, bad).reason).toMatch(/Scenario B is not available/)
  })
  it('compares a scenario with a documented individual using only the individual\'s own claims', () => {
    const idx = buildIndex(atlas)
    const polo = buildPersona(idx, { perspectiveId: 'marco-polo', year: 1298, includeCommunity: false })
    const c = compareWithIndividual(run('florentine-factor-bardi', 1340), polo)
    expect(c.comparable).toBe(true)
    const rel = (id: string) => c.rows.find((r) => r.featureId === id)
    expect(rel('hangzhou')?.relation).toBe('both'); expect(rel('khanbaliq')?.relation).toBe('both')
    expect(rel('cyprus')?.relation).toBe('only_scenario'); expect(rel('quanzhou')?.relation).toBe('only_individual')
    expect(compareWithIndividual(run('florentine-factor-bardi', 1340), buildPersona(idx, { perspectiveId: 'marco-polo', year: 1000, includeCommunity: false })).comparable).toBe(false)
  })
})

describe('scenario deep links', () => {
  it('round-trips a template side and a perspective side', () => {
    const t: ScenarioSideState = { kind: 't', templateId: 'florentine-factor-bardi', year: 1340, literacy: 'literate', networks: ['company-correspondence'], travel: ['khanbaliq', 'otrar'] }
    expect(decodeScenarioSide(encodeScenarioSide(t))).toEqual(t)
    const d: ScenarioSideState = { kind: 't', templateId: 'x', year: -50, literacy: 'unspecified', networks: null, travel: [] }
    expect(decodeScenarioSide(encodeScenarioSide(d))).toEqual(d)
    expect(decodeScenarioSide(encodeScenarioSide({ kind: 'p', perspectiveId: 'marco-polo', year: 1298 }))).toEqual({ kind: 'p', perspectiveId: 'marco-polo', year: 1298 })
  })
  it('rejects malformed links without throwing', () => {
    for (const v of [null, '', 'garbage', 't~x', 't~x~abc', 'z~x~100', 't~~100', 'p~~5', 't~x~0']) expect(decodeScenarioSide(v)).toBeNull()
    expect((decodeScenarioSide('t~x~100~weird') as { literacy: string }).literacy).toBe('unspecified')
  })
})
