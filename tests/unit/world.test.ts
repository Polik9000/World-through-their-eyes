import {describe,it,expect} from 'vitest'
import {geoArea} from 'd3-geo'
import {forProjection,detailCamera,overviewCamera,home,worldShapes} from '../../src/components/World'
import type {Loaded} from '../../src/lib/data'
describe('Equal Earth production renderer',()=>{
 it('normalizes spherical winding without modifying source geometry',()=>{
   const geometry:GeoJSON.Polygon={type:'Polygon',coordinates:[[[0,0],[10,0],[10,10],[0,10],[0,0]]]}
   const source=JSON.stringify(geometry)
   const result=forProjection(geometry)
   expect(geoArea(result)).toBeLessThan(2*Math.PI)
   expect(JSON.stringify(geometry)).toBe(source)
 })
 it('keeps projected geometry IDs and coverage variants distinct',()=>{
   const data={geometry:{type:'FeatureCollection',features:[{type:'Feature',id:'port',properties:{label:[10,20]},geometry:{type:'Point',coordinates:[10,20]}},{type:'Feature',id:'region~coastal',properties:{},geometry:{type:'Polygon',coordinates:[[[0,0],[10,0],[10,1],[0,1],[0,0]]]}}]}} as unknown as Loaded
   const shapes=worldShapes(data)
   expect([...shapes.keys()]).toEqual(['port','region~coastal'])
   expect(shapes.get('port')?.type).toBe('Point')
   expect(shapes.get('region~coastal')?.d.length).toBeGreaterThan(10)
 })
 it('camera conversion preserves a representative geographic center',()=>{
   const size={width:1100,height:535}
   const view={center:[35,17] as [number,number],zoom:3}
   const restored=detailCamera(overviewCamera(view,size),size)
   expect(restored.center[0]).toBeCloseTo(35,5);expect(restored.center[1]).toBeCloseTo(17,5);expect(restored.zoom).toBeCloseTo(3,4)
 })
 it('camera conversion stays finite near the date line and high latitudes',()=>{
   for(const center of [[179,78],[-179,-78]] as [number,number][]){
     const size={width:390,height:550},v={center,zoom:2}
     const c=overviewCamera(v,size),r=detailCamera(c,size)
     expect([c.x,c.y,c.k,...r.center,r.zoom].every(Number.isFinite)).toBe(true)
     expect(r.center[0]).toBeCloseTo(center[0],4)
   }
   expect(detailCamera(home,{width:0,height:0}).zoom).toBeGreaterThanOrEqual(.6)
 })
})
