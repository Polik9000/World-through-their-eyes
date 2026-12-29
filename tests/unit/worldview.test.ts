import { describe, expect, it } from 'vitest'
import { geoArea, geoContains, geoPath } from 'd3-geo'
// @ts-expect-error node types are not required by the app
import { readFileSync } from 'node:fs'
import { forProjection } from '../../src/components/World'
import { witnesses } from '../../data/worldviews'
import { erdapfel, historicalPins, initialMeridian } from '../../data/behaim'
import { pickWitness, relatedWork } from '../../src/lib/worldview'
import { camera, distances, eastOfCalpe, focusPin, globePins, lands, medProjection, medX, overview,
  rings, rotatingPreview, sampleGlobes, screenPoint, seas, sphere, spherePoint, stations } from '../../src/lib/worldviewGeometry'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'

describe('The work is a separate source, never a set of observer claims', () => {
  it('orders sixteen works and traditions covering forty-eight bilingual questions', () => {
    expect(new Set(witnesses.map(w => w.id)).size).toBe(16)
    expect(witnesses.map(w => w.orderYear)).toEqual([-550,20,150,400,900,1136,1154,1402,1482,1492,1541,1721,1769,1874,1916,1958])
    for (const w of witnesses) {
      expect(w.details).toHaveLength(3)
      expect(w.sources.every(s => s.title && s.locator && s.url.startsWith('https://'))).toBe(true)
      for (const lang of ['en','cs'] as const) {
        expect([w.date,w.name,w.title,w.orientation,w.description,w.context].every(t => t[lang])).toBe(true)
        for (const d of w.details) expect(d.label[lang] && d.reading[lang] && d.comparison[lang]).toBeTruthy()
      }
    }
  })
  it('does not silently invent real locations for rings, seas, a legendary island or a calendar', () => {
    for (const id of ['purana', 'babylon', 'behaim', 'mendoza', 'cheonhado']) {
      const w = pickWitness(witnesses, id)
      expect(w.details[2].target).toBeNull()
    }
    expect(pickWitness(witnesses, 'tupaia').details[2].target?.disputed).toBe(true)
    expect(pickWitness(witnesses, 'babylon').details[2].drawing).toBe('speculation')
    expect(pickWitness(witnesses, 'purana').details.every(d => d.target == null)).toBe(true)
  })
  it('does not substitute the nearest work across centuries or privilege author over date', () => {
    const near = { figure:{lon:11.08,lat:49.45}, author:null, year:1492 }
    expect(relatedWork(witnesses,near)?.id).toBe('behaim')
    expect(relatedWork(witnesses,{...near,year:1494})?.id).toBe('behaim')
    for (const year of [1491,1495,2026,-1]) expect(relatedWork(witnesses,{...near,year})).toBeUndefined()
    expect(relatedWork(witnesses,{...near,author:'rome'})).toBeUndefined()
    expect(relatedWork(witnesses,{...near,figure:{lon:0,lat:0}})).toBeUndefined()
    expect(relatedWork(witnesses,{figure:null,year:150,author:'ptolemy'})?.id).toBe('med')
    expect(relatedWork(witnesses,{figure:null,year:1482,author:'ptolemy'})).toBeUndefined()
    expect(relatedWork(witnesses,{figure:{lon:-99.13,lat:19.43},year:1325,author:null})).toBeUndefined()
    expect(relatedWork(witnesses,{figure:{lon:-99.13,lat:19.43},year:1542,author:null})?.id).toBe('mendoza')
  })
  it('matches only nine local keys and three dated author perspectives in the atlas', () => {
    const catalogue = JSON.parse(readFileSync('public/data/atlas.json', 'utf8'))
    const sites = witnesses.filter(w=>w.contextKey)
    expect(sites).toHaveLength(9)
    expect(sites.filter(w=>w.contextKey?.author)).toHaveLength(3)
    for (const w of sites) {
      const {years:[from,to], site:[lon,lat], author} = w.contextKey!
      expect(w.orderYear).toBe(from)
      for (const year of [from,to]) {
        expect(relatedWork(witnesses, {figure:{lon,lat}, author:null, year})).toBe(w)
        if (!author) continue
        expect(relatedWork(witnesses, {figure:null, author, year})).toBe(w)
        const person = catalogue.perspectives.find((p: {id:string}) => p.id === author)
        expect(person.existsFrom).toBeLessThanOrEqual(year)
        expect(person.existsTo).toBeGreaterThanOrEqual(year)
      }
    }
  })
  it('keeps existing links and isolates the comparison from atlas and evidence settings', () => {
    const s = { ...DEFAULT_STATE, mode:'worldview' as const, year:-300, witness:'med', pairedView:true, detailIndex:2, plateStep:5,
      figure:{lon:11.08,lat:49.45}, role:'merchant' as const, evidence:'attested' as const, diffusion:true }
    expect({ ...DEFAULT_STATE, ...decodeState(encodeState(s)) }).toMatchObject(s)
    expect(decodeState('m=worldview&wv=ptolemy&wvm=1')).toMatchObject({modernView:true,witness:'ptolemy'})
    expect(decodeState('m=worldview&wv=idrisi&wvx=1').alternatePlate).toBe(true)
    expect(decodeState('m=worldview&wv=../../&wvd=4&wvs=9&wvm=4')).toEqual({mode:'worldview', modernView:false})
    expect(encodeState({...s,mode:'known'})).not.toContain('wv')
  })
})

