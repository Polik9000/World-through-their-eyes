// Optional audit with a separately acquired OWID 809139 CSV. No network or raw series in the app.
import {readFileSync} from 'node:fs'
const areas=JSON.parse(readFileSync('data/knowledge/area-countries.json','utf8'))
const [header,...lines]=readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/)
if(header!=='Entity,Code,Year,Average years of schooling') throw Error('Check source version')
const values=new Map()
for(const line of lines){
  const [code,y,v]=line.split(',').slice(-3)
  if(!code || +y<1870 || +y>1945 || !v.trim() || !Number.isFinite(+v)) continue
  values.set(code+y,+v)
}
// Require both of the last two estimates in every mapped country.
// Store only changes to an editorial scenario, including reversals.
const gates={}
for(const [area,{countries,partial,from=1870}] of Object.entries(areas)){
  if(partial || !countries.length) continue
  let previous=0
  for(let y=1875;y<=1945;y+=5){
    const floor=Math.min(...countries.flatMap(c=>[y-5,y].map(t=>values.get(c+t)??0)))
    const band=y<from?0:[.5,1,2].filter(n=>floor>=n).length
    if(band!==previous) (gates[area]??=[]).push([y,band])
    previous=band
  }
}
console.log(JSON.stringify(gates,null,2).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g,'[$1,$2]'))
