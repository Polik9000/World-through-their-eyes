import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { loadSettlementRaw, buildSettlement } from '../../scripts/lib/settlement.mjs'
// @ts-expect-error plain ESM script modules
import { validateSettlement } from '../../scripts/lib/checks.mjs'

const data = normalise(loadRaw()) as Record<string, unknown>
const fresh = () => buildSettlement(JSON.parse(JSON.stringify(loadSettlementRaw())))
const errorsOf = (S: unknown) => validateSettlement(S, data).errors as string[]

describe('settlement data validation', () => {
  it('the authored data is valid', () => { expect(errorsOf(fresh())).toEqual([]) })
  it('rejects a missing Czech name, year 0, an unknown source, an individual traveller as the documented perspective and an unclosed ring', () => {
    const S = fresh(), z = S.zones.find((q: any) => !q.generic)
    z.name = { en: 'Only English' }; expect(errorsOf(S).join('\n')).toMatch(/English and Czech|settlement_zone/)
    const S2 = fresh(); S2.zones.find((q: any) => !q.generic).from = 0; expect(errorsOf(S2).join('\n')).toMatch(/year 0|invalid/)
    const S3 = fresh(); S3.zones.find((q: any) => !q.generic).refs = ['no-such-source']; expect(errorsOf(S3).join('\n')).toMatch(/no-such-source|source/)
    const S4 = fresh(); S4.zones.find((q: any) => !q.generic).documentedPerspectiveId = 'marco-polo'; expect(errorsOf(S4).join('\n')).toMatch(/individual/)
    const S5 = fresh(); S5.areas[0].polygon = S5.areas[0].polygon.slice(0, -1); expect(errorsOf(S5).join('\n')).toMatch(/ring|closed|polygon/)
  })
})

it('rejects invented evidence, invalid origins and chronology gaps in information channels',()=>{
  const S=fresh()
  S.channels[0].roles.scholar='documented'
  S.channels[0].zones=['missing']
  S.channels[0].refs.push('invalid-context')
  S.epochs[1].from++
  const problems=errorsOf(S).join('\n')
  for(const reason of ['invalid information','inactive origin','unknown context','epoch']) expect(problems).toContain(reason)
})
