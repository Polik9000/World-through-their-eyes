import { expect, it } from 'vitest'
import { ctx,land } from '../fixtures/atlas-world'
import { figureAt, figureChangeYears, type RoleId } from '../../src/lib/figure'
import { modernHorizon, schoolGap } from '../../src/lib/modern'
import { examples } from '../../src/components/ObserverExamples'
import { statisticalCode } from '../../src/lib/knowledge/spatial'

const pin=(lon:number,lat:number,year:number,role:RoleId='commoner',classic=false)=>
  figureAt({...ctx,classic},land,{lon,lat},year,role,'reconstruction','en',null,false).observer!

it('launches every preset on land with its role and actual observer position',()=>{
  for (const {lon,lat,year,role,en} of examples) {
    const o=pin(lon,lat,year,role,true)
    expect(o?.pos,en).toEqual({lon,lat})
    expect(o?.role,en).toBe(role)
    expect(o?.resolution.features.size,en).toBeGreaterThan(0)
  }
})
it('keeps transport events local, directional and audience-bound',()=>{
  for (const classic of [true,false]) {
    const manila=(year:number,r:RoleId)=>pin(120.98,14.6,year,r,classic)
    const west='area-california-great-basin'
    expect(manila(1935,'official').resolution.features.get(west)?.tier).toBe('hypothetical')
    expect(manila(1935,'commoner').resolution.features.has(west)).toBe(false)
    expect(manila(1934,'official').resolution.features.has(west)).toBe(false)
    expect(pin(-95.94,41.26,1869,'traveller',classic).resolution.features.get(west)?.tier).toBe('hypothetical')
    expect(pin(-157.86,21.31,1935,'official',classic).resolution.features.has(west)).toBe(true)
    const school=pin(-75.16,39.95,1839,'scholar',classic)
    expect(school.channels.some(c=>c.refs.includes('kn-school-philadelphia') && c.targets.includes('horizon-africa'))).toBe(true)
    expect(school.horizon?.areas.some(t=>t.id==='horizon-africa')).toBe(true)
    expect(school.resolution.features.has('area-horizon-antarctica')).toBe(false)
  }
})
it('steps through a new school opportunity without backdating, with matching gap explanations',()=>{
  const pos={lon:77.21,lat:28.61},zone=pin(pos.lon,pos.lat,1950).zone
  const years=figureChangeYears(ctx,land,pos,'commoner')
  const rows=(y:number)=>modernHorizon(zone,y,'commoner','baseline',[],undefined,pos,ctx.S)?.areas ?? []
  expect(rows(1949)).toHaveLength(0)
  expect(rows(1950).length).toBeLessThan(5)
  expect(rows(1950).length).toBeGreaterThan(0)
  expect(rows(1960).length).toBeGreaterThan(rows(1950).length)
  expect(schoolGap(zone,1950,'commoner',false,'horizon-south-america',undefined,pos,ctx.S)?.reason.en).toContain('regional scenario')
  const london=pin(-.12,51.51,1900)
  expect(schoolGap(london.zone,1900,'commoner',false,'horizon-north-america',undefined,london.pos,ctx.S)?.reason.en).toContain('several years')
  for(let y=1950;y<=2026;y++){
    if(rows(y).map(a=>a.id+a.tier).join()!==rows(y-1).map(a=>a.id+a.tier).join()) expect(years).toContain(y)
  }
})
it('does not silently inherit the higher estimate at a disputed statistical edge',()=>{
  const pair=[-57.4375,-57.40625].map(lon=>({lon,lat:-30}))
  expect(new Set(pair.map(statisticalCode))).toEqual(new Set(['ARG','BRA']))
  const counts=pair.map(pos=>pin(pos.lon,pos.lat,1949).horizon?.areas.length??0)
  expect(Math.abs(counts[0]-counts[1])).toBeLessThan(2)
  expect(Math.max(...counts)).toBeLessThan(6)
  expect(pin(14.42,50.08,2026).horizon?.areas).toHaveLength(7)
})

it('separates other people’s reports from the selected local audience',()=>{
  for (const classic of [true,false]){
    const resident=pin(14.42,50.08,1400,'commoner',classic)
    const scholar=pin(14.42,50.08,1400,'scholar',classic)
    const vinland='northeast-north-america'
    expect(resident.withheldIds).toContain(vinland)
    expect(resident.resolution.features.has(vinland)).toBe(false)
    expect(scholar.resolution.features.get(vinland)?.primary.claim.id).toBe('latin-neamerica-mentioned-adam')
    for(const id of resident.individualIds) {
      expect(resident.resolution.features.get(id)?.primary.claim.recon?.ring).not.toBe('individual')
    }
    expect(resident.resolution.features.has('italy')).toBe(true)
  }
})
