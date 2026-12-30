// Inputs and checksums in docs/LICENSING.md. Do not fetch anything at build time.
import {readFileSync,writeFileSync} from 'node:fs'
import {compile} from './modern-access.mjs'
import {createHash} from 'node:crypto'
function checked(path,sha){
  const s=readFileSync(path,'utf8')
  if(createHash('sha256').update(s).digest('hex')!==sha)throw Error('Unexpected input '+path)
  return s
}
const ne=JSON.parse(checked(process.argv[2],'6866c877d39cba9c357620878839b336d569f8c662d3cfab4cb1dbe2d39c977f'))
const school=checked(process.argv[3],'6104944de29cb135788b3924741fd91f2d959077049a2642719bd6b8ec670bf0')
const shapes={}
for(const {properties:p,geometry:g} of ne.features){
  const code=p.ISO_A3_EH
  if(!/^[A-Z]{3}$/.test(code))continue
  if(shapes[code])throw Error(code)
  shapes[code]=g.type==='Polygon'?[g.coordinates]:g.coordinates
}
const values=new Map()
for(const line of school.trim().split(/\r?\n/).slice(1)){
  const [c,y,v]=line.split(',').slice(-3)
  if(shapes[c] && +y>=1870 && +y<=1945 && v.trim())values.set(c+y,+v)
}
const bands={}
for(const c of Object.keys(shapes)){
  let last=-1
  for(let y=1875;y<=1945;y+=5){
    const floor=Math.min(values.get(c+(y-5)),values.get(c+y))
    // -1 records missing support separately from a measured low band.
    const n=Number.isFinite(floor)?[.5,1,2].filter(t=>floor>=t).length:-1
    if(n!==last)(bands[c]??=[]).push([y,n])
    last=n
  }
}
for(const [name,data] of Object.entries({shapes,bands}))
  writeFileSync('data/knowledge/stat-'+name+'.json','{\n'+Object.entries(data).map(([k,v])=>'  "'+k+'": '+JSON.stringify(v)).join(',\n')+'\n}\n')

const areas=JSON.parse(readFileSync('data/knowledge/area-countries.json','utf8'))
const codes=new Set(Object.values(areas).flatMap(a=>a.countries))
// Fill omitted countries with WIC only. Never import another country's literacy.
const wic=checked(process.argv[4],'bb5c873ac8487372c4543081f3d35e8e6c0aa778ef5cb02efce1acc2717677f4')
let csv=readFileSync('data/knowledge/access-open.csv','utf8')
const added=new Set()
for(const line of wic.trim().split(/\r?\n/).slice(1)){
  const [code,y,...cells]=line.split(',').slice(-9)
  if(!shapes[code] || codes.has(code) || +y<1950 || +y>2020 || +y%10)continue
  const adults=cells.slice(0,6).map(x=>x.trim()?Number(x):NaN)
  const total=adults.reduce((a,b)=>a+b,0)
  if(!(total>0))continue
  added.add(code)
  csv+=[code,y,+(100*(total-adults[5])/total).toFixed(4),'',''].join(',')+'\n'
}
for(const c of added)codes.add(c)
const singles=compile(csv,Object.fromEntries([...codes].map(c=>[c,{countries:[c]}]))).areas
writeFileSync('data/knowledge/stat-series.json','{\n'+Object.entries(singles).map(([k,v])=>'  "'+k+'": '+JSON.stringify(v.series)).join(',\n')+'\n}\n')
