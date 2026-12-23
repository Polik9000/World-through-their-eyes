import { describe, expect, it } from 'vitest'
// @ts-expect-error node types are not required by the app
import { readFileSync, readdirSync } from 'node:fs'
import { buildIndex } from '../../src/lib/resolve'
import { locate, type Land, type Settlement, type Pos } from '../../src/lib/settlement'
import { buildObserver, type Evidence } from '../../src/lib/local'
import type { RoleId } from '../../src/lib/figure'
import type { Atlas } from '../../src/lib/types'

const read = (file:string) => JSON.parse(readFileSync(file, 'utf8'))
const atlas: Atlas = read('public/data/atlas.json')
const S: Settlement = read('public/data/settlement.json')
const land: Land = read('public/data/land.json')
const ctx = { index:buildIndex(atlas), S, geometry:read('public/data/geometry.json') }
function at(pos:Pos, y:number, role:RoleId, evidence:Evidence='reconstruction') {
  const loc = locate(S,land,pos,y)
  if (loc.status !== 'ok') throw Error(JSON.stringify({pos, y, status:loc.status}))
  return buildObserver(ctx,loc.primary,y,role,evidence,'en',pos)
}

describe('Local historical evidence', () => {
  const samples: [string,number,number,number,RoleId,string][] = [
    ['bharuch-pilots',73.03,21.7,60,'commoner','barygaza'],
    ['copan-plaza',-89.14,14.84,731,'official','tikal'],
    ['prague-market-place',14.42,50.08,965,'merchant','krakow'],
    ['walata-caravan',-7.03,17.3,1352,'merchant','sigilmasa'],
    ['upper-xingu',-53.1,-12.5,1400,'commoner','ipatse'],
    ['gambia-boats',-16.54,13.26,1455,'traveller','senegal-river-mouth'],
    ['diu-port',71,20.78,1516,'merchant','aden'],
    ['mombasa-port',39.65,-4.05,1516,'merchant','zanzibar'],
    ['aden-quay',45,12.85,1516,'merchant','jeddah'],
    ['pegu-river',96.48,17.33,1516,'merchant','melaka'],
    ['melaka-port',102.26,2.24,1516,'merchant','timor-island'],
    ['yakutsk-landing',129.72,62.03,1772,'traveller','yakutsk']
  ]
  it.each(samples)('%s supplies evidence at a usable land position', (zone,lon,lat,y,role,id) => {
    const o = at({lon,lat},y,role)
    expect(o.zone.id).toBe(zone)
    expect(o.resolution.features.has(id)).toBe(true)
  })
  it('limits court titles to the office and the attestation year', () => {
    const p = {lon:-89.14,lat:14.84}
    const title = (y:number,r:RoleId) => at(p,y,r,'attested').resolution.features.get('tikal')
    expect(title(730,'official')).toBeUndefined()
    expect(title(731,'official')?.cls).toBe('mentioned')
    expect(title(731,'commoner')).toBeUndefined()
  })
  it('keeps an excavated route and an account of pilots out of direct testimony', () => {
    const p = {lon:-53.1,lat:-12.5}
    const road = at(p,1400,'commoner').resolution.features.get('ipatse')
    expect(road?.tier).toBe('hypothetical')
    expect(road?.primary.claim.recon?.contextClaim).toBe('xingu-road-users-ipatse-1400')
    expect(at(p,1400,'commoner','attested').resolution.features.has('ipatse')).toBe(false)
    expect(at({lon:73.03,lat:21.7},60,'commoner','attested').resolution.features.has('barygaza')).toBe(false)
  })
  it('distinguishes publication from audience near the atlas publisher', () => {
    const id = 'kozenn-school:olomouc'
    const site = S.channels.find(c=>c.id === id)!.site!
    const has = (y:number,r:RoleId) => at(site,y,r).horizon?.areas.some(a=>a.refs.includes('contact-kozenn')) ?? false
    expect(has(1860,'official')).toBe(false)
    expect(has(1861,'official')).toBe(true)
    expect(has(1861,'commoner')).toBe(false)
    // A scholar in Olomouc was within reach of the atlas too, but older printed atlases already say more about the same continents.
    const scholar = at(site,1861,'scholar')
    expect(scholar.channels.some(c=>c.id === id)).toBe(true)
    expect(scholar.recorded.get('area-horizon-africa')?.carrier.id).toBe('printed-atlases')
  })
})

describe('Research records', () => {
  it('reconciles the expansion batches with published records, including withdrawn claims', () => {
    const byId = new Map(atlas.claims.map(c=>[c.id,c]))
    const dir = 'data/verification/'
    const files: string[] = readdirSync(dir)
    const seen = new Set<string>()
    for (const f of files.filter(x=>x.startsWith('2026-12-21-') && x.endsWith('.json'))) {
      const batch = read(dir+f)
      for (const id of Object.keys(batch.claims)) {
        const c = byId.get(id)!
        expect(seen.has(id),id).toBe(false)
        seen.add(id)
        expect(c.verification,id).toEqual(batch.claims[id].verification)
        expect(c.verification.checkedBy).toBe('ai_assistant')
        expect(c.verification.level).toBe('passage_supports')
        expect(c.verification.url).toMatch(/^https?:\/\//)
        for (const k of ['locator','passageSupportsClaim','perspective','date','place','classification'] as const) {
          expect(['partial','confirmed'],id).toContain(c.verification.checks?.[k])
        }
        expect(c.verification.uncertainty?.length).toBeGreaterThan(0)
        expect(c.citations).toEqual(batch.claims[id].set.citations)
      }
      for (const id of Object.keys(batch.withdrawn ?? {})) expect(byId.has(id)).toBe(false)
    }
    expect(seen.has('copan-court-tikal-731')).toBe(true)
  })
  it('keeps blank cells separate from zero and preserves the chart group ordering', () => {
    const csv:string = readFileSync('data/research/modern-indicators.csv','utf8')
    const rows = csv.trimEnd().split('\n').slice(1)
    expect(new Set(rows.map(r=>r.slice(0,r.lastIndexOf(',')))).size).toBe(rows.length)
    expect(rows.filter(r=>r.endsWith(','))).toHaveLength(23)
    expect(rows).toContain('OECD-IISH-2014,table 5.3,1950,SSA,basic_attainment,percent,13.4')
    expect(rows).toContain('ITU-2026,p. 7,2026,Africa,internet_use_urban,percent,52')
    expect(rows).toContain('ITU-2026,p. 7,2026,Africa,internet_use_rural,percent,23')
  })
})
