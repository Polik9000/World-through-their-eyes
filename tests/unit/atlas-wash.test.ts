import { expect, it } from 'vitest'
import { atlasOpacity, inkRGB, maskLevel, washAreas } from '../../src/lib/atlasWash'
import { atlasInk, simpleAtlas, styleResolution } from '../../src/lib/styles'
import { catalogOf } from '../../src/lib/coverage'
import { ctx, land } from '../fixtures/atlas-world'
import { isLand } from '../../src/lib/settlement'
import { figureAt } from '../../src/lib/figure'
import type { FeatureStyle } from '../../src/lib/palette'

it('merges positive polygons only, in maximum-strength order without modifying the hit layer', () => {
  const full: FeatureStyle = { base:'area', color: atlasInk.light, line:'transparent', opacity:atlasOpacity, tone:'weak', pattern:'', dashed:false }
  const styles = new Map<string,FeatureStyle>([
    ['local',full], ['point',full], ['line',full], ['coast~coastal',full],
    ['missing',{...full, unresolved:true}], ['legend',{...full,tone:'outline'}],
    ['pro',{...full,tone:undefined}], ['broad',{...full,tone:'broad'}],
    ['memory',{...full,opacity:.2}], ['absent',full],
  ])
  const type = (id: string) => id==='point'?'Point':id==='line'?'LineString':id==='absent'?undefined:id==='local'?'MultiPolygon':'Polygon'
  const original = [...styles.keys()]
  const sorted = washAreas(styles,type)
  expect(sorted.map(([id])=>id)).toEqual(['memory','local','coast~coastal','broad'])
  expect(sorted.map(([,s])=>maskLevel(s.opacity))).toEqual([69,255,255,255])
  expect([...styles.keys()]).toEqual(original)
  expect(inkRGB(atlasInk.light)).toEqual([0,102,95])
})

it('preserves the separate South American targets under one ink in both themes', () => {
  const res = figureAt({...ctx,classic:true},land,{lon:-65,lat:-10},1950,'commoner','reconstruction','cs').observer!.resolution
  const types = new Map(ctx.geometry.features.map(f=>[String(f.id),f.geometry.type]))
  for(const theme of ['light','dark'] as const) {
    const pro = styleResolution(res,theme,undefined,catalogOf(ctx.geometry))
    const plain = simpleAtlas(pro,res,theme)
    expect([...plain.keys()]).toEqual([...pro.keys()])
    expect(washAreas(pro,id=>types.get(id))).toEqual([])
    for(const id of ['area-amazon','area-central-andes','area-brazilian-interior']){
      expect(plain.get(id)).toMatchObject({base:id,color:atlasInk[theme],opacity:atlasOpacity})
      expect(pro.get(id)?.dashed).toBe(true)
    }
    expect(plain.get('area-horizon-south-america')?.opacity).toBe(atlasOpacity)
  }
})

it('keeps awareness and regional hypotheses separate but equally dark for a merchant in Italy in 2026', () => {
  const res = figureAt({...ctx,classic:true},land,{lon:9.7,lat:45.4},2026,'merchant','reconstruction','cs').observer!.resolution
  const africa = 'area-horizon-africa', maghreb = 'area-maghreb-libya'
  expect(res.features.get(africa)?.tier).toBe('probable')
  expect(res.features.get(maghreb)?.tier).toBe('hypothetical')
  for (const theme of ['light','dark'] as const) {
    const pro = styleResolution(res,theme,undefined,catalogOf(ctx.geometry))
    const plain = simpleAtlas(pro,res,theme)
    expect(plain.get(africa)).toMatchObject({tone:'broad',color:atlasInk[theme],opacity:atlasOpacity})
    expect(plain.get(maghreb)).toMatchObject({tone:'weak',color:atlasInk[theme],opacity:atlasOpacity})
    expect(pro.get(maghreb)?.color).not.toBe(pro.get(africa)?.color)
  }
})

it('keeps the Gulf shores separate for the steppe merchant in 660', () => {
  const res = figureAt({...ctx,classic:true},land,{lon:36.9,lat:49.2},660,'merchant','reconstruction','cs').observer!.resolution
  expect(res.features.get('area-iran-plateau')?.tier).toBe('hypothetical')
  expect(res.features.has('area-arabia')).toBe(false)
  const region = (id: string) => ctx.geometry.features.find(f=>f.id==='area-'+id)!
  const iran = region('iran-plateau'), arabia = region('arabia')
  const drawn = washAreas(simpleAtlas(styleResolution(res,'light',undefined,catalogOf(ctx.geometry)),res,'light'),
    id=>ctx.geometry.features.find(f=>f.id===id)?.geometry.type)
  for(const p of [{lon:56.2,lat:25.85},{lon:55.5,lat:25},{lon:51.2,lat:25.4}]) {
    expect(isLand(land,p)).toBe(true)
    expect(isLand(arabia,p)).toBe(true)
    expect(isLand(iran,p)).toBe(false)
    expect(drawn.filter(([id])=>isLand(ctx.geometry.features.find(f=>f.id===id)!,p))).toEqual([])
  }
  for(const p of [{lon:56.3,lat:27.5},{lon:55.8,lat:26.8},{lon:58.3,lat:26}]) {
    expect(isLand(iran,p),JSON.stringify(p)).toBe(true)
    expect(isLand(arabia,p)).toBe(false)
  }
})
