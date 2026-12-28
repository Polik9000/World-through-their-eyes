import { describe, expect, it } from 'vitest'
import { observe, answer } from '../fixtures/atlas-world'
import { MODEL } from '../../src/lib/knowledge/model'
import { informationTier } from '../../src/lib/local'
import { addYears } from '../../src/lib/years'

describe('Site and audience of primary reports', () => {
  for (const c of MODEL.hubs.filter(c => c.event)) it(c.id!, () => {
    const role = Object.keys(c.roles)[0] as keyof typeof c.roles
    const here = observe(c.site!, c.from, role)!
    expect(here?.channels).toContain(c)
    for (const t of c.targets) expect(answer(here, t)).not.toBe('no')
    expect(observe(c.site!, addYears(c.from,-1), role)?.channels).not.toContain(c)
    expect(observe(c.site!, c.from, role, 'attested')?.channels).toEqual([])
    expect(informationTier(c, role, 'restricted')).toBeNull()
    if (!c.roles.commoner) expect(informationTier(c, 'commoner', 'connected')).toBeNull()
  })
  it('does not turn a treaty into a map or evidence for the entire country', () => {
    const p = {lon:100.5,lat:13.75}
    expect(answer(observe(p,1833,'official'),'mid-atlantic')).toBe('hypothetical information')
    expect(answer(observe(p,1834,'official'),'mid-atlantic')).toBe('hypothetical memory')
    expect(answer(observe(p,1836,'official'),'mid-atlantic')).toBe('hypothetical information')
    expect(answer(observe(p,1836),'mid-atlantic')).toBe('no')
    expect(answer(observe({lon:98.99,lat:18.8},1836,'official'),'mid-atlantic')).toBe('no')
    expect(answer(observe(p,1836,'official'),'horizon-north-america')).toBe('no')
  })
})

describe('Claims actually visible under the pin', () => {
  for (const a of MODEL.audiences!) it(a.id, () => {
    const claims = (evidence:'attested'|'reconstruction',year = a.year,role = a.role) =>
      [...observe(a.site,year,role,evidence)!.resolution.features.values()].map(({primary:{claim:c}}) => c.recon?.contextClaim ?? c.id)
    for (const id of a.claims) {
      expect(claims('reconstruction')).toContain(id)
      expect(claims('attested').includes(id)).toBe(a.scope === 'office')
      expect(claims('reconstruction',a.year-1)).not.toContain(id)
      expect(claims('reconstruction',a.year+1)).not.toContain(id)
      expect(claims('reconstruction',a.year,'scholar')).not.toContain(id)
    }
  })
})

it('switches in both directions at the same pin and never changes strict evidence', async () => {
  const { ctx,land } = await import('../fixtures/atlas-world')
  const { figureAt } = await import('../../src/lib/figure')
  const view=(classic:boolean,year:number,strict=false) => figureAt({...ctx,classic},land,{lon:100.5,lat:13.75},year,'official',strict?'attested':'reconstruction','en',null,false).observer!
  expect(answer(view(true,1833),'mid-atlantic')).toBe('hypothetical information')
  expect(answer(view(true,1834),'mid-atlantic')).toBe('no')
  expect(answer(view(false,1834),'mid-atlantic')).toBe('hypothetical memory')
  expect(view(true,1834).lineage).toBeNull()
  expect(view(true,1834,true).resolution.features).toEqual(view(false,1834,true).resolution.features)
  expect(view(true,2026).horizon?.refs).toContain('mh-attainment')
  expect(view(false,2026).horizon?.refs).toContain('kn-internet')
})
