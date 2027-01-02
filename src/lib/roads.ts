import screened from './screenedRoads.json'
import type { AppState } from './urlstate'

type Point = [number, number]
export type Route = { certain?: boolean; credit?: string; license?: string; bibliography?: string; related?: string[]; id: string; years?: [number,number]; pointsOnly?: boolean; stops?: number[]; name: string; path: Point[]; source: string; url: string }
export interface Network {
  id: string
  title: [string,string]
  purpose: [string,string]
  years: [number,number]
  perspectives: string[]
  radiusKm: number
  routes: Route[]
}

// Modern anchors and schematic bends, never inputs to the knowledge model.
// Years delimit illustrative snapshots, not construction or abandonment dates.
const cusco: Point = [-71.979,-13.517]
const dunhuang: Point = [94.66,40.14]
const kashgar: Point = [75.99,39.47]
const cane: Point = [48.33,14.01]
const peru = 'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha='
const silk = {source:'Lancaster University · The Silk Road',url:'https://www.lancaster.ac.uk/staff/wildo/silk/silk.html'}
export const networks: Network[] = [
  {
    id:'inca', title:['Qhapaq Ñan','Qhapaq Ñan'], years:[1450,1532], perspectives:['inca'], radiusKm:60,
    purpose:['Místní směry s nejistou datací. Pikillaqta je archeologická lokalita, nikoli aktivní město Wari.','Local directions with uncertain dates. Pikillaqta marks an archaeological site, not a functioning Wari city.'],
    routes:[
      { id:'poroy',pointsOnly:true, stops:[0,2,4], name:'Cusco – Poroy – Izcuchaca', source:'MINCETUR 13336', url:peru+'13336',
        path:[cusco,[-72.01,-13.503],[-72.043,-13.494],[-72.08,-13.478],[-72.149,-13.479]] },
      { id:'pukin',pointsOnly:true, stops:[0,1,4], name:'Cusco – Pukín – Ccorca', source:'MINCETUR 13720', url:peru+'13720',
        path:[cusco,[-71.993,-13.533],[-72.035,-13.56],[-72.06,-13.571],[-72.059,-13.585]] },
      { id:'wari-site', pointsOnly:true, name:'Cusco · Pikillaqta (Wari)', source:'Cultura Cusco · Revista Qhapaq Ñan 5, p. 150',
        url:'https://www.culturacusco.gob.pe/dmdocuments/ddc-publicaciones/1778865637_e49e6eb269b85c8d.pdf#page=150',
        path:[cusco,[-71.715,-13.613]] },
    ],
  },
  {
    id:'appia', title:['Via Appia','Via Appia'], years:[-300,537], perspectives:['rome'], radiusKm:120,
    purpose:['Přesun římských vojsk na jih Itálie. Body označují místa na cestě, nikoli stanice státní pošty. Rok 476 neznamená zánik cesty.','Roman troop movements into southern Italy. Points are reference places, not official postal stations. The road did not end in 476.'],
    routes:[
      {id:'latium',pointsOnly:true,name:'Roma – Forum Appii – Tarracina', source:'Turismo Roma · Via Appia',
        url:'https://www.turismoroma.it/en/places/appian-way', stops:[0,2,3],
        path:[[12.49,41.89],[12.65,41.73],[13.0,41.46],[13.25,41.29]]},
      {id:'campania',name:'Tarracina · Formiae · Minturnae · Capua', pointsOnly:true,
        source:'Musei Lazio · Minturnae, p. 7',url:'https://direzioneregionalemuseilazio.cultura.gov.it/wp-content/uploads/Minturnae-Map-Guide.pdf#page=7',
        path:[[13.25,41.29],[13.61,41.26],[13.77,41.24],[14.25,41.08]]},
      {id:'late-appia',years:[477,537],name:'Roma · Capua',pointsOnly:true,
        source:'Procopius · III, p. 84',url:'https://it.wikisource.org/wiki/Pagina%3AOpere_di_Procopio_di_Cesarea%2C_Tomo_III.djvu/84',
        path:[[12.49,41.89],[14.25,41.08]]},
    ],
  },
  {
    id:'silk', title:['Hedvábné stezky','Silk Roads'], years:[618,907], perspectives:['xuanzang'], radiusKm:220,
    purpose:['Obchod a poutě mezi oázami za dynastie Tchang. Jde o souhrn větví z různých období.','Trade and pilgrimage between oases under the Tang. A composite of branches used at different times.'],
    routes:[
      {...silk,id:'gobi',pointsOnly:true,stops:[0,2],name:'Dunhuang – Hami',path:[dunhuang,[93.86,40.35],[93.51,42.82]]},
      {...silk,id:'turfan',name:'Hami · Turfan',pointsOnly:true,path:[[93.51,42.82],[89.19,42.94]]},
      {...silk,id:'kuqa',name:'Korla · Kuqa · Kashgar',pointsOnly:true,path:[[86.14,41.73],[82.96,41.72],kashgar]},
      {id:'miran',years:[650,850],name:'Miran',source:'International Dunhuang Programme · Miran',
        url:'https://idp.bl.uk/discover/collection-categories/miran/',pointsOnly:true,path:[[88.93,39.23]]},
      {...silk,id:'khotan',name:'Khotan · Yarkand · Kashgar',pointsOnly:true,path:[[79.92,37.11],[77.24,38.42],kashgar]},
    ],
  },
  {
    id:'sea', title:['Obchod v Indickém oceánu','Indian Ocean trade'], years:[1,100], perspectives:['rome'], radiusKm:250,
    purpose:['Monzunový obchod. Oddělené přístavy nedokládají přímou plavbu. Pattanam je možná poloha Muziris.','Monsoon trade. Separate ports do not establish direct sailings. Pattanam is a candidate for Muziris.'],
    routes:[
      {id:'red-sea',name:'Berenike · Kanê',pointsOnly:true,source:'Periplus §§ 1, 27',
        url:'https://en.wikisource.org/wiki/Periplus_of_the_Erythraean_Sea',path:[[35.47,23.91],cane]},
      {id:'malabar',name:'Kanê · Pattanam (Muziris?)',pointsOnly:true,source:'Periplus §§ 54–57',
        url:'https://en.wikisource.org/wiki/Periplus_of_the_Erythraean_Sea',path:[cane,[76.2,10.15]]},
    ],
  },
]

