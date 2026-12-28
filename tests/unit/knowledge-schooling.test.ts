import { describe, expect, it } from 'vitest'
import { figuresAt, schoolReach } from '../../src/lib/knowledge/schooling'
import { MODEL, paramsWith, type AccessRow, type AreaAccess } from '../../src/lib/knowledge/model'
import { modernChangeYears, modernHorizon, onlineContext } from '../../src/lib/modern'
import { ROLES, type RoleId } from '../../src/lib/roles'
import { contact, estimate, model, world, zone } from '../fixtures/knowledge-world'

const row = (decade: number, low: number, high = low, o: Partial<AccessRow> = {}): AccessRow => ({ decade, low, high, ...o })
const data = (series: AccessRow[], options: Partial<AreaAccess> = {}) => model({access:{a:{countries:['X'],series,...options}}})
const tier = (m: ReturnType<typeof data>, y: number, role: RoleId = 'commoner', connected = false) => {
  const r = schoolReach(m, 'a', role, y, connected)
  return r.probable?.tier ?? r.possible?.tier ?? null
}
const here = zone('home',['a'],1801,2026)
describe('Access estimates are conditional on current evidence', () => {
  it('updates both directions and expires at the first missing decade', () => {
    const m = data([row(1950,90), row(1960,30), row(1970,5), row(1980,90)])
    expect([1949,1950,1959,1960,1970,1980,1990,2026].map(y=>tier(m,y))).toEqual([null,'probable','probable','hypothetical',null,'probable',null,null])
    expect(modernHorizon(here,1971,'commoner','baseline',[],m)).toBeNull()
    expect(modernChangeYears(here,'commoner','baseline',m)).toEqual(expect.arrayContaining([1950,1960,1970,1980,1990]))
  })
  it('cannot convert a statistical opportunity into persistent memory at an unrelated endpoint', () => {
    const w = world({zones:[here], channels:[contact('office','a',['c'],1950,1959,{commoner:'probable'})], model:data([row(1950,90),row(1960,5)])})
    expect(estimate(w.at('a',1959,'commoner'),'horizon-africa')).toBe('probable information')
    expect(estimate(w.at('a',1960,'commoner'),'horizon-africa')).toBeNull()
    expect(estimate(w.at('a',1960,'commoner'),'c')).toBe('probable memory')
  })
  it('requires the minimum across the area for a probable estimate', () => {
    expect(tier(data([row(1950,2,60)]),1950)).toBe('hypothetical')
    expect(tier(data([row(1950,55,90)]),1950)).toBe('probable')
    expect(tier(data([row(1950,5)]),1950)).toBeNull()
  })
  it('covers the thresholds for all five roles and enhanced access', () => {
    const m = data([row(1950,19),row(1960,30),row(1970,35)])
    for(const role of ROLES) {
      const expected = role==='commoner' ? [null,'hypothetical','hypothetical'] : ['traveller','merchant'].includes(role) ? ['hypothetical','hypothetical','probable'] : ['hypothetical','probable','probable']
      expect([1950,1960,1970].map(y=>tier(m,y,role))).toEqual(expected)
      expect(tier(m,1960,role,true)).toBe(tier(m,1960,'scholar'))
    }
  })
  it('supports hypothetical radio experiments only, with an all-country minimum for a stronger signal', () => {
    const given = (low:number, radio:number, radioHigh=radio) => tier(data([row(1950,low,low,{radio,radioHigh})]),1950)
    expect([given(5,40),given(25,40),given(25,19),given(5,5,40),given(25,5,40)]).toEqual(['hypothetical','probable','hypothetical','hypothetical','hypothetical'])
    expect(tier(data([row(1900,5,5,{radio:99})]),1900)).toBeNull()
  })
  for (const flag of [{missing:1},{borrowed:true},{incompleteSchool:true},{basis:'literacy' as const}]) {
    it('never promotes '+JSON.stringify(flag)+' even with radio, earlier complete data or wider access',()=>{
      for(const partial of [false,true]) for(const role of ROLES) for(const connected of [false,true]) {
        const m = data([row(1950,95,95,{radio:50}),row(1980,99,99,{radio:80,...flag})],{partial})
        expect(tier(m,1980,role,connected)).toBe('hypothetical')
      }
    })
  }
  it('a long sequence of national figures is still not local evidence',()=>{
    const m = data([row(1950,95,95,{radio:50}),row(1980,99,99,{radio:90}),row(1990,30)],{partial:true})
    expect([1950,1980,1990].map(y=>tier(m,y))).toEqual(['hypothetical','hypothetical',null])
  })
  it('does not backdate the first observation or trust stale or future inputs',()=>{
    expect(tier(data([row(1870,90)]),1840)).toBeNull()
    expect(tier(data([row(1950,90)],{from:1955}),1954)).toBeNull()
    for(const asOf of [1750,1940,1951]) expect(tier(data([row(1950,90,90,{asOf})]),1950)).toBeNull()
    expect(schoolReach(model(),'a','scholar',2026)).toEqual({})
  })
})
describe('Distributed observations',()=>{
  it('allows genuine geographic gaps, no borrowed or radio rows and no projections after 2020',()=>{
    expect(Object.keys(MODEL.access)).toHaveLength(95)
    expect(figuresAt(MODEL,'greenland-coast',2026)).toBeNull()
    const rows = Object.values(MODEL.access).flatMap(a=>a.series)
    expect(rows.length).toBeGreaterThan(650)
    expect(rows.every(r=>r.decade>=1950 && r.decade<=2020 && r.radio==null && r.radioHigh==null && !r.borrowed)).toBe(true)
    expect(rows.some(r=>r.basis==='mixed')).toBe(true)
    expect(rows.some(r=>!!r.missing)).toBe(true)
  })
  it('never uses a remote national proxy to assert probable awareness, even for scholars',()=>{
    for (const [area,a] of Object.entries(MODEL.access)) for(const r of a.series) for (const role of ROLES) {
      const out = schoolReach(MODEL,area,role,r.decade)
      if (a.partial || r.missing || r.incompleteSchool) expect(out.probable).toBeUndefined()
      if (out.possible) expect(out.possible.row).toBe(figuresAt(MODEL,area,r.decade))
    }
  })
  it('lowering the thresholds can only raise the estimate in a given year',()=>{
    const at = (side:'low'|'high')=>({...MODEL,params:paramsWith('schoolShare',side)})
    const models=[at('low'),MODEL,at('high')]
    for (const [area,a] of Object.entries(MODEL.access)) for(const r of a.series) for(const role of ROLES) {
      const [lo,mid,hi]=models.map(m=>{const s=schoolReach(m,area,role,r.decade);return s.probable?2:s.possible?1:0})
      expect(lo>=mid && mid>=hi).toBe(true)
    }
  })
})

it('dates national context independently and never creates awareness from Internet access', () => {
  expect(onlineContext(['USA'],1999)).toBeNull()
  expect(onlineContext(['USA'],2000)?.en).toContain('2000')
  expect(onlineContext(['USA','XXX'],2026)?.cs).toContain('1/2')
  expect(onlineContext(['USA'],2028)).toBeNull()
  const m = data([],{countries:['USA']})
  expect(modernHorizon(here,2026,'commoner','baseline',[],m)).toBeNull()
})
