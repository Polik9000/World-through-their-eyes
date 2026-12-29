import { it, expect } from 'vitest'
import { ctx, land } from '../fixtures/atlas-world'
import { figureAt } from '../../src/lib/figure'
import { schoolProxy } from '../../src/lib/knowledge/earlySchool'
import { MODEL } from '../../src/lib/knowledge/model'
import { modernChangeYears, modernHorizon } from '../../src/lib/modern'

it('resolves coastal land in both modes and leaves adjacent open water alone', () => {
  for (const classic of [true,false]) {
    const at = (lon:number,lat:number) => figureAt({...ctx,classic},land,{lon,lat},1900,'commoner','reconstruction','en',null,false)
    for (const [lon,lat,area] of [
      [72.83,18.95,'deccan-south-india'],[-74,40.71,'mid-atlantic'],
      [-58.38,-34.6,'chaco-pampas'],[-157.86,21.31,'hawaii']
    ] as const) expect(at(lon,lat).zone?.areaIds).toContain(area)
    for (const [lon,lat] of [[72.4,18.95],[-73.8,40.4],[-57.8,-34.6],[-157.86,21.12]])
      expect(at(lon,lat).located.status).toBe('ocean')
  }
})

it('does not turn averages into attendance, an event, polar knowledge or a later estimate', () => {
  const zone = ctx.S.zones.find(z=>z.id==='regional:japan:1801')!
  const read = (year:number) => modernHorizon(zone,year,'commoner','baseline')
  expect(read(1909)).toBeNull()
  expect(read(1939)?.refs).toContain('kn-global-school')
  expect(read(1939)?.refs).not.toContain('kn-early-school')
  expect(read(1940)?.areas).toHaveLength(6)
  expect(read(1949)?.areas.every(a=>a.tier==='hypothetical' && !a.report && a.refs.includes('kn-early-school'))).toBe(true)
  expect(read(1950)?.refs).not.toContain('kn-early-school')
  expect(modernHorizon(zone,1949,'commoner','restricted')).toBeNull()
  expect(modernChangeYears(zone,'commoner','baseline')).toContain(1940)
  expect(schoolProxy(MODEL,'japan','merchant',1899,false)).toBeNull()
  expect(schoolProxy(MODEL,'japan','merchant',1900,false)).toBeTruthy()
  expect(schoolProxy(MODEL,'japan','commoner',1900,true)).toBeTruthy()
  for (const id of ['hawaii','northern-australia','ganges','italy'])
    expect(schoolProxy(MODEL,id,'scholar',1949,true)).toBeNull()
})

it('keeps new group records hypothetical, local and role-specific', () => {
  for (const classic of [true,false]) for (const a of MODEL.audiences!.filter(g=>['manaus-wharf','timbuktu-gold'].includes(g.id))) {
    const at = (restricted:boolean) => figureAt({...ctx,classic,access:restricted?'restricted':'baseline'},land,a.site,a.year,'merchant','reconstruction','en',null,false).observer!
    for (const id of a.claims) {
      const fid=ctx.index.atlas.claims.find(c=>c.id===id)!.featureId
      const f=at(false).resolution.features.get(fid)
      expect(f?.tier).toBe('hypothetical')
      expect(f?.primary.claim.recon?.contextClaim).toBe(id)
      expect(at(true).resolution.features.get(fid)?.primary.claim.recon?.contextClaim).not.toBe(id)
    }
  }
})

it('separates reports from missing national statistics in Greenland', () => {
  const pos={lon:-45.5,lat:60.98}
  const zone=ctx.S.zones.find(z=>z.id==='regional:greenland-coast:1801')!
  expect(modernHorizon(zone,2026,'commoner','baseline')).toBeNull()
  for (const classic of [true,false]) for (const year of [1975,2000,2026]) {
    const at = (strict:boolean) => figureAt({...ctx,classic},land,pos,year,'commoner',strict?'attested':'reconstruction','en',null,false).observer!
    expect(at(false).resolution.features.get('area-scandinavia')?.tier).toBe('hypothetical')
    expect(at(true).resolution.features.has('area-scandinavia')).toBe(false)
    if (!classic) {
      const area=at(false).horizon?.areas.find(a=>a.id==='horizon-europe')
      expect(area?.tier).toBe('hypothetical')
      expect(area?.refs).toContain(year===1975?'kn-greenland-pupils':'kn-greenland-government')
    }
  }
})