export function screenedNetwork(group:string): Network {
  const dated = group === 'roman-itinerary'
  return {
    id:dated ? group : 'survey-'+group, perspectives:dated ? ['rome'] : [], radiusKm:70,
    title:dated ? ['Poutnický itinerář · 333','Pilgrim itinerary · 333'] :
      group === 'appia' ? ['Via Appia · GIS','Via Appia · GIS'] : ['Přístavy · GIS','Ports · GIS'],
    purpose:dated ? ['Výběr z itineráře z Bordeaux. Chybějící úseky zůstávají prázdné.','Bordeaux itinerary selection. Missing stretches are left blank.'] :
      ['Nedatovaný průzkum nezávislý na roce a poloze postavy.','Undated survey independent of year and observer position.'],
    years:dated ? [333,333] : [0,0],
    routes:screened.filter(r=>r.group===group).map(r=>({...r,path:r.path as Point[]})),
  }
}

networks.push(screenedNetwork('roman-itinerary'))
export const surveys = [screenedNetwork('appia'),screenedNetwork('sea')]

export function surveyView(n:Network,attested:boolean) {
  return attested ? {...n,routes:n.routes.filter(r=>r.pointsOnly || r.certain)} : n
}

// Distance to the nearest point on a segment in a local equirectangular projection.
function nearby(path: Point[], lon: number, lat: number, km: number) {
  const scale = Math.cos(lat*Math.PI/180)
  return path.slice(1).some(([x,y],i) => {
    const [a,b] = path[i]
    const dx = (x-a)*scale, dy = y-b, px = (lon-a)*scale, py = lat-b
    const t = Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy || 1)))
    return Math.hypot(px-t*dx,py-t*dy)*111 <= km
  })
}

// Points-only records have no implied corridor, including for proximity tests.
export function localNetworks(s: Pick<AppState,'mode'|'year'|'figure'|'perspectiveId'|'evidence'>) {
  const pin = s.figure
  if (s.mode !== 'known') return []
  return networks.flatMap(n => {
    if (!pin && !n.perspectives.includes(s.perspectiveId)) return []
    const routes = n.routes.filter(r => {
      const [from,to] = r.years ?? n.years
      if (s.evidence === 'attested' && r.credit && !r.pointsOnly) return false
      if (s.year < from || s.year > to) return false
      if (!pin) return true
      return r.pointsOnly || s.evidence === 'attested'
        ? r.path.some((point,i) => isStop(r,i) && nearby([point,point],pin.lon,pin.lat,n.radiusKm))
        : nearby(r.path,pin.lon,pin.lat,n.radiusKm)
    }).map(r => s.evidence === 'attested' ? {...r,pointsOnly:true} : r)
    return routes.length ? [{...n,routes}] : []
  })
}

function isStop(r: Route,i: number) {
  return r.stops ? r.stops.includes(i) : (r.pointsOnly || i === 0 || i === r.path.length-1)
}

export function roadFeatures(n: Network) {
  const nodes = new Map<string,{coordinates:Point; ids:string[]}>()
  for (const route of n.routes) route.path.forEach((coordinates,i) => {
    if (!isStop(route,i)) return
    const key = coordinates.join(',')
    const node = nodes.get(key) ?? {coordinates,ids:[]}
    node.ids.push(route.id)
    nodes.set(key,node)
  })
  return {
    type:'FeatureCollection' as const,
    features:[
      ...n.routes.filter(r=>!r.pointsOnly).map(r => ({type:'Feature' as const, properties:{ids:r.id,certain:!!r.certain},
        geometry:{type:'LineString' as const, coordinates:r.path}})),
      ...Array.from(nodes.values(),({coordinates,ids}) => ({type:'Feature' as const,properties:{ids:ids.join(',')},
        geometry:{type:'Point' as const,coordinates}})),
    ],
  }
}

// Physical context is global. The pin and perspective never grant or suppress roads.
export function roadsAtYear(year:number, attested:boolean, dated:Route[]):Network | undefined {
  const selected = new Map<string,Route>()
  for (const n of networks) for (const r of n.routes) {
    const years = r.years ?? n.years
    if (year < years[0] || year > years[1] || (attested && !r.pointsOnly)) continue
    selected.set(r.id,{...r,years})
  }
  if (!attested) for (const r of dated) {
    if (r.years && year>=r.years[0] && year<=r.years[1] && !selected.has(r.id)) selected.set(r.id,r)
  }
  if (!selected.size) return
  return {id:'year',years:[year,year],radiusKm:0,perspectives:[],routes:[...selected.values()],
    title:['Všechny oblasti','All regions'],
    purpose:['Přehled podle roku.','Overview by year.']}
}

export async function loadDatedRoads():Promise<Route[]> {
  const response = await fetch(import.meta.env.BASE_URL+'dated-roads-v1.bin')
  if (!response.ok || !response.body) throw Error('roads')
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
