import { describe, expect, it } from 'vitest'
import { atlasStats, coverageGrid, timelineRanges, documentedOverTime, featureOverlap } from '../../src/lib/stats'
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

describe('derived timeline ranges', () => {
  const at = (...years: number[]) => syntheticAtlas(years.map((y, i) => claim({ id: `r${i}`, perspectiveId: E, featureId: 'synthetic-a', knowledgeType: 'visited', firstDocumentedYear: y })))
  it('never leaves a published claim outside the default grid (early Egyptian, Cook 1769, Humboldt 1803)', () => {
    for (const ys of [[-2480], [1769], [1803], [-2480, 1803]]) {
      const a = at(...ys), rows = coverageGrid(a), cells = rows.find((r) => r.perspectiveId === E)!.cells
      expect(cells.reduce((n, c) => n + c.claims, 0)).toBe(ys.length)
    }
    expect(timelineRanges(at(1803)).grid[1]).toBeGreaterThan(1803)
    expect(timelineRanges(at(-2480)).grid[0]).toBeLessThanOrEqual(-2480)
  })
  it('keeps the four ranges separate', () => {
    const r = timelineRanges(at(-2480, 1803))
    expect(r.claims).toEqual([-2480, 1803]); expect(r.app).toEqual([-3000, 2026]); expect(r.perspectives[0]).toBe(-500)
  })
  it('handles an atlas with no claims: grid follows the modelled periods and every cell is no_data or not_existing', () => {
    const a = syntheticAtlas([]); const r = timelineRanges(a); expect(r.claims).toBeNull()
    for (const row of coverageGrid(a)) for (const c of row.cells) expect(['no_data', 'not_existing']).toContain(c.state)
  })
  it('puts claims at -1 and 1 in adjacent buckets and never produces a year-0 header', () => {
    const rows = coverageGrid(at(-1, 1), -400, 400, 400), cells = rows.find((r) => r.perspectiveId === E)!.cells
    expect(cells.map((c) => [c.from, c.to, c.claims])).toEqual([[-400, -1, 1], [1, 400, 1]])
    for (const row of coverageGrid(at(-1, 1))) for (const c of row.cells) { expect(c.from).not.toBe(0); expect(c.to).not.toBe(0) }
  })
  it('marks a modelled but empty period as no_data rather than ignorance', () => {
    const cells = coverageGrid(at(-2480), -2800, 400, 400).find((r) => r.perspectiveId === E)!.cells
    expect(cells.some((c) => c.state === 'no_data')).toBe(true)
  })
})
