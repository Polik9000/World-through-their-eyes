import { roadFeatures, type Network } from '../lib/roads'
import { useEffect,useId,useMemo,useRef,useState } from 'react'
import { geoArea,geoCircle,geoEqualEarth,geoGraticule10,geoPath } from 'd3-geo'
import { edgeFloor, feather, inkRGB, atlasOpacity, maskColor, maskLevel, washAreas } from '../lib/atlasWash'
import { isHorizon } from '../lib/modern'
import { makeT,type Lang } from '../i18n'
import type { Loaded } from '../lib/data'
import type { FeatureStyle } from '../lib/palette'
import type { MapViewState } from './MapView'
type Size={width:number;height:number}
export type WorldCamera={x:number;y:number;k:number}
export const home:WorldCamera={x:550,y:267.5,k:1}
const projection=geoEqualEarth().fitExtent([[24,14],[1076,520]],{type:'Sphere'})
const path=geoPath(projection)
export function portraitCamera(lon:number,lat:number):WorldCamera {
 const [x,y]=projection([lon,lat])!
 return {x,y:y+4,k:window.matchMedia("(max-width: 899px)").matches?4.6:2.55}
}
const scaleAt=(lat:number)=>Math.abs(projection([1,lat])![0]-projection([0,lat])![0])
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
const viewportScale=(s:Size)=>Math.min(s.width/1100,s.height/535)||1
export const detailCamera=(c:WorldCamera,s:Size):MapViewState=>{
 const p=projection.invert!([c.x,c.y])??[0,0],center:[number,number]=[clamp(p[0],-180,180),clamp(p[1],-80,80)]
 return {center,zoom:clamp(Math.log2(viewportScale(s)*c.k*scaleAt(center[1])*360/512),.6,8)}
}
export const overviewCamera=(v:MapViewState,s:Size):WorldCamera=>{
 const center:[number,number]=[clamp(v.center[0],-180,180),clamp(v.center[1],-80,80)]
 const [x,y]=projection(center)??[home.x,home.y]
 return {x,y,k:clamp(512*2**v.zoom/(viewportScale(s)*360*scaleAt(center[1])),1,12)}
}
// D3 uses spherical clockwise exterior rings. Normalize only the drawing copy, never the atlas geometry.
export function forProjection(g:GeoJSON.Geometry):GeoJSON.Geometry {
 const polygon=(coordinates:GeoJSON.Position[][])=>geoArea({type:'Polygon',coordinates})>2*Math.PI?coordinates.map(r=>[...r].reverse()):coordinates
 if(g.type==='Polygon')return {...g,coordinates:polygon(g.coordinates)}
 if(g.type==='MultiPolygon')return {...g,coordinates:g.coordinates.map(polygon)}
 if(g.type==='GeometryCollection')return {...g,geometries:g.geometries.map(forProjection)}
 return g
}
export function worldShapes(data:Loaded){
 const out=new Map<string,{d:string;xy:[number,number];type:string}>()
 for(const f of data.geometry.features){if(!f.geometry)continue;const g=forProjection(f.geometry),id=String(f.id??f.properties?.id??'')
   if(!id)continue
   const label=f.properties?.label
   const xy=Array.isArray(label)&&label.length===2?projection([Number(label[0]),Number(label[1])]):path.centroid(g)
   const d=path(g)
   if(d&&xy&&xy.every(Number.isFinite))out.set(id,{d,xy:[xy[0],xy[1]],type:g.type})
 }
 return out
}
export type FigureProps={side?:'A'|'B';reach?:{lon:number;lat:number;km:number}|null;figure:{lon:number;lat:number}|null;placing:boolean;onFigure:(p:{lon:number;lat:number})=>void;figureLabel:string}
type Props=Partial<FigureProps>&{network?:Network;onRoad?:(ids:string[])=>void;partner?:FigureProps;data:Loaded;styles:Map<string,FeatureStyle>;labels:Map<string,string>;selected:string|null;onSelect:(id:string)=>void;cam:WorldCamera;onCam:(c:WorldCamera)=>void;lang:string;title:string;frameKey:string}
export default function World({network,onRoad,data,styles,labels,selected,onSelect,cam,onCam,lang,title,frameKey,partner,side,figure,placing,onFigure,figureLabel,reach}:Props){
 const uid=useId().replace(/:/g,''),ref=useRef<SVGSVGElement>(null),drag=useRef<{x:number;y:number;c:WorldCamera;dist:number}|null>(null),moved=useRef(false),points=useRef(new Map<number,[number,number]>()),framed=useRef(''),[size,setSize]=useState<Size>({width:0,height:0})
 const shapes=useMemo(()=>worldShapes(data),[data]),land=useMemo(()=>path(forProjection(data.land.geometry)),[data]),grid=useMemo(()=>path(geoGraticule10()),[])
 const uncertain=useMemo(()=>new Set(data.atlas.features.filter(f=>f.disputed).map(f=>f.id)),[data])
 const base=viewportScale(size),scale=base*cam.k
 const set=(x:number,y:number,k:number)=>onCam({x:clamp(x,0,1100),y:clamp(y,0,535),k:clamp(k,1,12)})
 const zoom=(factor:number)=>{const k=clamp(cam.k*factor,1,12);if(k===1)onCam(home);else set(cam.x,cam.y,k)}
 const drawOrder=(id:string)=>isHorizon(id)?0:shapes.get(id)!.type==='Point'?3:id.startsWith('area-')?1:2
 const rows=[...styles].filter(([id])=>shapes.has(id)).sort(([a],[b])=>drawOrder(a)-drawOrder(b))
 const wash=useMemo(()=>washAreas(styles,id=>shapes.get(id)?.type),[styles,shapes])
 const rgb=wash.length?inkRGB(wash[0][1].color).map(v=>v/255):[]
 const blur=Math.min(6,feather/scale)
 const washW=Math.max(1100/cam.k,size.width/scale),washH=Math.max(535/cam.k,size.height/scale)
 const fitEvidence=()=>{
   const p=rows.map(([id])=>shapes.get(id)!.xy)
   for(const pin of [figure,partner?.figure]){
     const xy=pin && projection([pin.lon,pin.lat])
     if(xy) p.push(xy)
   }
   if(!p.length)return
   const xs=p.map(x=>x[0]),ys=p.map(x=>x[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);set((a+b)/2,(c+d)/2,Math.min(8,(size.width-54)/base/Math.max(1,b-a),(size.height-100)/base/Math.max(1,d-c)))}
 useEffect(()=>{const el=ref.current!;const measure=()=>{const r=el.getBoundingClientRect();setSize({width:r.width,height:r.height})};measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect()},[])
 useEffect(()=>{if(!size.width||!size.height||framed.current===frameKey)return;framed.current=frameKey;if(frameKey!=='compare'&&!figure&&size.width<600)fitEvidence()},[frameKey,size.width,size.height])
 useEffect(()=>{const el=ref.current!;const wheel=(e:WheelEvent)=>{e.preventDefault();if(fig.current)return;zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-450,450)*.002))};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[cam])
 const metrics=()=>{const p=[...points.current.values()];return {x:p.reduce((a,v)=>a+v[0],0)/p.length,y:p.reduce((a,v)=>a+v[1],0)/p.length,dist:p.length>1?Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]):0}}
 const pins=[{figure,onFigure,figureLabel,side},partner]
 const routes=useMemo(()=>network && roadFeatures(network).features.map(f=>({
   ids:f.properties.ids,
   point:f.geometry.type==='Point'?projection(f.geometry.coordinates as [number,number]):null,
   d:f.geometry.type==='LineString'?path(f.geometry):null,
   certain:'certain' in f.properties && f.properties.certain,
 })),[network])
 const markers=pins.map(pin=>pin?.figure?projection([pin.figure.lon,pin.figure.lat]):null)
 const boxes:{x:number;y:number;w:number}[]=[],callouts:{id:string;text:string;x:number;y:number;ax:number;ay:number}[]=[]
 const rank=(id:string)=>{const s=styles.get(id)!;return (s.base===selected?1000:0)+(shapes.get(id)!.type==='Point'?30:0)+(s.unresolved?0:10)+s.opacity}
 for(const [id,s] of [...rows].sort(([a],[b])=>rank(b)-rank(a)||a.localeCompare(b))){
   const name=labels.get(id);if(!name)continue;const [ax,ay]=shapes.get(id)!.xy,x=(ax-cam.x)*scale+size.width/2,y=(ay-cam.y)*scale+size.height/2
   if(x<0||y<0||x>size.width||y>size.height)continue
   const text=name+(uncertain.has(s.base)?' ?':''),w=text.length*(size.width<500?7.4:8.6)+12
   const broad=isHorizon(id)
   if(broad && size.width<510 && cam.k<1.6 && s.base!==selected)continue
   const positions = broad ? [[-w/2,4],[-w/2,20],[-w/2,-13]] : [[10,-9],[10,21],[-w-10,-9],[-w-10,21]]
   for(const [dx,dy] of positions){
     const left=x+dx,top=y+dy
     if(markers.some(marker=>{
       if(!marker)return false
       const fx=(marker[0]-cam.x)*scale+size.width/2, fy=(marker[1]-cam.y)*scale+size.height/2
       return left<fx+25 && left+w>fx-15 && top>fy-44 && top<fy+22
     }))continue
     if((top<66 && (left<275 || left+w>size.width-148))||left<4||left+w>size.width-4||top<20||top>size.height-(size.width<600?20:65)||boxes.some(b=>left<b.x+b.w&&left+w>b.x&&Math.abs(top-b.y)<22))continue
     boxes.push({x:left,y:top,w});callouts.push({id,text,x:cam.x+(left-size.width/2)/scale,y:cam.y+(top-size.height/2)/scale,ax,ay});break
   }
   if(callouts.length>=Math.min(32,Math.ceil(size.width/285)+Math.ceil(cam.k*1.6)))break
 }
 const t=makeT(lang as Lang)
 // Keep the grab offset in screen pixels. Only a drop changes the atlas and its layout.
 const fig=useRef<{id:number;dx:number;dy:number;original:string;drop?:{lon:number;lat:number}}|null>(null)
 const cancelFigure=(el:SVGGElement,id:number)=>{
   if(fig.current?.id!==id)return
   el.setAttribute('transform',fig.current.original)
   fig.current=null
 }
 const toLonLat=(cx:number,cy:number)=>{const el=ref.current;const m=el?.getScreenCTM();if(!el||!m)return null;const pt=el.createSVGPoint();pt.x=cx;pt.y=cy;const q=pt.matrixTransform(m.inverse()),ll=projection.invert!([q.x,q.y]);if(!ll||!ll.every(Number.isFinite)||Math.abs(ll[1])>85)return null
   // D3 can wrap a coordinate in the outer margin through the antimeridian.
   const projected=projection(ll)
   return projected&&Math.hypot(projected[0]-q.x,projected[1]-q.y)<.01?{lon:ll[0],lat:ll[1]}:null
 }
 const reachD=reach?path(geoCircle().center([reach.lon,reach.lat]).radius(reach.km/111.2)()):null
 return <div className="world" data-testid="equal-earth" data-awareness={t('horizonLabel')} data-zoom={cam.k}><svg ref={ref} tabIndex={0} role="group" aria-label={title+' · Equal Earth'} viewBox={`${cam.x-550/cam.k} ${cam.y-267.5/cam.k} ${1100/cam.k} ${535/cam.k}`} onDoubleClick={()=>{if(!placing)zoom(1.7)}} onClick={e=>{if(placing&&onFigure&&!moved.current){const ll=toLonLat(e.clientX,e.clientY);if(ll)onFigure(ll)}}} data-placing={placing?'1':undefined}
 onKeyDown={e=>{const d=50/cam.k;if(e.key==='+'||e.key==='=')zoom(1.5);else if(e.key==='-')zoom(1/1.5);else if(e.key==='Home')onCam(home);else if(e.key.startsWith('Arrow'))set(cam.x+(e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0),cam.y+(e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0),cam.k);else return;e.preventDefault()}}
 onPointerDown={e=>{if(fig.current)return;points.current.set(e.pointerId,[e.clientX,e.clientY]);drag.current={...metrics(),c:cam};moved.current=false}}
 onPointerMove={e=>{if(!points.current.has(e.pointerId)||!drag.current)return;points.current.set(e.pointerId,[e.clientX,e.clientY]);const p=metrics(),d=drag.current,dx=p.x-d.x,dy=p.y-d.y;if(Math.abs(dx)+Math.abs(dy)>4||p.dist)moved.current=true;if(!moved.current)return;e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect(),s=viewportScale({width:r.width,height:r.height})*d.c.k;set(d.c.x-dx/s,d.c.y-dy/s,d.c.k*(p.dist&&d.dist?p.dist/d.dist:1))}}
 onPointerUp={e=>{points.current.delete(e.pointerId);drag.current=points.current.size?{...metrics(),c:cam}:null}} onPointerCancel={()=>{points.current.clear();drag.current=null}} onPointerLeave={e=>{if(e.buttons===0){points.current.clear();drag.current=null}}}>
 <defs>{['hatch','dots','cross','recon'].map(k=><pattern key={k} id={uid+k} width={6/cam.k} height={6/cam.k} patternUnits="userSpaceOnUse">{k==='dots'?<circle cx={2/cam.k} cy={2/cam.k} r={1/cam.k} fill="var(--text)"/>:<path d={`M0 0l${6/cam.k} ${6/cam.k}`+(k==='cross'?`M0 ${6/cam.k}l${6/cam.k} -${6/cam.k}`:'')} stroke="var(--text)" strokeWidth={.75/cam.k}/>}</pattern>)}</defs>
 <path d={path({type:'Sphere'})??''} fill="var(--ocean)" stroke="var(--map-line)"/><path d={land??''} fill="var(--land)" stroke="var(--coast)" strokeWidth=".65" vectorEffect="non-scaling-stroke"/><path d={grid??''} fill="none" stroke="var(--map-line)" opacity=".55" strokeWidth=".7" vectorEffect="non-scaling-stroke"/>
 {/* Red holds the original ink. Only uncovered land (green) softens it.
     Water contributes no uncertainty, even around a small island. */}
 {wash.length>0&&<>
   <defs>
     <filter id={uid+'wash'} colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse"
       x={cam.x-washW/2-4*blur} y={cam.y-washH/2-4*blur}
       width={washW+8*blur} height={washH+8*blur}>
       <feGaussianBlur stdDeviation={blur}/>
       <feColorMatrix values="0 -2 0 0 1 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="attenuation"/>
       <feComposite in="SourceGraphic" in2="attenuation" operator="arithmetic" k1="1" result="edge"/>
       <feColorMatrix in="SourceGraphic" values={`${edgeFloor} 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0`} result="floor"/>
       <feBlend in="edge" in2="floor" mode="lighten"/>
       <feColorMatrix type="matrix" values={`0 0 0 0 ${rgb[0]} 0 0 0 0 ${rgb[1]} 0 0 0 0 ${rgb[2]} ${atlasOpacity} 0 0 0 0`}/>
     </filter>
   </defs>
   <g aria-hidden="true" pointerEvents="none" data-testid="atlas-wash" filter={`url(#${uid}wash)`}>
     <rect x="-32" y="-32" width="1164" height="599" fill="black"/>
     <path d={land??''} fill="#00ff00"/>
     {wash.map(([id,s])=><path key={id} d={shapes.get(id)!.d} fill={maskColor(maskLevel(s.opacity))}/>)}
   </g>
 </>}
 {rows.map(([id,s])=>{const g=shapes.get(id)!,point=g.type==='Point',hot=selected===s.base;return <g className="territory" data-tone={s.tone} key={id} data-geo={id} tabIndex={0} role="button" aria-label={labels.get(id)||s.base} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!placing)onSelect(s.base)}}} onClick={()=>{if(!moved.current&&!placing)onSelect(s.base)}}><title>{labels.get(id)||s.base}</title>{point?<><circle cx={g.xy[0]} cy={g.xy[1]} r={20/scale} fill="transparent"/><circle cx={g.xy[0]} cy={g.xy[1]} r={(hot?5:3.6)/scale} stroke="var(--text)" strokeWidth={1/scale} fill={s.color} fillOpacity={s.tone?s.opacity:1}/></>:<><path d={g.d} fill={g.type.includes('Line')?'none':s.tone&&g.type.endsWith('Polygon')?'transparent':s.color} fillOpacity={s.unresolved?0:s.opacity*.83} stroke={hot?'var(--text)':s.line} strokeWidth={hot?2:1.1} strokeDasharray={s.dashed?'3 2':undefined} vectorEffect="non-scaling-stroke"/>{s.pattern&&!s.unresolved&&!g.type.includes('Line')&&<path d={g.d} opacity=".7" fill={`url(#${uid+s.pattern})`}/>}</>}</g>})}
 {reachD&&<path data-testid="reach-circle" d={reachD} fill="var(--text)" fillOpacity=".05" stroke="var(--text)" strokeOpacity=".75" strokeDasharray="2 4" strokeWidth="1.6" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
 {callouts.map(l=><g key={l.id} className="map-callout" data-label={l.id} pointerEvents="none">{!isHorizon(l.id)&&<path d={`M${l.ax} ${l.ay}L${l.x} ${l.y}`} stroke="var(--muted)" strokeWidth={.65/scale}/>}<text x={l.x} y={l.y} fontSize={(size.width<500?14:16)/scale}>{l.text}</text></g>)}
 {routes && <g data-testid="world-roads" pointerEvents={placing?'none':'visiblePainted'} onClick={e=>{
   const ids=(e.target as SVGElement).dataset.ids
   if(ids && !placing && !moved.current){e.stopPropagation();onRoad?.(ids.split(','))}
 }}>
 {routes.map(r=>r.point?<circle key={'p'+r.point.join(',')} data-ids={r.ids} cx={r.point[0]} cy={r.point[1]} r={3/scale} fill="#bd411a" stroke="white" strokeWidth={1/scale}/>:
 <path key={'l'+r.ids} data-ids={r.ids} d={r.d??''} fill="none" stroke={r.certain?'#006e63':'#bd411a'} strokeWidth={1.6/scale} strokeDasharray={r.certain?undefined:`${4/scale} ${2/scale}`}/>)}
 </g>}
 {pins.map(pin=>{
   if(!pin?.figure)return null
   const {figure,onFigure,figureLabel,side}=pin
   const figXY=projection([figure.lon,figure.lat])
   return figXY&&<g key={side??'single'} data-side={side} className="figure-pawn"  data-testid="figure-pawn" role="img" aria-label={figureLabel} transform={`translate(${figXY[0]} ${figXY[1]}) scale(${1/scale})`} style={{cursor:'grab'}}
   onPointerDown={e=>{
     e.stopPropagation()
     const el=e.currentTarget, m=el.getScreenCTM()
     if(!m||fig.current||points.current.size||e.button!==0)return
     fig.current={id:e.pointerId,dx:m.e-e.clientX,dy:m.f-e.clientY,original:el.getAttribute('transform')!}
     el.setPointerCapture(e.pointerId)
   }}
   onPointerMove={e=>{
     const f=fig.current
     if(!f||f.id!==e.pointerId)return
     const ll=toLonLat(e.clientX+f.dx,e.clientY+f.dy)
     if(!ll)return
     const xy=projection([ll.lon,ll.lat])!
     f.drop=ll
     e.currentTarget.setAttribute('transform',`translate(${xy[0]} ${xy[1]}) scale(${1/scale})`)
   }}
   onPointerCancel={e=>cancelFigure(e.currentTarget,e.pointerId)}
   onLostPointerCapture={e=>cancelFigure(e.currentTarget,e.pointerId)}
   onDoubleClick={e=>e.stopPropagation()}
   onPointerUp={e=>{
     e.stopPropagation()
     const f=fig.current
     if(f?.id!==e.pointerId)return
     fig.current=null
     if(f.drop)onFigure?.(f.drop)
   }} onClick={e=>e.stopPropagation()}>
   <circle cy="-18" r="21" fill="transparent"/><path d="M0 0C-3-5-15-13-15-23A15 15 0 1 1 15-23C15-13 3-5 0 0Z" fill="var(--pin)" stroke="#fff" stroke-width="2"/><circle cy="-27" r="4" fill="white" stroke="none"/><path d="M-7-16a7 6 0 0 1 14 0Z" fill="white" stroke="none"/>
   {side && <text x="16" y="-17" fontSize="12" fontWeight="bold" fill="var(--text)" stroke="var(--bg)" strokeWidth="3" paintOrder="stroke">{side}</text>}
   </g>
 })}
 </svg><div className="world-nav"><button onClick={()=>zoom(1.6)} aria-label={t('p6ZoomIn')}>＋</button><button onClick={()=>zoom(1/1.6)} aria-label={t('p6ZoomOut')}>−</button><button onClick={()=>onCam(home)} aria-label={t('p6WholeWorld')}>◎</button><button onClick={fitEvidence} disabled={!rows.length} title={t('p6FitEvidence')} aria-label={t('p6FitEvidence')}>⛶</button></div><small style={{position:'absolute',right:8,bottom:3,fontSize:10}}>{t('p6ReferenceGeometryNaturalEarthPleiades')}</small></div>
}
