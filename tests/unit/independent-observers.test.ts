import { describe, expect, it } from 'vitest'
import { answer, atlas, ctx, geometry, land, PLACES, S } from '../fixtures/atlas-world'
import { copyViewer, editViewer, swapViewers, viewer, type Side } from '../../src/lib/comparison'
import { resolveViewer } from '../../src/lib/resolveViewer'
import { openView } from '../../src/lib/preferences'
import { encodeState, type AppState } from '../../src/lib/urlstate'
import { cultureStrip, isLand, locate } from '../../src/lib/settlement'
import { comparisonView } from '../../src/components/CompareControls'

const data = { atlas, geometry, land, settlement: S, borders: geometry }
const open = (hash: string) => comparisonView(openView(hash, id => ctx.index.perspectives.has(id)), data, true)
const resolve = (s: AppState, side: Side) => resolveViewer(viewer(s,side), data, ctx.index, 'en', {}, false)
const pair = open('#m=compare&p=rome&y=1834&fg=100.5,13.75&rl=official&b=han-china&fgb=100.5,13.75&kdb=1&rlb=official')

describe('independent viewers', () => {
  it('distinguishes a dated site from another point in the same year, on either side', () => {
    const s = editViewer(pair,'A',{ figure:{lon:98.99,lat:18.8}, diffusion:true })
    expect(resolve(s,'A').obs?.positionBased).toBe(true)
    expect(answer(resolve(s,'A').obs,'mid-atlantic')).toBe('no')
    expect(answer(resolve(s,'B').obs,'mid-atlantic')).toBe('hypothetical memory')
    expect(resolve(swapViewers(s),'A').res).toEqual(resolve(s,'B').res)
    expect(swapViewers(swapViewers(s))).toEqual(s)
  })
  it('distinguishes roles, access, evidence and diffusion at identical coordinates', () => {
    expect(answer(resolve(pair,'A').obs,'mid-atlantic')).toBe('no')
    expect(answer(resolve(pair,'B').obs,'mid-atlantic')).toBe('hypothetical memory')
    for (const change of [{ role:'commoner' }, { access:'restricted' }, { evidence:'attested' }, { diffusion:false }] as const) {
      const s = editViewer(pair,'B',change)
      expect(answer(resolve(s,'B').obs,'mid-atlantic')).toBe('no')
      expect(viewer(s,'A')).toEqual(viewer(pair,'A'))
    }
  })
  it('follows changes of settlement and drops an invalid choice without moving the observer', () => {
    const a = editViewer(pair,'A',{ year:1500, figure:PLACES.Tenochtitlan })
    const both = copyViewer(a,'A')
    const b = editViewer({ ...both,linkDates:false },'B',{ year:1530,figureLock:resolve(a,'A').obs!.id })
    expect(resolve(b,'A').persp?.name).toMatch(/Mexica/)
    expect(resolve(b,'B').persp?.name).toMatch(/Nahua/)
    expect(resolve(b,'B').lock).toBeNull()
    expect(resolve(b,'B').obs?.pos).toEqual(PLACES.Tenochtitlan)
  })
  it('copies once, links selected controls in both directions and restores exact independent defaults', () => {
    const a = editViewer(pair,'B',{ role:'merchant', access:'connected', figure:{lon:52.340023476,lat:27.670004} },['figure','role'])
    expect(viewer(a,'A').role).toBe('merchant')
    const b = editViewer(a,'A',{ role:'scholar',diffusion:true,evidence:'attested' })
    expect(viewer(b,'B')).toMatchObject({ role:'scholar',access:'connected',evidence:'reconstruction' })
    const s = editViewer({ ...b,linkDates:false },'B',{ year:947,diffusion:false,figureLock:'local:siraf' })
    expect(open(encodeState(s))).toEqual(s)
    expect(viewer(copyViewer(s,'B'),'A')).toEqual(viewer(s,'B'))
    expect(encodeState({ ...s,mode:'known' })).not.toMatch(/fgb=|kdb=|sync=/)
  })
  it('preserves regional links and switches to site evidence only on placement', () => {
    const s = open('#m=compare&p=rome&y=1494&b=local:taino&fg=-72.2,19.65&rl=merchant')
    expect(viewer(s,'B')).toMatchObject({ figure:null, role:'merchant' })
    expect(resolve(s,'B').obs?.positionBased).toBe(false)
    expect(resolve(s,'B').res.features.has('area-iberia')).toBe(false)
    const b = editViewer(s,'B',{figure:s.figure})
    expect(resolve(b,'B').res.features.has('area-iberia')).toBe(true)
    expect(resolve(b,'B').res).toEqual(resolve(b,'A').res)
    expect(resolve(swapViewers(s),'A').obs?.positionBased).toBe(false)
  })
  it('rejects invalid secondary fields and preserves two sources without figures', () => {
    const s = open('#m=compare&p=rome&b=han-china&y=100&fgb=181,5&rlb=<x>&fgpb=x&kdb=on&sync=baz')
    expect(s.links).toEqual([])
    expect(viewer(s,'B')).toMatchObject({ figure:null, figureLock:null, role:'commoner', diffusion:false })
    expect(resolve(s,'A').res.perspectiveId).toBe('rome')
    expect(resolve(s,'B').res.perspectiveId).toBe('han-china')
  })
})

