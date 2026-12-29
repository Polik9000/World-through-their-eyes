import { describe, expect, it } from 'vitest'
import { geoContains } from 'd3-geo'
import { forProjection } from '../../src/components/World'
// @ts-expect-error node types are not required by the app
import { readFileSync } from 'node:fs'
// @ts-expect-error data build module
import { compileContacts } from '../../scripts/lib/contacts.mjs'
import authored from '../../data/settlement/contacts.json'
import bibliography from '../../data/settlement/contact-sources.json'
import { witnesses } from '../../data/worldviews'
import { modernPoint, referenceProjection } from '../../src/lib/worldview'
import { buildIndex, resolveKnowledge } from '../../src/lib/resolve'
import { type Settlement, type Land, type Pos, locate } from '../../src/lib/settlement'
import { buildObserver, attestationDate, informationTier, type Evidence, type AccessScenario } from '../../src/lib/local'
import { modernHorizon, modernChangeYears, isHorizon } from '../../src/lib/modern'
import { knowledgeProfile } from '../../src/lib/knowledgeProfile'
import { figureAt, figureChangeYears, parsePos, type RoleId } from '../../src/lib/figure'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'
import { addYears } from '../../src/lib/years'
import { withKnowledgeSources } from '../../src/lib/knowledge/model'
import { inContactRange } from '../../src/lib/contacts'
import type { Atlas } from '../../src/lib/types'

const read = (name:string) => JSON.parse(readFileSync('public/data/'+name+'.json','utf8'))
const S: Settlement = withKnowledgeSources(read('settlement')), land: Land = read('land')
const geometry:GeoJSON.FeatureCollection = read('geometry')
const atlas:Atlas = read('atlas'), index = buildIndex(atlas)
const ctx = { index, S, geometry }
const at = (p:Pos, year:number, role:RoleId='commoner', evidence:Evidence='reconstruction', access:AccessScenario='baseline') =>
  figureAt({...ctx,access}, land, p, year, role, evidence, 'en', null, false).observer
const rome = { lon:12.5,lat:41.9 }, mexico = { lon:-99.13,lat:19.43 }
const sites = authored.sites
const channels = S.channels.filter(c=>c.site)
const covered = (p:Pos, y:number, r:RoleId='commoner') => at(p,y,r)?.horizon?.areas.length ?? 0

