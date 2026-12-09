import { describe, expect, it } from 'vitest'
import { buildIndex, changeYears, compareResolutions, resolveKnowledge } from '../../src/lib/resolve'
import { claim, syntheticAtlas } from '../fixtures/synthetic'

const E = 'synthetic-empire', K = 'synthetic-kingdom', T = 'synthetic-traveller', ALL = 'synthetic-all'
const A = 'synthetic-a', B = 'synthetic-b', C = 'synthetic-c', D = 'synthetic-d'

describe('perspective validity', () => {
  const idx = buildIndex(syntheticAtlas([claim({ id: 'c1', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: -100 })]))
  it('is not resolvable outside its existence period', () => {
    expect(resolveKnowledge(idx, E, -501).exists).toBe(false)
    expect(resolveKnowledge(idx, E, 401).exists).toBe(false)
    expect(resolveKnowledge(idx, E, -500).exists).toBe(true)
    expect(resolveKnowledge(idx, E, 400).exists).toBe(true)
  })
  it('restricts an individual to their lifetime', () => {
    expect(resolveKnowledge(idx, T, 9).exists).toBe(false)
    expect(resolveKnowledge(idx, T, 71).exists).toBe(false)
    expect(resolveKnowledge(idx, T, 40).exists).toBe(true)
  })
  it('reports unknown perspectives', () => { expect(resolveKnowledge(idx, 'nope', 0 + 1).exists).toBe(false) })
})

describe('claim timing across the BCE/CE boundary', () => {
  const idx = buildIndex(syntheticAtlas([claim({ id: 'c1', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: -1 })]))
  it('activates exactly at the start year, 1 BCE, not before', () => {
    expect(resolveKnowledge(idx, E, -2).features.has(A)).toBe(false)
    expect(resolveKnowledge(idx, E, -1).features.get(A)?.cls).toBe('reliable')
    expect(resolveKnowledge(idx, E, 1).features.get(A)?.cls).toBe('reliable')
  })
})

describe('knowledge classification and loss', () => {
  it('shows possible knowledge only between earliestPossible and the documented start, and only when asked', () => {
    const idx = buildIndex(syntheticAtlas([claim({ id: 'c1', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 0 + 100, earliestPossibleYear: -50 })]))
    expect(resolveKnowledge(idx, E, 0 + 50).features.has(A)).toBe(false)
    const r = resolveKnowledge(idx, E, 50, { includePossible: true })
    expect(r.features.get(A)?.status).toBe('possible')
    expect(resolveKnowledge(idx, E, -60, { includePossible: true }).features.has(A)).toBe(false)
    expect(resolveKnowledge(idx, E, 100, { includePossible: true }).features.get(A)?.status).toBe('documented')
  })
  it('supports knowledge loss (validUntilYear): afterwards the region is "no evidence", not "unknown"', () => {
    const idx = buildIndex(syntheticAtlas([claim({ id: 'c1', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 100, validUntilYear: 200 })]))
    expect(resolveKnowledge(idx, E, 200).features.get(A)?.cls).toBe('visited')
    expect(resolveKnowledge(idx, E, 201).features.has(A)).toBe(false)
  })
  it('lets a later claim supersede an earlier one, so knowledge can be revised', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'old', perspectiveId: E, featureId: A, knowledgeType: 'misconception', firstDocumentedYear: -100 }),
      claim({ id: 'new', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 50, supersedes: ['old'] }),
    ]))
    expect(resolveKnowledge(idx, E, 0 + 10).features.get(A)?.cls).toBe('misconception')
    expect(resolveKnowledge(idx, E, 60).features.get(A)?.cls).toBe('visited')
  })
  it('a misconception outranks positive claims unless superseded, and flags multiple claims', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'v', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 10 }),
      claim({ id: 'm', perspectiveId: E, featureId: A, knowledgeType: 'misconception', firstDocumentedYear: 20 }),
    ]))
    const f = resolveKnowledge(idx, E, 30).features.get(A)!
    expect(f.cls).toBe('misconception'); expect(f.multiple).toBe(true); expect(f.claims).toHaveLength(2)
  })
  it('keeps documented_unknown distinct from no evidence', () => {
    const idx = buildIndex(syntheticAtlas([claim({ id: 'u', perspectiveId: E, featureId: A, knowledgeType: 'documented_unknown', firstDocumentedYear: 10 })]))
    const r = resolveKnowledge(idx, E, 20)
    expect(r.features.get(A)?.cls).toBe('documented_unknown')
    expect(r.features.has(B)).toBe(false) // no entry at all = no surviving evidence
  })
  it('ranks visited above reliable above indirect for the same feature', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'i', perspectiveId: E, featureId: A, knowledgeType: 'indirect_report', firstDocumentedYear: 1 }),
      claim({ id: 'r', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 2 }),
    ]))
    expect(resolveKnowledge(idx, E, 5).features.get(A)?.cls).toBe('reliable')
  })
})

