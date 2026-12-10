import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { validateAtlas } from '../../scripts/lib/checks.mjs'
import { CERTAINTY_ORDER, certaintyCounts, clampStage, documentedThrough, weakestStage } from '../../src/lib/chain'
import { decodeState, encodeState, DEFAULT_STATE } from '../../src/lib/urlstate'
import type { KnowledgeChainFile } from '../../src/lib/types'
import { en } from '../../src/i18n/en'

const raw = normalise(loadRaw())
const file = raw.knowledgeChains as KnowledgeChainFile
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const errs = (d: unknown) => (validateAtlas(d) as { errors: string[] }).errors

describe('knowledge chains: data', () => {
  it('ships at least two chains with a documented transfer of specific geographical information', () => {
    expect(file.chains.length).toBeGreaterThanOrEqual(2)
    for (const c of file.chains) expect(c.stages.some((s) => s.certainty === 'documented' || s.certainty === 'documented_attribution')).toBe(true)
    const ids = file.chains.map((c) => c.id)
    expect(ids).toContain('tupaia-to-endeavour')
  })
  it('validates with no errors', () => { expect(errs(raw)).toEqual([]) })
  it('keeps all five certainty classes distinct and declared', () => {
    expect(Object.keys(file.certaintyClasses).sort()).toEqual([...CERTAINTY_ORDER].sort())
  })
  it('states a gap in every chain instead of implying completeness', () => {
    for (const c of file.chains) expect(c.stages.some((s) => s.certainty === 'insufficient_evidence'), c.id).toBe(true)
  })
  it('has English labels for every class, medium and description', () => {
    for (const c of CERTAINTY_ORDER) { expect((en as Record<string, string>)[`kcC_${c}`]).toBeTruthy(); expect((en as Record<string, string>)[`kcCdesc_${c}`]).toBeTruthy() }
    for (const c of file.chains) for (const s of c.stages) expect((en as Record<string, string>)[`kcM_${s.medium}`], s.medium).toBeTruthy()
  })
})

describe('knowledge chains: validation rejects broken data', () => {
  const bad = (f: (d: any) => void) => { const d = clone(raw) as any; f(d.knowledgeChains); return errs(d) }
  it('unknown source, feature and claim', () => {
    expect(bad((k) => { k.chains[0].stages[1].evidence[0].sourceId = 'nope' }).join('\n')).toMatch(/unknown source/)
    expect(bad((k) => { k.chains[0].subjectFeatureIds.push('nowhere') }).join('\n')).toMatch(/unknown subject feature/)
    expect(bad((k) => { k.chains[0].stages[1].claimIds = ['no-such-claim'] }).join('\n')).toMatch(/unknown claim/)
  })
  it('a documented stage needs a source; a gap must not cite one', () => {
    expect(bad((k) => { k.chains[0].stages[1].evidence = [] }).join('\n')).toMatch(/must cite a source/)
    expect(bad((k) => { const g = k.chains[0].stages.find((s: any) => s.certainty === 'insufficient_evidence'); g.evidence = [{ sourceId: 'strabo', locator: '2.1.9 test' }] }).join('\n')).toMatch(/must not cite evidence/)
  })
  it('an undeclared certainty class is an error', () => {
    expect(bad((k) => { k.chains[0].stages[0].certainty = 'probably' }).length).toBeGreaterThan(0)
  })
  it('a chain with nothing documented is rejected', () => {
    expect(bad((k) => { for (const s of k.chains[0].stages) if (s.certainty === 'documented' || s.certainty === 'documented_attribution') { s.certainty = 'inferred' } }).join('\n')).toMatch(/at least one documented/)
  })
})

describe('knowledge chains: helpers and links', () => {
  const tup = file.chains.find((c) => c.id === 'tupaia-to-endeavour')!
  it('weakest stage is the gap, counts stay per class', () => {
    expect(weakestStage(tup).certainty).toBe('insufficient_evidence')
    const n = certaintyCounts(tup)
    expect(n.documented).toBeGreaterThanOrEqual(2)
    expect(n.inferred).toBe(1)
  })
  it('documentedThrough stops at the first non-documented stage', () => {
    expect(documentedThrough(tup, 0)).toBe(false) // stage 0 is inferred
    const z = file.chains.find((c) => c.id === 'megasthenes-to-strabo')!
    expect(documentedThrough(z, 2)).toBe(false) // attribution is not direct transmission
    expect(z.stages.slice(0, 3).every((x) => x.certainty === 'documented_attribution')).toBe(true)
    expect(documentedThrough(z, 3)).toBe(false)
  })
  it('clamps a stale stage index', () => {
    expect(clampStage(tup, 99)).toBe(tup.stages.length - 1)
    expect(clampStage(tup, -3)).toBe(0)
    expect(clampStage(tup, NaN)).toBe(0)
  })
  it('round-trips through the URL and ignores unsafe values', () => {
    const h = encodeState({ ...DEFAULT_STATE, chain: 'tupaia-to-endeavour', chainStage: 2 })
    expect(h).toContain('ch=tupaia-to-endeavour'); expect(h).toContain('chs=2')
    expect(decodeState(h)).toMatchObject({ chain: 'tupaia-to-endeavour', chainStage: 2 })
    expect(decodeState('#ch=<script>')).not.toHaveProperty('chain')
    expect(decodeState('#ch=a&chs=-4')).toMatchObject({ chain: 'a', chainStage: 0 })
  })
  it('Strabo quoting Megasthenes is attribution, never direct transmission; the gap stays', () => {
    const m = file.chains.find((c) => c.id === 'megasthenes-to-strabo')!
    expect(m.stages.find((x) => x.id === 'meg-3')!.certainty).toBe('documented_attribution')
    expect(m.stages.find((x) => x.id === 'meg-gap')!.certainty).toBe('insufficient_evidence')
    expect(m.stages.some((x) => x.certainty === 'documented')).toBe(false)
  })
  it('Zhao questioned foreign merchants (preface), cites Kolnin, and the earlier youth stage is only speculative', () => {
    const c = file.chains.find((x) => x.id === 'zhou-qufei-to-zhao-rugua')!
    expect(c.stages.find((x) => x.id === 'zz-1')!.certainty).toBe('documented')
    expect(c.stages.find((x) => x.id === 'zz-1')!.evidence.some((e) => e.sourceId === 'kolnin-2018')).toBe(true)
    expect(c.stages.find((x) => x.id === 'zz-0')!.certainty).toBe('speculative')
    expect(c.stages.every((x) => x.yearTo == null || x.yearTo <= 1225)).toBe(true)
  })
})
