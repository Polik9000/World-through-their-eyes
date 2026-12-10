import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script module
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { buildIndex } from '../../src/lib/resolve'
import { buildPersona, comparePersonas, PERSONA_CATEGORIES } from '../../src/lib/persona'
import type { Atlas } from '../../src/lib/types'
import { claim, syntheticAtlas } from '../fixtures/synthetic'

const E = 'synthetic-empire', T = 'synthetic-traveller', ALL = 'synthetic-all'
const idx = buildIndex(syntheticAtlas([
  claim({ id: 'c1', perspectiveId: E, featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: 0 }),
  claim({ id: 'c2', perspectiveId: E, featureId: 'synthetic-b', knowledgeType: 'mentioned', firstDocumentedYear: 0, evidenceBasis: 'scholarly_generalization' }),
  claim({ id: 'c3', perspectiveId: E, featureId: 'synthetic-c', knowledgeType: 'mentioned', firstDocumentedYear: 0, evidenceBasis: 'plausible_estimate' }),
  claim({ id: 'c4', perspectiveId: E, featureId: 'synthetic-d', knowledgeType: 'documented_unknown', firstDocumentedYear: 0, evidenceBasis: 'unknown' }),
  claim({ id: 't1', perspectiveId: T, featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: 30 }),
]))

describe('persona engine', () => {
  it('has exactly six evidence categories and sorts claims into them', () => {
    expect(PERSONA_CATEGORIES).toHaveLength(6)
    const r = buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false })
    expect(r.available).toBe(true)
    expect(Object.fromEntries(r.categories.map((c) => [c.category, c.items.map((i) => i.featureId)]))).toEqual({
      individual: [], collective: ['synthetic-a'], access: [], scholarly: ['synthetic-b'], estimate: ['synthetic-c'], unknown: ['synthetic-d'],
    })
  })
  it('reports unsupported combinations as unavailable, with a reason, instead of guessing', () => {
    expect(buildPersona(idx, { perspectiveId: E, year: 500, includeCommunity: false })).toMatchObject({ available: false, reason: 'outside_period' })
    expect(buildPersona(idx, { perspectiveId: ALL, year: 0, includeCommunity: false })).toMatchObject({ available: false, reason: 'aggregate' })
    expect(buildPersona(idx, { perspectiveId: 'nope', year: 0, includeCommunity: false })).toMatchObject({ available: false, reason: 'unknown_perspective' })
    expect(buildPersona(idx, { perspectiveId: T, year: 20, includeCommunity: false })).toMatchObject({ available: false, reason: 'no_evidence' })
  })
  it('lets an individual inherit community knowledge only on request, in its own category', () => {
    const off = buildPersona(idx, { perspectiveId: T, year: 40, includeCommunity: false })
    const on = buildPersona(idx, { perspectiveId: T, year: 40, includeCommunity: true })
    expect(off.categories.find((c) => c.category === 'access')!.items).toHaveLength(0)
    expect(on.categories.find((c) => c.category === 'access')!.items.length).toBeGreaterThan(0)
    expect(on.total).toBeGreaterThan(off.total)
  })
  it('reports the home place as unknown (null) when the persona has no evidence for it', () => {
    expect(buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false, homeFeatureId: 'synthetic-a' }).home?.featureId).toBe('synthetic-a')
    expect(buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false, homeFeatureId: 'synthetic-zzz' }).home).toBeNull()
    expect(buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false }).home).toBeUndefined()
  })
  it('is deterministic', () => {
    const q = { perspectiveId: E, year: 10, includeCommunity: false }
    expect(buildPersona(idx, q)).toEqual(buildPersona(idx, q))
  })
  it('compares two personas, tolerating an unavailable one', () => {
    const a = buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false })
    const b = buildPersona(idx, { perspectiveId: T, year: 40, includeCommunity: false })
    const cmp = comparePersonas(a, b)
    expect(cmp.shared).toEqual(['synthetic-a']); expect(cmp.onlyA).toEqual(['synthetic-b', 'synthetic-c', 'synthetic-d']); expect(cmp.onlyB).toEqual([])
  })
  it('an unavailable persona is NOT comparable: it is never read as an empty knowledge set', () => {
    const a = buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false })
    const gone = buildPersona(idx, { perspectiveId: E, year: 999, includeCommunity: false })
    const cmp = comparePersonas(a, gone)
    expect(cmp.comparable).toBe(false); expect(cmp.reason).toMatch(/B:/)
    expect(cmp.onlyA).toEqual([]); expect(cmp.shared).toEqual([]) // no "only A knew everything" list
    expect(comparePersonas(gone, gone).comparable).toBe(false)
    expect(comparePersonas(a, a).comparable).toBe(true)
  })
  it('collective knowledge is never personal knowledge; only an individual\'s own claims are "individual"', () => {
    const empire = buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false })
    expect(empire.categories.find((c) => c.category === 'individual')!.items).toHaveLength(0)
    expect(empire.categories.find((c) => c.category === 'collective')!.items.map((i) => i.featureId)).toEqual(['synthetic-a'])
    const trav = buildPersona(idx, { perspectiveId: T, year: 40, includeCommunity: false })
    expect(trav.categories.find((c) => c.category === 'individual')!.items.map((i) => i.featureId)).toEqual(['synthetic-a'])
    expect(trav.categories.find((c) => c.category === 'collective')!.items).toHaveLength(0)
  })
  it('community information is access, not personal knowledge, and appears only on request', () => {
    const on = buildPersona(idx, { perspectiveId: T, year: 40, includeCommunity: true })
    const acc = on.categories.find((c) => c.category === 'access')!.items.map((i) => i.featureId)
    expect(acc).not.toContain('synthetic-a') // the traveller's own claim wins; community claim does not override it
    expect(on.categories.find((c) => c.category === 'individual')!.items.map((i) => i.featureId)).toContain('synthetic-a')
  })
  it('carries the weakest verification level, so unreviewed claims are never shown as verified', () => {
    const r = buildPersona(idx, { perspectiveId: E, year: 10, includeCommunity: false })
    for (const c of r.categories) for (const i of c.items) expect(i.verification).toBe('unreviewed')
    const checked = buildIndex(syntheticAtlas([claim({ id: 'v1', perspectiveId: T, featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: 30, verification: { level: 'passage_supports' } as never })]))
    expect(buildPersona(checked, { perspectiveId: T, year: 40, includeCommunity: false }).categories.find((c) => c.category === 'individual')!.items[0].verification).toBe('passage_supports')
  })
})

describe('persona engine on the real atlas', () => {
  const atlas: Atlas = normalise(loadRaw())
  const real = buildIndex(atlas)
  it('shows peasants as mostly scholarly generalisation and estimate, never as direct evidence', () => {
    const r = buildPersona(real, { perspectiveId: 'medieval-peasants', year: 1250, includeCommunity: false })
    expect(r.available).toBe(true)
    expect(r.categories.find((c) => c.category === 'individual')!.items).toHaveLength(0)
    expect(r.categories.find((c) => c.category === 'scholarly')!.items.length).toBeGreaterThan(0)
  })
  it('refuses a medieval peasant in 3000 BCE', () => { expect(buildPersona(real, { perspectiveId: 'medieval-peasants', year: -3000, includeCommunity: false }).available).toBe(false) })
})