describe('Drawing domains', () => {
  it('uses the six printed intervals, without a date or smoothing parameter', () => {
    expect(distances).toEqual([0,25,29.5,32.5,42.5,50.75,62])
    expect(eastOfCalpe(36.15,true)).toBeCloseTo(41.5)
    expect(eastOfCalpe(-5.35)).toBe(eastOfCalpe(-5.35,true))
    const old = medProjection(false), now = medProjection(true)
    stations.forEach(({lon,lat},i) => {
      expect(eastOfCalpe(lon)).toBeCloseTo(distances[i])
      expect(old([lon,lat])![0]).toBeCloseTo(medX(lon))
      expect(now([lon,lat])![0]).toBeCloseTo(medX(lon,true))
      expect(old([lon,lat])![1]).toBeCloseTo(now([lon,lat])![1])
      if (i) expect(eastOfCalpe((stations[i-1].lon+lon)/2)).toBeCloseTo((distances[i-1]+distances[i])/2)
    })
    for(let i=-100; i<411; i++) expect(eastOfCalpe((i+1)/10)).toBeGreaterThan(eastOfCalpe(i/10))
  })
  it('draws an independent sea where modern mainland would be, including across the seam', () => {
    for (const coordinates of erdapfel.coordinates) {
      const ring = coordinates[0]
      expect(ring[0]).toEqual(ring.at(-1))
      expect(geoArea({type:'Polygon',coordinates})).toBeLessThan(2*Math.PI)
    }
    expect(geoContains(erdapfel, [-75,39])).toBe(false)
    expect(geoContains(erdapfel, [-52,-12])).toBe(false)
    expect(geoContains(erdapfel, historicalPins[1])).toBe(true)
    expect(geoContains(erdapfel, historicalPins[2])).toBe(true)
    expect(geoContains(erdapfel, [179,50])).toBe(true)
    expect(geoContains(erdapfel, [-179,50])).toBe(true)
    expect(geoContains(erdapfel, [15,10])).toBe(true)
    for (let turn=-180;turn<180;turn+=15) {
      const path=geoPath(sphere(turn))(erdapfel)
      expect(path).toBeTruthy()
      expect(path).not.toMatch(/NaN|Infinity/)
    }
  })
  it('samples the two coasts independently and never mutates the land mask during rotation', () => {
    const land = JSON.parse(readFileSync('public/data/land.json', 'utf8'))
    const before = JSON.stringify(land)
    const preview = rotatingPreview(forProjection(land.geometry)) as GeoJSON.MultiPolygon
    expect(JSON.stringify(preview).length).toBeLessThan(before.length / 3)
    // An inverted tiny island can flood the whole orthographic disc.
    expect(preview.coordinates.every(coordinates => geoArea({type:'Polygon',coordinates}) < 2*Math.PI)).toBe(true)
    expect(JSON.stringify(land)).toBe(before)
    expect(sampleGlobes(land,-104)).toEqual({sketch:false,today:true})
    expect(sampleGlobes(land,-95)).toEqual({sketch:true,today:false})
    expect(sampleGlobes(land,-55)).toEqual({sketch:false,today:false})
    expect(sampleGlobes(land,10)).toEqual({sketch:true,today:true})
  })
  it('culls hidden pins instead of drawing them through the globe', () => {
    expect(globePins(initialMeridian).every(Boolean)).toBe(true)
    expect(spherePoint(initialMeridian,[138,36])).toBeNull()
    expect(spherePoint(138,[138,36])).not.toBeNull()
    expect(globePins(138)[1]).toBeNull()
  })
  it('draws seven pairs with distinct normalised and conjectural widths', () => {
    expect([lands.length,seas.cs.length,seas.en.length]).toEqual([7,7,7])
    for (const doubling of [false,true]) {
      const r=rings(doubling)
      expect(r.at(-1)!.sea).toBeCloseTo(284)
      r.forEach(({land,inner,sea},i) => {
        expect(land-inner).toBeCloseTo(sea-land)
        expect((land-inner)/r[0].land).toBeCloseTo(doubling ? 2**i : 1)
      })
    }
  })
  it('bounds viewport translations and keeps focused details visible', () => {
    expect(camera(.1,10,10)).toEqual(overview)
    expect(camera(10,-10,-10).k).toBe(6)
    for(const w of witnesses) for(const {pin} of w.details) {
      const c=focusPin(4,pin,w.size)
      expect(screenPoint(pin,w.size,c).every(n=>n>=0 && n<=100)).toBe(true)
    }
  })
})
