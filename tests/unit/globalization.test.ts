import { expect, it } from 'vitest'
import { ctx, land } from '../fixtures/atlas-world'
import { figureAt } from '../../src/lib/figure'
import { MODEL } from '../../src/lib/knowledge/model'
import { nameExposure } from '../../src/lib/knowledge/earlySchool'
import { geographicDepth } from '../../src/lib/knowledgeProfile'
import { modernHorizon, modernChangeYears } from '../../src/lib/modern'
import { ROLES } from '../../src/lib/roles'

it('requires two benchmarks and keeps thresholds and missing areas distinct',()=>{
  const read=(id:string,y:number)=>nameExposure(MODEL,id,'commoner',y,false)
  expect(read('central-europe',1904)).toBeNull()
  expect(read('central-europe',1905)?.refs).toContain('kn-kozenn')
  expect(read('central-europe',1950)).toBeNull()
  for(const id of ['hawaii','west-african-coast','east-european-forest'])
    expect(nameExposure(MODEL,id,'scholar',1949,true)).toBeNull()
  for(const id of ['ganges','east-african-lakes','southern-africa']){
    expect(read(id,1949)).toBeNull()
    expect(nameExposure(MODEL,id,'official',1949,false)).toBeTruthy()
  }
})
it('lists every change in the statistical layer and never creates reports from the proxy',()=>{
  for(const z of ctx.S.zones.filter(z=>z.from===1801)) for(const role of ROLES) {
    const changes=new Set(modernChangeYears(z,role,'baseline'))
    let last=''
    for(let y=1870;y<=2026;y++){
      const rows=modernHorizon(z,y,role,'baseline')?.areas??[]
      if(y<1950 && rows.some(a=>a.report || a.tier!=='hypothetical' || a.id==='horizon-antarctica'))
        throw Error(z.id+' '+role+' '+y)
      const key=rows.map(a=>a.id+a.tier).join()
      if(last!==key && y>1870) expect(changes.has(y),z.id+' '+role+' '+y).toBe(true)
      last=key
    }
  }
},30000)
it('keeps possible map placement independent from general awareness and detail',()=>{
  const at=(lon:number,lat:number,year:number,role:'commoner'|'scholar')=>
    figureAt(ctx,land,{lon,lat},year,role,'reconstruction','en',null,false).observer!
  const modern=geographicDepth(at(12.5,41.9,2026,'commoner'))
  expect(modern.names).toHaveLength(7)
  expect(modern.maps).toEqual([])
  expect(modern.details).toEqual([])
  expect(geographicDepth(at(140.87,38.27,1800,'scholar')).maps).toContain('horizon-africa')
})
it('keeps the restricted reports in Edo local, hypothetical and role-bound',()=>{
  const at=(lon:number,role:'official'|'commoner')=>figureAt(ctx,land,{lon,lat:35.68},1801,role,'reconstruction','en',null,false).observer!
  expect(at(139.76,'official').resolution.features.get('area-central-europe')?.tier).toBe('hypothetical')
  expect(at(139.76,'commoner').resolution.features.has('area-central-europe')).toBe(false)
  expect(at(139.1,'official').channels.some(c=>c.id==='edo-reports')).toBe(false)
})
