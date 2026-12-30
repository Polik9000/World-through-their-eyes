import { describe, expect, it } from 'vitest'
// @ts-expect-error Node types are not required by the app
import { readFileSync } from 'node:fs'
import { witnesses } from '../../data/worldviews'
import { recommendWorldview, relationEntries } from '../../src/lib/worldviewContext'
import { figureAt } from '../../src/lib/figure'
import { buildIndex } from '../../src/lib/resolve'
import type { AccessScenario, Evidence } from '../../src/lib/local'
import { locate, type Settlement } from '../../src/lib/settlement'

const settlement: Settlement = JSON.parse(readFileSync('public/data/settlement.json','utf8'))
const land = JSON.parse(readFileSync('public/data/land.json','utf8'))

describe('Ebon Atoll', () => {
  it('resolves the settlement and the lagoon without absorbing nearby open water', () => {
    const at = (lon: number, lat: number, year = 1958) => locate(settlement, land, {lon, lat}, year)
    expect(at(168.72, 4.63).status).toBe('ok')
    expect(at(168.698, 4.581).status).toBe('ok')
    expect(at(168.72, 4.63, -500)).toMatchObject({status:'uninhabited', settledFrom:-50})
    expect(at(168.72, 4.63, 500).status).toBe('ok')
    expect(at(168.82, 4.63).status).toBe('ocean')
  })
})

const geometry = JSON.parse(readFileSync('public/data/geometry.json','utf8'))
const index = buildIndex(JSON.parse(readFileSync('public/data/atlas.json','utf8')))
function visit(lon:number,lat:number,year:number,evidence:Evidence='reconstruction',access:AccessScenario='baseline') {
  const figure={lon,lat}
  const o=figureAt({index,S:settlement,geometry,access,classic:true},land,figure,year,'scholar',evidence,'en',null,false).observer
  return {o, suggestion:recommendWorldview(witnesses,{author:null,year,figure,role:'scholar',access,evidence},o)}
}

describe('Observer and evidence guide the initial view',()=>{
  it('resolves every catalogue visit to an actual observer and back',()=>{
    for(const w of witnesses) if(w.contextKey) {
      const {o,suggestion}=visit(...w.contextKey.site,w.orderYear)
      expect(o,w.id).toBeTruthy()
      expect(suggestion?.kind).toBe('work')
      expect(suggestion?.work).toBe(w)
    }
  })
  it('keeps analogy separate from a dated match, and respects access and strict evidence',()=>{
    expect(visit(12.5,41.9,100).suggestion?.work.id).toBe('strabo')
    expect(visit(14.42,50.08,1400).suggestion?.kind).toBe('tradition')
    expect(visit(108.94,34.26,1136).suggestion?.work.id).toBe('yuji')
    expect(visit(126.98,37.57,1412).suggestion?.work.id).toBe('kangnido')
    expect(visit(-99.13,19.43,1492).suggestion?.kind).toBe('analogy')
    expect(visit(-99.13,19.43,1541).suggestion?.kind).toBe('work')
    expect(visit(-99.13,19.43,1492,'attested').suggestion).toBeUndefined()
    expect(visit(12.5,41.9,100,'reconstruction','restricted').suggestion).toBeUndefined()
    expect(visit(12.5,41.9,2026).suggestion).toBeUndefined()
    expect(visit(168.88,4.63,1958).suggestion).toBeUndefined()
  })
  it('does not cross between unrelated cultural settings or a manual perspective',()=>{
    expect(visit(108.94,34.26,100).suggestion).toBeUndefined()
    const {o}=visit(12.5,41.9,100)
    expect(recommendWorldview(witnesses,{author:'han-china',year:100,role:'scholar',figure:{lon:12.5,lat:41.9},
      evidence:'reconstruction',access:'baseline'},o)).toBeUndefined()
  })
  it('renders only the chosen observer’s own resolved features and never adds new links',()=>{
    for (const evidence of ['attested','reconstruction'] as const) {
      const {o}=visit(108.94,34.26,100,evidence)
      const entries=relationEntries(o)
      expect(entries.length).toBeGreaterThan(1)
      expect(new Set(entries.map(f=>f.featureId)).size).toBe(entries.length)
      for (const f of entries) {
        expect(o!.resolution.features.get(f.featureId)).toBe(f)
        expect(f.conflict).toBe(false)
        expect(f.cls).not.toMatch(/no_evidence|documented_unknown/)
        if (evidence==='attested') expect(f.status).toBe('documented')
      }
    }
    expect(relationEntries(visit(0,0,100).o)).toEqual([])
  })
})
