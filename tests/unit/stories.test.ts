import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { validateAtlas } from '../../scripts/lib/checks.mjs'
import type { Story } from '../../src/lib/types'

const prod = () => normalise(loadRaw())
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const errs = (d: unknown) => (validateAtlas(d) as { errors: string[] }).errors

describe('stories', () => {
  const stories: Story[] = prod().stories
  it('ships several stories, each with at least two steps', () => {
    expect(stories.length).toBeGreaterThanOrEqual(4)
    for (const s of stories) expect(s.steps.length).toBeGreaterThanOrEqual(2)
  })
  it('keeps every step tied to claims, a map annotation or a persona', () => {
    for (const s of stories) for (const st of s.steps) expect((st.claimIds?.length ?? 0) + (st.state.worldMapId ? 1 : 0) + (st.state.persona ? 1 : 0)).toBeGreaterThan(0)
  })
  it('production data validates', () => { expect(errs(prod())).toEqual([]) })
  it('rejects a step that points at a missing claim', () => {
    const d = clone(prod()); d.stories[0].steps[0].claimIds = ['nope']
    expect(errs(d).some((e: string) => /unknown claim "nope"/.test(e))).toBe(true)
  })
  it('rejects a step whose claim belongs to another perspective', () => {
    const d = clone(prod()); d.stories[0].steps[0].state.perspectiveId = 'ptolemy'; d.stories[0].steps[0].state.year = 150
    expect(errs(d).some((e: string) => /belongs to/.test(e))).toBe(true)
  })
  it('rejects text-only steps, which would be unsourced', () => {
    const d = clone(prod()); d.stories[0].steps[0].claimIds = []
    expect(errs(d).some((e: string) => /text alone would be unsourced/.test(e))).toBe(true)
  })
  it('rejects a claim that starts after the step year', () => {
    const d = clone(prod()); d.stories[0].steps[0].state.year = 1260
    expect(errs(d).some((e: string) => /after the step year/.test(e))).toBe(true)
  })
})
