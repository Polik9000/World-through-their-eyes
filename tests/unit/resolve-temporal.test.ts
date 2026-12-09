import { describe, expect, it } from 'vitest'
import { buildIndex, changeYears, claimState, claimStart, compareResolutions, continuityAssumedSince, resolveKnowledge } from '../../src/lib/resolve'
import { claim, syntheticAtlas } from '../fixtures/synthetic'

const E = 'synthetic-empire', K = 'synthetic-kingdom', T = 'synthetic-traveller'
const A = 'synthetic-a', B = 'synthetic-b'
const mk = (o: Parameters<typeof claim>[0]) => buildIndex(syntheticAtlas([claim(o)]))

describe('temporal uncertainty: bounds are not starts', () => {
  const c = claim({ id: 'c', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 100, earliestPossibleYear: -50, latestPossibleYear: 40 })
  it('claimStart is always the documented year, never an uncertainty bound', () => { expect(claimStart(c)).toBe(100) })
  it('is "future" before the earliest possible year', () => { expect(claimState(c, -51)).toBe('future') })
  it('is "possible" between earliest possible and latest possible', () => { expect(claimState(c, -50)).toBe('possible'); expect(claimState(c, 39)).toBe('possible') })
  it('is "inferred" (certainly held, undocumented) from latestPossibleYear until the documented start', () => {
    expect(claimState(c, 40)).toBe('inferred'); expect(claimState(c, 99)).toBe('inferred'); expect(claimState(c, 100)).toBe('active')
  })
  it('shows inferred knowledge without needing includePossible, but possible only on request', () => {
    const idx = buildIndex(syntheticAtlas([c]))
    expect(resolveKnowledge(idx, E, 60).features.get(A)?.status).toBe('inferred')
    expect(resolveKnowledge(idx, E, 0).features.has(A)).toBe(false)
    expect(resolveKnowledge(idx, E, 0, { includePossible: true }).features.get(A)?.status).toBe('possible')
  })
  it('without latestPossibleYear nothing is inferred: only possible', () => {
    const d = claim({ id: 'd', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 100, earliestPossibleYear: -50 })
    expect(claimState(d, 99)).toBe('possible')
  })
  it('prefers documented over inferred over possible when claims overlap', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'old', perspectiveId: E, featureId: A, knowledgeType: 'mentioned', firstDocumentedYear: 10 }),
      claim({ id: 'new', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 100, earliestPossibleYear: 20 }),
    ]))
    const f = resolveKnowledge(idx, E, 50, { includePossible: true }).features.get(A)!
    expect(f.status).toBe('documented'); expect(f.cls).toBe('mentioned')
    expect(f.claims.map((v) => v.state).sort()).toEqual(['active', 'possible'])
  })
})

describe('BCE/CE transition and the absence of year zero', () => {
  it('a claim ending 1 BCE is not active in 1 CE and its change year is 1 CE, not 0', () => {
    const idx = mk({ id: 'c', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: -10, validUntilYear: -1 })
    expect(claimState(idx.atlas.claims[0], -1)).toBe('active')
    expect(claimState(idx.atlas.claims[0], 1)).toBe('ended')
    expect(changeYears(idx, E)).toEqual([-10, 1])
  })
  it('an attested period ending 1 BCE lapses in 1 CE (no year 0 in between)', () => {
    const c = claim({ id: 'c', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: -10, persistence: 'attested_period', lastAttestedYear: -1 })
    expect(claimState(c, -1)).toBe('active'); expect(claimState(c, 1)).toBe('lapsed')
    expect(changeYears(buildIndex(syntheticAtlas([c])), E)).toContain(1)
  })
  it('possible window straddling the boundary', () => {
    const c = claim({ id: 'c', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 5, earliestPossibleYear: -3 })
    expect(claimState(c, -3)).toBe('possible'); expect(claimState(c, -1)).toBe('possible'); expect(claimState(c, 1)).toBe('possible'); expect(claimState(c, 5)).toBe('active')
  })
})

describe('overlapping intervals and supersession', () => {
  it('lets a later claim supersede an earlier one only while the later one is active', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'old', perspectiveId: E, featureId: A, knowledgeType: 'misconception', firstDocumentedYear: 0 + 10 }),
      claim({ id: 'new', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 100, supersedes: ['old'] }),
    ]))
    expect(resolveKnowledge(idx, E, 99).features.get(A)?.cls).toBe('misconception')
    const r = resolveKnowledge(idx, E, 100).features.get(A)!
    expect(r.cls).toBe('reliable'); expect(r.claims.map((v) => v.claim.id)).toEqual(['new'])
  })
  it('keeps overlapping, non-superseding claims side by side', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'a', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 10, validUntilYear: 80 }),
      claim({ id: 'b', perspectiveId: E, featureId: A, knowledgeType: 'legendary', firstDocumentedYear: 50 }),
    ]))
    expect(resolveKnowledge(idx, E, 60).features.get(A)?.claims).toHaveLength(2)
    expect(resolveKnowledge(idx, E, 90).features.get(A)?.claims).toHaveLength(1)
  })
})