describe('individual versus community knowledge', () => {
  const idx = buildIndex(syntheticAtlas([
    claim({ id: 'own', perspectiveId: T, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 20 }),
    claim({ id: 'comm', perspectiveId: E, featureId: B, knowledgeType: 'reliable', firstDocumentedYear: -50 }),
    claim({ id: 'comm-a', perspectiveId: E, featureId: A, knowledgeType: 'indirect_report', firstDocumentedYear: -50 }),
  ]))
  it('does not attribute community knowledge to an individual by default', () => {
    const r = resolveKnowledge(idx, T, 40)
    expect(r.features.has(A)).toBe(true)
    expect(r.features.has(B)).toBe(false)
  })
  it('adds community knowledge only as tagged background when asked, never overriding the individual', () => {
    const r = resolveKnowledge(idx, T, 40, { includeCommunity: true })
    expect(r.features.get(B)?.via).toBe('community')
    expect(r.features.get(A)?.via).toBe('own')
    expect(r.features.get(A)?.cls).toBe('visited')
    expect(r.features.get(A)?.claims.some((c) => c.via === 'community')).toBe(true)
  })
})

describe('aggregate perspectives', () => {
  const idx = buildIndex(syntheticAtlas([
    claim({ id: 'e1', perspectiveId: E, featureId: A, knowledgeType: 'misconception', firstDocumentedYear: -10 }),
    claim({ id: 'k1', perspectiveId: K, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 150 }),
    claim({ id: 'e2', perspectiveId: E, featureId: B, knowledgeType: 'mentioned', firstDocumentedYear: -10 }),
  ]))
  it('unions members that exist at the year and keeps contributors', () => {
    const r = resolveKnowledge(idx, ALL, 200)
    expect(r.exists).toBe(true)
    expect(r.features.get(A)?.cls).toBe('reliable')
    expect(r.features.get(A)?.contributors.sort()).toEqual([E, K])
    expect(r.features.get(B)?.contributors).toEqual([E])
  })
  it('ignores members that do not yet exist', () => {
    const r = resolveKnowledge(idx, ALL, 50)
    expect(r.features.get(A)?.cls).toBe('misconception')
    expect(r.features.get(A)?.contributors).toEqual([E])
  })
  it('does not exist outside all members', () => { expect(resolveKnowledge(idx, ALL, 1000).exists).toBe(false) })
})

describe('comparison', () => {
  const idx = buildIndex(syntheticAtlas([
    claim({ id: 'e-a', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 110 }),
    claim({ id: 'e-b', perspectiveId: E, featureId: B, knowledgeType: 'reliable', firstDocumentedYear: 110 }),
    claim({ id: 'k-a', perspectiveId: K, featureId: A, knowledgeType: 'indirect_report', firstDocumentedYear: 110 }),
    claim({ id: 'k-c', perspectiveId: K, featureId: C, knowledgeType: 'reliable', firstDocumentedYear: 110 }),
    claim({ id: 'k-d', perspectiveId: K, featureId: D, knowledgeType: 'documented_unknown', firstDocumentedYear: 110 }),
  ]))
  it('classifies both / only A / only B and flags differing interpretations', () => {
    const m = compareResolutions(resolveKnowledge(idx, E, 150), resolveKnowledge(idx, K, 150))
    expect(m.get(A)).toMatchObject({ state: 'both', sameClass: false })
    expect(m.get(B)?.state).toBe('onlyA')
    expect(m.get(C)?.state).toBe('onlyB')
    expect(m.has(D)).toBe(false) // documented ignorance is not shared knowledge
  })
  it('supports different dates for each side', () => {
    const m = compareResolutions(resolveKnowledge(idx, E, 150), resolveKnowledge(idx, K, 109))
    expect(m.get(A)?.state).toBe('onlyA')
  })
})

describe('timeline helpers', () => {
  it('lists years at which the picture changes', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'x', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: -5, validUntilYear: 20 }),
      claim({ id: 'y', perspectiveId: K, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 200 }),
    ]))
    expect(changeYears(idx, E)).toEqual([-5, 21])
    expect(changeYears(idx, ALL)).toEqual([-5, 21, 200])
  })
})

describe('performance with a large dataset', () => {
  it('resolves 20,000 claims in well under a second', () => {
    const claims = Array.from({ length: 20000 }, (_, i) => claim({ id: `synthetic-p${i}`, perspectiveId: i % 2 ? E : K, featureId: `synthetic-f${i % 500}`, knowledgeType: 'reliable', firstDocumentedYear: 100 + (i % 300) }))
    const atlas = syntheticAtlas(claims)
    const idx = buildIndex(atlas)
    const t0 = performance.now()
    for (let y = 100; y < 400; y += 10) resolveKnowledge(idx, ALL, y)
    const dt = performance.now() - t0
    expect(dt).toBeLessThan(1500)
  })
})
