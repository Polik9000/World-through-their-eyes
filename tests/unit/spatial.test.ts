import { expect,it } from 'vitest'
import { ctx,land } from '../fixtures/atlas-world'
import { figureAt } from '../../src/lib/figure'
import { MODEL } from '../../src/lib/knowledge/model'
import { atPoint, statisticalCode, spatialNote } from '../../src/lib/knowledge/spatial'
import { modernChangeYears, modernHorizon } from '../../src/lib/modern'
import { nameExposure } from '../../src/lib/knowledge/earlySchool'

it('uses Argentina on both sides of the schematic Brazilian interior edge',()=>{
  for (const lat of [-24.125,-24]) expect(statisticalCode({lon:-64,lat})).toBe('ARG')
  const model=atPoint(MODEL,'brazilian-interior',{lon:-64,lat:-24})
  expect(nameExposure(model,'brazilian-interior','commoner',1949,false)?.reason.en).toContain('ARG')
  expect(MODEL.access['brazilian-interior'].countries).toEqual(['BRA'])
  expect(atPoint(MODEL,'brazilian-interior')).toBe(MODEL)
})
it('keeps national estimates out of partial early zones and flags statistical boundaries',()=>{
  const area='central-australia'
  const north=atPoint(MODEL,'greenland-coast',{lon:-74,lat:59})
  expect(north.access['greenland-coast'].partial).toBe(true)
  expect(nameExposure(north,'greenland-coast','scholar',1949,true)).toBeNull()
  expect(nameExposure(atPoint(MODEL,area,{lon:134,lat:-24}),area,'scholar',1949,true)).toBeNull()
  expect(spatialNote('patagonia',1949,{lon:-68.65625,lat:-54},true).cs).toMatch(/CHL.*ARG|ARG.*CHL/)
  expect(statisticalCode({lon:0,lat:0})).toBeUndefined()
})
it('includes national threshold changes in the timeline and preserves restricted mode',()=>{
  const pos={lon:-.12,lat:51.51}
  const zone=ctx.S.zones.find(z=>z.id==='regional:british-isles:1801')!
  const read=(y:number)=>modernHorizon(zone,y,'commoner','baseline',[],MODEL,pos)
  expect(read(1899)).toBeNull()
  expect(read(1900)?.areas.every(a=>a.tier==='hypothetical' && a.refs.includes('kn-stat-map'))).toBe(true)
  expect(modernChangeYears(zone,'commoner','baseline',MODEL,pos)).toContain(1900)
  expect(modernHorizon(zone,1900,'commoner','restricted',[],MODEL,pos)).toBeNull()
})
it('limits the Lima letter to the office, place and year in both reconstructions',()=>{
  for(const classic of [true,false]){
    const has=(lon:number,year:number,role:'official'|'merchant',strict=false)=>
      figureAt({...ctx,classic},land,{lon,lat:-12.05},year,role,strict?'attested':'reconstruction','en',null,false)
        .observer?.channels.some(c=>c.id==='lima-letter' && c.roles[role]==='hypothetical')
    expect(has(-77.04,1801,'official')).toBe(true)
    expect(has(-77.04,1801,'merchant')).toBe(false)
    expect(has(-77.04,1801,'official',true)).toBe(false)
    expect(has(-77.04,1802,'official')).toBe(false)
    expect(has(-76.8,1801,'official')).toBe(false)
  }
})
