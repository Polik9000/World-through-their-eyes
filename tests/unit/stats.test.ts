import { describe, expect, it } from 'vitest'
import { atlasStats, coverageGrid, documentedOverTime, featureOverlap } from '../../src/lib/stats'
import { claim, syntheticAtlas } from '../fixtures/synthetic'

const E = 'synthetic-empire', K = 'synthetic-kingdom'
const atlas = syntheticAtlas([
  claim({ id: 'a', perspectiveId: E, featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: -250, verification: { level: 'passage_supports', checkedOn: '2026-01-01', checkedBy: 'ai_assistant' } }),
  claim({ id: 'b', perspectiveId: E, featureId: 'synthetic-b', knowledgeType: 'misconception', firstDocumentedYear: 50 }),
  claim({ id: 'c', perspectiveId: K, featureId: 'synthetic-a', knowledgeType: 'reliable', firstDocumentedYear: 150 }),
])
describe('coverage grid', () => {
  const rows = coverageGrid(atlas, -500, 500, 250)
  const row = (id: string) => rows.find((r) => r.perspectiveId === id)!
  it('separates "perspective did not exist" from "dataset has no claims"', () => {
    expect(row(K).cells[0].state).toBe('not_existing')   // kingdom starts 100 CE
    expect(row(E).cells[3].state).toBe('no_data')        // empire exists 250–400 CE but no claims in that bucket
    expect(row(E).cells[1].state).toBe('data')           // -250 falls in the second bucket
  })
  it('counts claims and passage-checked claims per bucket', () => {
    expect(row(E).cells[1]).toMatchObject({ claims: 1, passageChecked: 1 })
    expect(row(E).cells[2]).toMatchObject({ claims: 1, passageChecked: 0 })
  })
  it('skips year zero when bucketing across the BCE/CE boundary', () => {
    expect(rows[0].cells.map((c) => [c.from, c.to])).toEqual([[-500, -251], [-250, -1], [1, 250], [251, 500]])
  })
  it('does not list aggregates', () => { expect(rows.some((r) => r.perspectiveId === 'synthetic-all')).toBe(false) })
})
describe('atlas statistics', () => {
  const s = atlasStats(atlas)
  it('counts claims by verification level and never reports expert review for AI checks', () => {
    expect(s.claimsByLevel).toMatchObject({ passage_supports: 1, unreviewed: 2 }); expect(s.passageChecked).toBe(1); expect(s.expertReviewed).toBe(0)
  })
  it('counts misconceptions and temporal range', () => { expect(s.misconceptions).toBe(1); expect(s.temporalRange).toEqual([-500, 900]) })
})
describe('changes over time and overlap', () => {
  it('reports documented features per class at the chosen years', () => {
    const r = documentedOverTime(atlas, E, [-300, 0, 100])
    expect(r.map((x) => x.features)).toEqual([0, 1, 2])
    expect(r[2].counts.misconception).toBe(1)
  })
  it('overlap is a dataset-overlap measure over documented features only', () => {
    expect(featureOverlap(atlas, E, 200, K, 200)).toMatchObject({ both: 1, onlyA: 1, onlyB: 0 })
  })
})
