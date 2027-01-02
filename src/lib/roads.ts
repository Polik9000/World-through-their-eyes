import type { AppState } from './urlstate'

type Point = [number, number]
type Route = { name: string; path: Point[]; source: string; url: string }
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
    purpose:['Správa říše, přeprava a přenos zpráv.','Administration, transport and messages.'],
    routes:[
      { name:'Cusco – Poroy – Izcuchaca', source:'MINCETUR 13336', url:peru+'13336',
        path:[cusco,[-72.01,-13.503],[-72.043,-13.494],[-72.08,-13.478],[-72.149,-13.479]] },
      { name:'Cusco – Pukín – Ccorca', source:'MINCETUR 13720', url:peru+'13720',
        path:[cusco,[-71.993,-13.533],[-72.035,-13.56],[-72.06,-13.571],[-72.059,-13.585]] },
      { name:'Cusco – Choquepukio – Pikillaqta', source:'Cultura Cusco · Revista Qhapaq Ñan 5, p. 150',
        url:'https://www.culturacusco.gob.pe/dmdocuments/ddc-publicaciones/1778865637_e49e6eb269b85c8d.pdf#page=150',
        path:[cusco,[-71.91,-13.54],[-71.84,-13.565],[-71.76,-13.586],[-71.715,-13.613]] },
    ],
  },
  {
    id:'appia', title:['Via Appia','Via Appia'], years:[-300,476], perspectives:['rome'], radiusKm:120,
    purpose:['Přesun římských vojsk na jih Itálie. Zobrazen je původní úsek do Capuy.','Roman troop movements into southern Italy. Only the original corridor to Capua is shown.'],
    routes:[{name:'Roma – Terracina – Formiae – Capua',source:'Turismo Roma · Via Appia',
      url:'https://www.turismoroma.it/en/places/appian-way',
      path:[[12.49,41.89],[12.65,41.73],[12.97,41.51],[13.25,41.29],[13.43,41.36],[13.61,41.26],[13.76,41.25],[14.25,41.08]]}],
  },
  {
    id:'silk', title:['Hedvábné stezky','Silk Roads'], years:[618,907], perspectives:['xuanzang'], radiusKm:220,
    purpose:['Obchod a poutě mezi oázami za dynastie Tchang. Jde o souhrn větví z různých období.','Trade and pilgrimage between oases under the Tang. A composite of branches used at different times.'],
    routes:[
      {...silk,name:'Dunhuang – Hami – Turfan – Kuqa – Kashgar',
        path:[dunhuang,[93.86,40.35],[93.51,42.82],[89.19,42.94],[86.14,41.73],[82.96,41.72],[80.26,41.17],kashgar]},
      {...silk,name:'Dunhuang – Miran – Khotan – Yarkand – Kashgar',
        path:[dunhuang,[94.04,39.93],[88.93,39.23],[85.53,38.14],[81.67,36.86],[79.92,37.11],[77.24,38.42],kashgar]},
    ],
  },
  {
    id:'sea', title:['Obchod v Indickém oceánu','Indian Ocean trade'], years:[1,100], perspectives:['rome','ptolemy'], radiusKm:250,
    purpose:['Monzunový obchod. Přístavy jsou orientační, poloha Muziris je sporná.','Monsoon trade. Port locations are approximate and the site of Muziris is debated.'],
    routes:[
      {name:'Berenike – Bab el-Mandeb – Kanê',source:'University of Athens · Periplus',
        url:'https://periplous.arch.uoa.gr/texts/peripl_erythr/intro_en.html',
        path:[[35.47,23.91],[37.9,21],[40.6,16],[42.5,13.4],[43.35,12.58],[44.2,12.1],[46.9,13],cane]},
      {name:'Kanê – Muziris',source:'Periplus §§ 54–57',
        url:'https://www.vifindia.org/sites/default/files/139217937-Foreign-Notices-of-South-India-1939.pdf#page=73',
        path:[cane,[53,12.7],[60,11.4],[68,10.4],[76.2,10.2]]},
    ],
  },
]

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

export function localNetworks(s: Pick<AppState,'mode'|'year'|'figure'|'perspectiveId'>) {
  const pin = s.figure
  return networks.filter(n => s.mode === 'known' && s.year >= n.years[0] && s.year <= n.years[1] &&
    (pin ? n.routes.some(r => nearby(r.path,pin.lon,pin.lat,n.radiusKm)) : n.perspectives.includes(s.perspectiveId)))
}

export function roadFeatures(n: Network) {
  const nodes = new Map<Point,number>()
  n.routes.forEach(({path},index) => {
    for (const point of [path[0],path[path.length-1]]) nodes.set(point,nodes.has(point) ? -1 : index)
  })
  return {
    type:'FeatureCollection' as const,
    features:[
      ...n.routes.map(({path},index) => ({type:'Feature' as const, properties:{index},
        geometry:{type:'LineString' as const, coordinates:path}})),
      ...Array.from(nodes,([coordinates,index]) => ({type:'Feature' as const,properties:{index},
        geometry:{type:'Point' as const,coordinates}})),
    ],
  }
}
