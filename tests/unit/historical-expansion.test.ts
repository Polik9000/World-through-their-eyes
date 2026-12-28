import { describe, expect, it } from 'vitest'
// @ts-expect-error node types are not required by the app
import { readFileSync, readdirSync } from 'node:fs'
import { buildIndex } from '../../src/lib/resolve'
import { locate, type Land, type Settlement, type Pos } from '../../src/lib/settlement'
import { buildObserver, type Evidence } from '../../src/lib/local'
import { figureAt, type RoleId } from '../../src/lib/figure'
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

describe('Evidence available to the figure', () => {
  // Check real claim IDs including non-primary claims. A synthetic estimate for
  // the same feature is not evidence that this historical record was delivered.
  function visible(lon:number, lat:number, year:number, role:RoleId, mode:Evidence = 'reconstruction') {
    const result = figureAt(ctx, land, {lon,lat}, year, role, mode, 'en', null, false)
    expect(result.located.status).toBe('ok')
    return [...result.observer!.resolution.features.values()].flatMap(f => f.claims.map(v => v.claim.id))
  }
  it('keeps the Siraf crew reports local to the sampled trade context', () => {
    const crews = (year:number, role:RoleId, mode?:Evidence) =>
      visible(52.35,27.69,year,role,mode).filter(id => id.startsWith('siraf-crews-'))
    expect(crews(947,'merchant').sort()).toEqual([
      'siraf-crews-berberi-sea-947','siraf-crews-killah-947','siraf-crews-qanbalu-947','siraf-crews-siraf-port-947',
    ])
    expect(crews(947,'merchant','attested')).toEqual([])
    expect(crews(947,'commoner')).toEqual([])
    for (const year of [946,948]) expect(crews(year,'merchant')).toEqual([])
  })
  it('limits the English manorial sample to its place and observation window', () => {
    const id = 'medieval-peasants-britain-visited-1250'
    expect(visible(0.41,51.8,1361,'commoner')).toContain(id)
    expect(visible(0.41,51.8,1361,'commoner','attested')).not.toContain(id)
    for (const year of [1250,1360,1362]) expect(visible(0.41,51.8,year,'commoner')).not.toContain(id)
    expect(visible(2.35,48.86,1361,'commoner')).not.toContain(id)
  })
  it('keeps the maritime text separate from direct testimony and embassy travel', () => {
    const trade = (year:number, mode?:Evidence) =>
      visible(44.37,33.32,year,'merchant',mode).filter(id => /^abbasid-.+-851$/.test(id))
    expect(trade(851)).toHaveLength(7)
    expect(trade(851,'attested')).toEqual([])
    expect(trade(852)).toEqual([])
    expect(visible(44.37,33.32,922,'merchant').filter(id => /^abbasid-.+-92[12]$/.test(id))).toEqual([])
    expect(visible(2.35,48.86,1520,'merchant').filter(id => /^latin-europe-.+-1520$/.test(id))).toEqual([])
  })
})

describe('Research records', () => {
  it('reconciles the expansion batches with published records, including withdrawn claims', () => {
    const byId = new Map(atlas.claims.map(c=>[c.id,c]))
    const dir = 'data/verification/'
    const files: string[] = readdirSync(dir)
    // Earlier checks stay in the historical record. A subsequent correction may reopen a claim.
    const latest = new Map<string, { verification: unknown, fields: Record<string, unknown> }>()
    const expansionIds = new Set<string>()
    for (const f of files.filter(x => x >= '2026-12-21-' && x.endsWith('.json')).sort()) {
      const batch = read(dir + f)
      for (const [id, rec] of Object.entries(batch.claims) as [string, { verification: unknown, set?: Record<string,unknown> }][]) {
        if (f.startsWith('2026-12-21-') || f.startsWith('2026-12-23-')) {
          expect(expansionIds.has(id),id).toBe(false)
          expansionIds.add(id)
        }
        latest.set(id, { verification: rec.verification, fields: { ...latest.get(id)?.fields, ...rec.set } })
      }
      for (const id of Object.keys(batch.withdrawn ?? {})) expect(byId.has(id)).toBe(false)
    }
    expect(expansionIds.size).toBe(306)
    for (const [id, record] of latest) {
      const c = byId.get(id)!
      expect(c.verification,id).toEqual(record.verification)
      expect(c.verification.checkedBy).toBe('ai_assistant')
      expect(c.verification.url).toMatch(/^https?:\/\//)
      expect(c.verification.uncertainty?.length).toBeGreaterThan(0)
      for (const [key, value] of Object.entries(record.fields)) {
        expect(c[key as keyof typeof c], id + '.' + key).toEqual(value)
      }
    }
  })
  it('separates the later witness from a lost work and places city reports at points', () => {
    const claim = (id: string) => atlas.claims.find(c => c.id === id)!
    expect(claim('greek-palibothra-reliable--300')).toMatchObject({
      retrospective: true, firstDocumentedYear: -300, evidenceYear: -10,
    })
    for (const [id,featureId] of [['greek-libya-visited--440','kyrene'], ['rome-black-sea-steppe-reliable-20','olbia-pontica']]) {
      expect(claim(id)).toMatchObject({ featureId, coverage: 'point' })
      expect(atlas.features.find(f => f.id === featureId)?.geometry).toMatchObject({ type: 'inline', geojson: { type: 'Point' } })
    }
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