describe('Directional contacts, without automatic reciprocity or chaining', () => {
  it('every authored direction reaches its actual origin in the production land mask at both ends', () => {
    expect(channels.length).toBe(authored.events.reduce((sum,e)=>sum+e.directions.length,0))
    for (const c of channels) {
      expect(inContactRange(c,undefined)).toBe(false)
      expect(inContactRange(c,{lon:c.site!.lon,lat:c.site!.lat+4})).toBe(false)
      for (const year of [c.from,c.to]) {
        const pos = c.site!
        const loc = locate(S,land,pos,year)
        if (loc.status !== 'ok') throw Error(c.id+' '+loc.status)
        const role = Object.keys(c.roles)[0] as RoleId
        const local = buildObserver(ctx,loc.primary,year,role,'reconstruction','en',pos)
        expect(local.channels, c.id).toContain(c)
        for (const target of c.targets) expect(local.resolution.features.get('area-'+target)?.status, c.id).toBe('reconstructed')
        expect(buildObserver(ctx,loc.primary,year,role,'attested','en',pos).channels).toEqual([])
        for (const ref of c.refs) expect(S.bibliography[ref].url).toMatch(/^https?:\/\//)
      }
    }
  })
  it('Hispaniola has a later, weaker path to Iberia, confined to a local audience', () => {
    const {seville,hispaniola} = sites
    const has = (pos:Pos,year:number) => at(pos,year)?.channels.some(c=>c.id?.startsWith('taino-return'))
    expect(has(seville,1493)).toBe(true)
    expect(has(hispaniola,1493)).toBe(false)
    expect(has(hispaniola,1494)).toBe(true)
    expect(has(mexico,1494)).toBe(false)
    expect(at(hispaniola,1494)?.resolution.features.get('area-iberia')?.tier).toBe('hypothetical')
    expect(at(hispaniola,1492)?.resolution.features.has('area-iberia')).toBe(false)
    expect(at(hispaniola,1494,'commoner','reconstruction','restricted')?.resolution.features.has('area-iberia')).toBe(false)
  })
  it('a delayed relay via Manila remains hypothetical and cannot lead to a second relay', () => {
    const observer = (y:number)=>at(sites.acapulco,y,'merchant')!
    expect(observer(1573).channels.some(c=>c.relay)).toBe(false)
    const channel = observer(1576).channels.find(c=>c.relay)!
    expect(channel.relay).toBe('philippines')
    expect(informationTier(channel,'merchant','connected')).toBe('hypothetical')
    expect(observer(1576).resolution.features.get('area-south-china')?.tier).toBe('hypothetical')
    expect(observer(1576).channels.some(c=>c.id?.endsWith(':manila'))).toBe(false)
  })
  it('merchant networks do not grant endpoints on another segment',()=>{
    const han = at({lon:112.45,lat:34.62},100,'merchant')!
    const network = han.networks.find(n=>n.id==='silk-roads')!
    expect(network.core.map(m=>m.area)).toContain('north-china')
    expect(han.networkContacts.some(c=>c.networkId==='silk-roads' && ['italy','levant','iran-plateau'].includes(c.area))).toBe(false)
    expect(at(mexico,1450,'merchant')?.resolution.features.has('area-iberia')).toBe(false)
  })
  it('fails closed on impossible dates, relays, enlarged sites or missing sources',()=>{
    const invalid = (mutate:(d:typeof authored)=>void) => {
      const d = structuredClone(authored); mutate(d)
      expect(()=>compileContacts(d,bibliography)).toThrow()
    }
    invalid(d=>d.sites.kanesh.radiusKm=500)
    invalid(d=>d.events[0].directions[0].lag=-1)
    invalid(d=>d.events.find(e=>e.id==='porcelain-relay')!.directions[0].lag=0)
    invalid(d=>d.events[0].refs=['contact-absent'])
    expect(addYears(-1,1)).toBe(1)
  })
})

describe('Modern mass information is separate from settlement and certified knowledge',()=>{
  it('projects continental masks once at inland points and leaves open water clear',()=>{
    const shapes = geometry.features.filter(f=>isHorizon(String(f.id)))
      .map(f=>({id:String(f.id).slice('area-horizon-'.length),shape:forProjection(f.geometry)}))
    const hits = (p:[number,number]) => shapes.filter(f=>geoContains(f.shape,p)).map(f=>f.id)
    for (const [region,lon,lat] of [
      ['europe',12.5,41.9], ['africa',30,30], ['africa',46,-19], ['asia',102,34], ['asia',115,-2],
      ['north-america',-99,19], ['south-america',-62,-15], ['oceania',132,-23], ['antarctica',40,-80],
    ] as const) expect(hits([lon,lat])).toEqual([region])
    expect(hits([0,0])).toEqual([])
    expect(hits([150,-40])).toEqual([])
  })
  it('steps through the selected role and suppresses transmission dates in strict mode',()=>{
    const z=at(rome,1900)!.zone
    // Both roles use dated inputs. The Lahaina channel below is role-specific.
    expect(modernChangeYears(z,'scholar','baseline')).toContain(1950)
    expect(modernChangeYears(z,'commoner','baseline')).not.toContain(1900)
    expect(modernChangeYears(z,'scholar','restricted')).toEqual([])
    expect(figureChangeYears(ctx,land,sites.lahaina,'scholar')).toContain(1840)
    expect(figureChangeYears(ctx,land,sites.lahaina,'commoner')).not.toContain(1840)
    expect(figureChangeYears(ctx,land,sites.lahaina,'scholar','attested')).not.toContain(1840)
  })
  it('changes by place, period, role and opportunities for access',()=>{
    expect(covered(rome,100)).toBe(0)
    expect(covered({lon:2.35,lat:48.86},1250)).toBe(0)
    // Maps after Ricci were printed in Japan throughout the closed century. Scholars could own one, ordinary people are not assumed to.
    expect(covered(sites.sendai,1800)).toBe(0)
    const maps = at(sites.sendai,1800,'scholar')!
    expect(maps.horizon!.areas.map(a=>a.id).sort()).toEqual(['africa','asia','europe','north-america','south-america'].map(x=>'horizon-'+x))
    expect([...maps.recorded.values()].filter(r=>isHorizon(r.featureId)).every(r=>r.carrier.id==='jesuit-maps' && r.tier==='hypothetical')).toBe(true)
    expect(covered(sites.sendai,1869,'scholar')).toBeGreaterThan(covered(sites.sendai,1869))
    expect(covered(rome,1900)).toBe(0)
    expect(covered(rome,1900)).toBeLessThan(covered(rome,1950))
    const stronger = (year:number) => at(rome,year)!.horizon!.areas.filter(a=>a.tier==='probable').length
    expect(stronger(1950)).toBeLessThan(stronger(2000))
    expect(covered(rome,2000)).toBe(7)
    expect(covered(rome,2026)).toBe(7)
    expect(at(rome,2000,'commoner','attested')?.horizon).toBeNull()
    expect(at(rome,2026,'commoner','reconstruction','restricted')?.horizon).toBeNull()
    expect(at({lon:0,lat:0},2026)).toBeNull()
  })
  it('keeps staggered regional access distinct from actual attendance or individual knowledge',()=>{
    const zones = S.zones.filter(z=>z.from===1801)
    expect(zones.every(z=>z.areaIds.length===1)).toBe(true)
    const n = (year:number)=>zones.filter(z=>modernHorizon(z,year,'commoner','baseline')).length
    expect([n(1900),n(1920),n(1940)]).toEqual([11,18,24])
    expect(n(1950)).toBeLessThan(n(1970))
    expect(n(1970)).toBeLessThan(n(2000))
    expect(covered({lon:31.24,lat:30.04},1950)).toBe(0)
    expect(covered({lon:31.24,lat:30.04},1960)).toBeGreaterThan(0)
    expect(at(rome,1950)?.horizon?.refs).toContain('kn-schooling')
  })
  it('distinguishes all covered regions from Greenland without synthetic attestations',()=>{
    const active = S.zones.filter(z=>z.from<=2000 && z.to>=2000)
    expect(active).toHaveLength(95)
    for(const z of active) {
      const h = modernHorizon(z,2000,'commoner','baseline')
      if (z.areaIds.includes('greenland-coast')) {
        expect(h).toBeNull()
        continue
      }
      if (!h) throw Error('missing coverage: '+z.id)
      expect(h.areas,z.id).toHaveLength(7)
      for(const ref of h.refs) expect(S.bibliography[ref]?.title).toBeTruthy()
      expect(modernChangeYears(z)).toContain(2000)
      for(const f of buildObserver(ctx,z,2000,'commoner','reconstruction','en').resolution.features.values()) {
        if(!isHorizon(f.featureId)) continue
        expect(knowledgeProfile(f).scope).toBe('Awareness')
        expect(f.status).toBe('reconstructed')
        expect(attestationDate(f.primary.claim)).toBeNull()
      }
    }
  })
  it('a profession-specific generalisation stays out of the direct-only view',()=>{
    const merchant = at(mexico,1500,'merchant')!
    expect(merchant.counts.inferred).toBeGreaterThan(0)
    const strict = at(mexico,1500,'merchant','attested')!
    expect(strict.counts.inferred).toBe(0)
    for (const f of strict.resolution.features.values()) for (const v of f.claims) {
      expect(v.claim.evidenceBasis).toBe('direct_evidence')
      expect(v.state).toBe('active')
    }
    expect(knowledgeProfile()).toEqual({scope:'None',support:'None'})
  })
})

describe('Passages and historical maps',()=>{
  it('preserves ambiguous names and separates the scope of a statement from its support',()=>{
    const text = resolveKnowledge(index,'rome',100)
    expect(text.features.get('adulis')?.cls).toBe('reliable')
    expect(knowledgeProfile(text.features.get('chryse-periplus'))).toEqual({scope:'Position',support:'Direct'})
    expect(text.features.get('thina')?.cls).toBe('indirect')
    expect(resolveKnowledge(index,'han-china',100).features.has('huangzhi')).toBe(true)
    for (const id of ['thina','huangzhi','chryse-periplus']) expect(geometry.features.some(f=>f.id===id)).toBe(false)
    expect(resolveKnowledge(index,'norse',1021).features.has('lanse-aux-meadows')).toBe(true)
    expect(resolveKnowledge(index,'norse',1022).features.has('lanse-aux-meadows')).toBe(false)
  })
  it.each(witnesses)('$id has bounded pins and resolvable local references',work=>{
    const [w,h] = work.size
    for(const d of work.details) {
      expect(d.pin[0]).toBeGreaterThanOrEqual(0); expect(d.pin[0]).toBeLessThanOrEqual(w)
      expect(d.pin[1]).toBeGreaterThanOrEqual(0); expect(d.pin[1]).toBeLessThanOrEqual(h)
      expect(d.refs.length).toBeGreaterThan(0)
      for(const n of d.refs) expect(work.sources[n-1]?.url).toMatch(/^https:\/\//)
      const point = modernPoint(d,geometry)
      if(!d.target) expect(point).toBeNull()
      else expect(referenceProjection(work.id)(point!)!.every(Number.isFinite)).toBe(true)
    }
    const state = {...DEFAULT_STATE,mode:'worldview' as const,witness:work.id,modernView:true,figure:rome}
    expect(decodeState(encodeState(state))).toMatchObject({witness:work.id,modernView:true,figure:rome})
  })
  it('rejects invalid coordinates instead of silently shifting the observer',()=>{
    for(const pair of ['12,',',42','12,99','Infinity,0','181,45','13,4,0']) expect(parsePos(pair)).toBeNull()
  })
})

describe('Print access and the coastal fallback',()=>{
  it('distinguishes publication sites from national audiences and never turns a plate into surveyed geography',()=>{
    for (const [site,year,destination,id,older] of [[sites.lahaina,1840,'africa','lahaina-school:lahaina',undefined],[sites.istanbul,1804,'south-america','cedid-atlas:istanbul','hind-garbi'],
      [sites.guangzhou,1844,'europe','wei-maps:guangzhou','jesuit-maps']] as const) {
      const area = 'area-horizon-'+destination
      const scholar = at(site,year,'scholar')!.resolution.features.get(area)
      expect(knowledgeProfile(scholar)).toEqual({scope:'Awareness',support:'Possible'})
      expect(at(site,year,'commoner')?.resolution.features.has(area)).toBe(false)
      expect(at(site,year,'scholar')!.channels.map(c=>c.id)).toContain(id)
      expect(at(site,year-1,'scholar')!.channels.map(c=>c.id)).not.toContain(id)
      // A year earlier the publication shows nothing. Older books already did in Istanbul and Guangzhou, but not in Hawaiʻi.
      expect(at(site,year-1,'scholar')?.recorded.get(area)?.carrier.id).toBe(older)
      expect(at(site,year,'scholar','attested')?.resolution.features.has(area)).toBe(false)
    }
    expect(covered({lon:-157.85,lat:21.32},1840,'scholar')).toBe(0)
  })
  it.each([[28.98,41.01],[-74.01,40.71],[114.17,22.32],[-156.67,20.89]])('offers a local alternative for a coarse coastal miss at %d, %d',(lon,lat)=>{
    const point = {lon,lat}
    const result = figureAt(ctx,land,point,2000,'commoner','reconstruction','en')
    if (!result.observer) {
      expect(result.nearest!.km).toBeLessThanOrEqual(16)
      expect(locate(S,land,result.nearest!,2000).status).toBe('ok')
    }
    expect(point).toEqual({lon,lat})
  })
})
