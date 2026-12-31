import { expect, it } from 'vitest'
import { continentInk, inkRGB, localInk, maskLevel, washAreas } from '../../src/lib/atlasWash'
import { atlasInk, simpleAtlas, styleResolution } from '../../src/lib/styles'
import { catalogOf } from '../../src/lib/coverage'
import { ctx, land } from '../fixtures/atlas-world'
import { figureAt } from '../../src/lib/figure'
import type { FeatureStyle } from '../../src/lib/palette'

it('merges positive polygons only, in maximum-strength order without modifying the hit layer', () => {
  const full: FeatureStyle = { base:'area', color: atlasInk.light, line:'transparent', opacity:localInk, tone:'weak', pattern:'', dashed:false }
  const styles = new Map<string,FeatureStyle>([
    ['local',full], ['point',full], ['line',full], ['coast~coastal',full],
    ['missing',{...full, unresolved:true}], ['legend',{...full,tone:'outline'}],
    ['pro',{...full,tone:undefined}], ['broad',{...full,opacity:continentInk,tone:'broad'}],
    ['memory',{...full,opacity:.2}], ['absent',full],
  ])
  const type = (id: string) => id==='point'?'Point':id==='line'?'LineString':id==='absent'?undefined:id==='local'?'MultiPolygon':'Polygon'
  const original = [...styles.keys()]
  const sorted = washAreas(styles,type)
  expect(sorted.map(([id])=>id)).toEqual(['memory','broad','local','coast~coastal'])
  expect(sorted.map(([,s])=>maskLevel(s.opacity))).toEqual([106,133,255,255])
  expect([...styles.keys()]).toEqual(original)
  expect(inkRGB(atlasInk.light)).toEqual([0,114,103])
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
      expect(plain.get(id)).toMatchObject({base:id,color:atlasInk[theme],opacity:localInk})
      expect(pro.get(id)?.dashed).toBe(true)
    }
    expect(plain.get('area-horizon-south-america')?.opacity).toBeLessThan(localInk)
  }
})
