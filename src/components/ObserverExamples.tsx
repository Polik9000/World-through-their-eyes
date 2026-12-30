import { useState } from 'react'
import type { Lang } from '../i18n'
import type { RoleId } from '../lib/roles'

// These are camera/observer presets. No special-case results or attribution
// of today's city limits to the historical observer.
type Example = { lon:number; lat:number; year:number; role:RoleId; en:string; cs:string; diffusion?:boolean }
export const examples: Example[] = [
  {lon:12.5,lat:41.9,year:100,role:'commoner',cs:'Řím · obyvatel',en:'Rome · resident'},
  {lon:112.45,lat:34.62,year:100,role:'merchant',cs:'Luo-jang · obchodník',en:'Luoyang · merchant'},
  {lon:108.94,lat:34.26,year:1136,role:'scholar',cs:'Si-an · učenec',en:'Xi’an · scholar'},
  {lon:66.97,lat:39.65,year:660,role:'merchant',cs:'Samarkand · obchodník',en:'Samarkand · merchant'},
  {lon:14.42,lat:50.08,year:1400,role:'scholar',cs:'Praha · učenec',en:'Prague · scholar'},
  {lon:-99.13,lat:19.43,year:1480,role:'merchant',cs:'Tenochtitlán · obchodník',en:'Tenochtitlan · merchant'},
  {lon:11.08,lat:49.45,year:1493,role:'scholar',cs:'Norimberk · učenec',en:'Nuremberg · scholar'},
  {lon:-3.01,lat:16.77,year:1500,role:'merchant',cs:'Timbuktu · obchodník',en:'Timbuktu · merchant'},
  {lon:14.42,lat:50.08,year:1900,role:'commoner',cs:'Praha · obyvatel',en:'Prague · resident'},
  {lon:120.98,lat:14.6,year:1935,role:'official',cs:'Manila · úředník',en:'Manila · official'},
  {lon:168.72,lat:4.63,year:1958,role:'traveller',cs:'Atol Ebon · cestovatel',en:'Ebon Atoll · traveller'},
  {lon:31.24,lat:30.04,year:2000,role:'commoner',cs:'Káhira · obyvatel',en:'Cairo · resident'},
]
export function ObserverExamples({lang,visit}: {lang:Lang;visit:(e:Example)=>void}) {
  const [picked,choose]=useState(0)
  return <div className="try-place">
    <select aria-label={lang==='cs'?'Vyberte místo, rok a roli':'Choose a place, year and role'} data-testid="observer-example"
      value={picked} onChange={e=>choose(Number(e.target.value))}>
      {examples.map((e,i)=><option key={i} value={i}>{e.year} · {e[lang]}</option>)}
    </select>
    <button className="primary" data-testid="start-observer" onClick={()=>visit(examples[picked])}>
      {lang==='cs'?'Na mapu':'View map'} →
    </button>
  </div>
}