describe('coast and chronology', () => {
  it.each([[126.66,37.48,1882],[52.34,27.67,947],[12.32,45.44,1492],[-9.14,38.72,1500],
    [28.98,41.01,1000],[119.57,23.57,1650],[127.4,.68,1500],[31.9,46.7,-400]])(
    'keeps the original coastal point %f %f in %i', (lon,lat,year) => {
      const figure = {lon,lat}
      expect(isLand(land,figure)).toBe(true)
      const b = resolve(editViewer(pair,'B',{figure,year}),'B')
      expect(b.obs?.pos).toEqual(figure)
      expect(b.result?.nearest).toBeUndefined()
      if (year === 1882) expect(answer(b.obs,'mid-atlantic')).toBe('no')
    })
  it.each([[126.58,37.47],[52.33,27.64],[119.3,23.57],[0,0],[180,-17],[-180,-17]])(
    'never substitutes a regional or documented perspective at sea %f %f', (lon,lat) => {
      const s = editViewer(pair,'B',{figure:{lon,lat}})
      expect(resolve(s,'B').result?.located.status).toBe('ocean')
      expect(resolve(s,'B').res.features.size).toBe(0)
      expect(viewer(s,'B').figure).toEqual({lon,lat})
    })
  it('separates land without model coverage from water and enforces settlement dates', () => {
    expect(locate(S,land,{lon:4.48,lat:51.92},1882).status).toBe('no_model')
    const s = open('#m=compare&y=999&yb=1000&lk=0&fg=-155.5,19.6&fgb=-155.5,19.6')
    expect(resolve(s,'A').result?.located.status).toBe('uninhabited')
    expect(resolve(s,'B').obs?.positionBased).toBe(true)
  })
  it('uses the same land and timeline at both spellings of the dateline', () => {
    const a = {lon:180,lat:67}, b = {lon:-180,lat:67}
    expect(isLand(land,a)).toBe(true)
    expect(cultureStrip(S,land,a)).toEqual(cultureStrip(S,land,b))
    const s = open('#m=compare&y=1800&fg=180,67&fgb=-180,67')
    expect(resolve(s,'A').res).toEqual(resolve(s,'B').res)
  })
})

it('drops mismatched source locks on entry, retaining legitimate choices for each side', () => {
  const s = open('#m=compare&p=greek&y=100&fg=12.5,41.9&fgp=rome&b=rome&fgb=112.45,34.62&fgpb=greek')
  expect(encodeState(s)).not.toMatch(/fgpb?=/)
  expect(resolve(s,'A').obs?.positionBased).toBe(true)
  expect(resolve(s,'B').obs?.positionBased).toBe(true)
  const b = editViewer(s,'B',{figureLock:resolve(s,'B').obs!.id})
  expect(resolve(open(encodeState(b)),'B').lock).toBe(viewer(b,'B').figureLock)
})

it('offers a bounded move at Byblos and leaves the original point in the link', () => {
  const s = open('#m=compare&y=-400&fgb=35.646125,34.119249')
  const b = resolve(s,'B')
  expect(b.result?.located.status).toBe('ocean')
  expect(b.result?.nearest?.km).toBe(1)
  expect(viewer(open(encodeState(s)),'B').figure).toEqual({lon:35.646125,lat:34.119249})
})