describe('retrospective testimony and continuity', () => {
  const c = claim({ id: 'r', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: -330, retrospective: true, evidenceYear: 150 })
  it('dates the knowledge to the described event, not to the historian who recorded it', () => {
    expect(claimState(c, -330)).toBe('active'); expect(claimState(c, -331)).toBe('future')
  })
  it('does not call continuity "assumed" while the surviving evidence still covers the year', () => {
    expect(continuityAssumedSince(c, 100)).toBe(null)
  })
  it('flags continuity as an assumption once the year lies beyond the last surviving evidence', () => {
    expect(continuityAssumedSince(c, 300)).toBe(150)
    expect(resolveKnowledge(buildIndex(syntheticAtlas([c])), E, 300).features.get(A)?.primary.continuityAssumedSince).toBe(150)
  })
  it('an attested_period claim lapses instead of being assumed, and lapsing is shown only on request and is not "ended"', () => {
    const p = claim({ id: 'p', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 10, persistence: 'attested_period', lastAttestedYear: 60 })
    const idx = buildIndex(syntheticAtlas([p]))
    expect(claimState(p, 60)).toBe('active'); expect(claimState(p, 61)).toBe('lapsed')
    expect(resolveKnowledge(idx, E, 100).features.has(A)).toBe(false)
    expect(resolveKnowledge(idx, E, 100, { includePossible: true }).features.get(A)?.status).toBe('lapsed')
  })
  it('never invents knowledge loss: a claim without validUntilYear stays active', () => {
    expect(claimState(claim({ id: 'x', perspectiveId: E, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 10 }), 390)).toBe('active')
  })
})

describe('conflicting knowledge', () => {
  const idx = buildIndex(syntheticAtlas([
    claim({ id: 'good', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 10, subgroup: 'sailors' }),
    claim({ id: 'bad', perspectiveId: E, featureId: A, knowledgeType: 'misconception', firstDocumentedYear: 10, subgroup: 'scholars' }),
  ]))
  it('keeps both beliefs, flags the conflict and does not drop either', () => {
    const f = resolveKnowledge(idx, E, 20).features.get(A)!
    expect(f.conflict).toBe(true); expect(f.multiple).toBe(true); expect(f.claims.map((v) => v.claim.id).sort()).toEqual(['bad', 'good'])
  })
  it('an aggregate prefers positive knowledge for the colour but still lists the misconception', () => {
    const all = resolveKnowledge(idx, 'synthetic-all', 20).features.get(A)!
    expect(all.cls).toBe('reliable'); expect(all.claims).toHaveLength(2)
  })
})

describe('individual vs collective knowledge', () => {
  const idx = buildIndex(syntheticAtlas([
    claim({ id: 'own', perspectiveId: T, featureId: A, knowledgeType: 'visited', firstDocumentedYear: 20, attribution: 'personally_experienced' }),
    claim({ id: 'comm', perspectiveId: E, featureId: B, knowledgeType: 'reliable', firstDocumentedYear: -50, attribution: 'collective_tradition' }),
  ]))
  it('community-derived views are always labelled community_accessible, never personal', () => {
    const r = resolveKnowledge(idx, T, 40, { includeCommunity: true })
    expect(r.features.get(B)?.primary.attribution).toBe('community_accessible')
    expect(r.features.get(A)?.primary.attribution).toBe('personally_experienced')
  })
})

describe('knowledge dimensions', () => {
  it('collects the dimensions of every live claim without merging them into one score', () => {
    const idx = buildIndex(syntheticAtlas([
      claim({ id: 'x', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 10, dimensions: ['existence', 'location'] }),
      claim({ id: 'y', perspectiveId: E, featureId: A, knowledgeType: 'misconception', firstDocumentedYear: 10, dimensions: ['extent'] }),
    ]))
    expect(resolveKnowledge(idx, E, 20).features.get(A)?.dimensions).toEqual(['extent', 'existence', 'location'].sort())
  })
})

describe('comparison semantics', () => {
  const idx = buildIndex(syntheticAtlas([
    claim({ id: 'e-a', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 150 }),
    claim({ id: 'k-a', perspectiveId: K, featureId: A, knowledgeType: 'misconception', firstDocumentedYear: 150 }),
    claim({ id: 'e-b', perspectiveId: E, featureId: B, knowledgeType: 'visited', firstDocumentedYear: 150 }),
    claim({ id: 'k-c', perspectiveId: K, featureId: 'synthetic-c', knowledgeType: 'legendary', firstDocumentedYear: 150 }),
    claim({ id: 'e-c', perspectiveId: E, featureId: 'synthetic-c', knowledgeType: 'reliable', firstDocumentedYear: 150 }),
    claim({ id: 'k-d', perspectiveId: K, featureId: 'synthetic-d', knowledgeType: 'reliable', firstDocumentedYear: 150 }),
    claim({ id: 'e-d', perspectiveId: E, featureId: 'synthetic-d', knowledgeType: 'documented_unknown', firstDocumentedYear: 150 }),
  ]))
  const cmp = compareResolutions(resolveKnowledge(idx, E, 200), resolveKnowledge(idx, K, 200))
  it('both documented, one holds a documented misconception', () => { expect(cmp.get(A)?.relation).toBe('one_misconception_b'); expect(cmp.get(A)?.state).toBe('both') })
  it('only A has surviving evidence: reported as only_a, not as B being ignorant', () => { expect(cmp.get(B)?.relation).toBe('only_a') })
  it('one side legendary only', () => { expect(cmp.get('synthetic-c')?.relation).toBe('one_legendary_b') })
  it('explicit ignorance is only reported where a source says so', () => { expect(cmp.get('synthetic-d')?.relation).toBe('a_explicit_unknown') })
  it('features with no evidence on either side are absent from the comparison', () => { expect(cmp.has('synthetic-zzz')).toBe(false) })
  it('same class on both sides is agreement', () => {
    const i2 = buildIndex(syntheticAtlas([claim({ id: '1', perspectiveId: E, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 150 }), claim({ id: '2', perspectiveId: K, featureId: A, knowledgeType: 'reliable', firstDocumentedYear: 150 })]))
    expect(compareResolutions(resolveKnowledge(i2, E, 200), resolveKnowledge(i2, K, 200)).get(A)?.relation).toBe('both_agree')
  })
})
