import { distanceToRingKm } from '../reach'
import shapes from '../../../data/knowledge/stat-shapes.json'
import bands from '../../../data/knowledge/stat-bands.json'
import series from '../../../data/knowledge/stat-series.json'
import { canonicalPoint, inAnyRing, type Pos, type Text } from '../settlement'
import { MODEL, type KnowledgeModel, type AccessRow } from './model'

// Spatial key for modern statistical series only. Never selects a society.
const polygons = Object.entries(shapes).flatMap(([code,parts])=>parts.map(([shell,...holes])=>{
  const x = shell.map(p=>p[0]), y = shell.map(p=>p[1])
  return {code,shell,holes,w:Math.min(...x),e:Math.max(...x),s:Math.min(...y),n:Math.max(...y)}
}))
let last: {lon:number;lat:number;code?:string} | undefined
export function statisticalCode(pos:Pos) {
  const p = canonicalPoint(pos)
  if (last && last.lon===p.lon && last.lat===p.lat) return last.code
  const hits = polygons.filter(b=>p.lon>=b.w && p.lon<=b.e && p.lat>=b.s && p.lat<=b.n &&
    inAnyRing([b.shell],p) && !inAnyRing(b.holes,p))
  const code = hits.length===1 ? hits[0].code : undefined
  last = {...p,code}
  return code
}
export const nationalBands:Record<string,number[][]> = bands
const rows = series as Record<string,AccessRow[]>

// Keep the regional partial flag, earliest year and upper bounds on confidence.
// Alternative datasets supplied by researchers must not inherit production inputs.
export function atPoint(model:KnowledgeModel, area:string, pos?:Pos):KnowledgeModel {
  const original = model.access[area]
  if (!pos || !original || model.access!==MODEL.access) return model
  const code = statisticalCode(pos)
  if (!code) return model
  // The Greenland envelope spills onto mainland Arctic Canada. Keep the
  // same coverage ceiling as arctic-na and subarctic-canada (see audit).
  const partial = original.partial || (area==='greenland-coast' && code==='CAN')
  const local = {...original, partial, countries:[code], statCode:code, series:rows[code] ?? []}
  return {...model, access:{...model.access,[area]:local}}
}

export function spatialNote(area:string, year:number, pos:Pos, diffusion:boolean):Text {
  const data = atPoint(MODEL,area,pos).access[area]
  const code = data?.statCode
  const warning = {
    cs:'Hranice modelu může změnit odhad i po pár kilometrech. Skutečný dosah škol a zpráv tu přesně neznáme.',
    en:'Crossing a model boundary can change the estimate within a few kilometres. Local access to schools and news is uncertain.'
  }
  if (!diffusion || year<1870) return warning
  // Display only. The 15 km warning never changes an estimate.
  const nearby = code && polygons.find(b=>b.code!==code && pos.lat>=b.s-.15 && pos.lat<=b.n+.15 &&
    !inAnyRing(b.holes,pos) && distanceToRingKm(pos,b.shell)<=15)
  if (nearby) return {
    cs:'Výpočet používá dnešní jednotku '+code+'. Poblíž začíná '+nearby.code+'. Změna statistické řady může přidat či ubrat celé světadíly. Historická hranice znalostí tu není doložena.',
    en:'The estimate uses modern unit '+code+', close to '+nearby.code+'. Switching statistical series can add or remove entire continents. A historical divide in knowledge here is unproven.'
  }
  const band = code ? nationalBands[code]?.filter(([y])=>y<=year).at(-1)?.[1] : undefined
  const gap = year<1950 ? (band ?? -1)<0 : !data?.series.some(r=>year>=r.decade && year<r.decade+10)
  const detail = !code ? ['Používáme hrubou oblast, poloha v dnešní mapě je nejistá.','Using a broad region because the modern map match is uncertain.']
    : data.partial && year<1950 ? ['Pro tuto oblast je celostátní odhad příliš nepřesný.','National estimates are too indirect for this area.']
    : gap ? [year<1950?'Chybí dvojice odhadů Lee a Lee.':'Chybí údaj pro toto desetiletí.','Missing '+(year<1950?'paired Lee and Lee estimates.':'data for this decade.')]
    : ['Celostátní průměr nevypovídá o místní docházce.','National estimates cannot establish local attendance.']
  return {cs:(code?'Dnešní statistická jednotka '+code+'. ':'')+detail[0]+' '+warning.cs,
    en:(code?'Modern statistical unit '+code+'. ':'')+detail[1]+' '+warning.en}
}
