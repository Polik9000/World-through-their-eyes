// Inputs, attribution and changes are documented in docs/LICENSING.md.
// node scripts/knowledge/modern-access.mjs extract DIR  (wic.csv, wblit.json)
// node scripts/knowledge/modern-access.mjs [--check]    (offline)
import fs from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DATA = fileURLToPath(new URL('../../data/knowledge/', import.meta.url))
const EXTRACT = join(DATA, 'access-open.csv'), OUT = join(DATA, 'modern-access.json')
const readMap = () => JSON.parse(fs.readFileSync(join(DATA, 'area-countries.json'), 'utf8'))
const FIRST = 1950, LAST = 2020
const HEADER = 'iso3,decade,wic_school_15plus,wdi_literacy_15plus,literacy_year'
const codesOf = map => new Set(Object.values(map).flatMap(a => a.countries))
const rounded = n => Number(n.toFixed(4))

// Use the six education groups as denominator. Dividing by the total population
// (including under-15s) would count children as adults with formal education.
function extract(dir) {
  const codes = codesOf(readMap()), school = new Map(), literacy = new Map()
  const [header, ...lines] = fs.readFileSync(join(dir,'wic.csv'), 'utf8').trim().split(/\r?\n/)
  if (header !== 'Entity,Code,Year,Post Secondary,Upper Secondary,Lower Secondary,Primary,Incomplete Primary,No Education,Under-15s') throw Error('WIC schema changed')
  for (const line of lines) {
    // All columns after the country name are codes or numbers. Names can contain commas.
    const [code, year, ...cells] = line.split(',').slice(-9), d = Number(year)
    if (!codes.has(code) || d % 10 || d < FIRST || d > LAST) continue
    const adults = cells.slice(0,6).map(x => x.trim() ? Number(x) : NaN)
    if (adults.some(n => !Number.isFinite(n) || n < 0)) throw Error('Incomplete WIC row ' + code + year)
    const total = adults.reduce((a,b) => a+b, 0)
    if (total) school.set(code+d, rounded(100 * (total-adults[5]) / total))
  }
  const [meta, rows] = JSON.parse(fs.readFileSync(join(dir,'wblit.json'),'utf8'))
  if (meta.pages !== 1 || rows.length !== meta.total || !rows.every(r => r.indicator.id === 'SE.ADT.LITR.ZS')) throw Error('Incomplete or unexpected WDI series')
  for (const {countryiso3code: code, date, value} of rows) {
    const y = Number(date), d = Math.ceil(y/10)*10
    if (!codes.has(code) || d < FIRST || d > LAST || value == null) continue
    if ((literacy.get(code+d)?.year ?? 0) < y) literacy.set(code+d,{ year:y, value:rounded(value) })
  }
  const output = [HEADER]
  for (const code of [...codes].sort()) for (let d=FIRST; d<=LAST; d+=10) {
    const s = school.get(code+d), l = literacy.get(code+d)
    if (s != null || l) output.push([code,d,s,l?.value,l?.year].join(','))
  }
  const csv = output.join('\n') + '\n'
  compile(csv)
  fs.writeFileSync(EXTRACT,csv)
}

export function compile(csv = fs.readFileSync(EXTRACT,'utf8'), map = readMap()) {
  const [head,...lines] = csv.trim().split(/\r?\n/), codes = codesOf(map)
  if (head !== HEADER || !lines.length) throw Error('Expected the open WIC/WDI extract')
  const obs = new Map(), areas = {}
  const share = x => x === '' ? null : /^\d+(\.\d+)?$/.test(x) && +x <= 100 ? +x : NaN
  for (const line of lines) {
    const cells = line.split(','), [code,year,s,l,y] = cells, d = Number(year)
    const school = share(s), literacy = share(l), values = [school,literacy].filter(v => v != null)
    if (cells.length !== 5 || !codes.has(code) || !/^\d{4}$/.test(year) || d%10 || d<FIRST || d>LAST
      || !values.length || !values.every(Number.isFinite) || obs.has(code+d)
      || (literacy == null ? y !== '' : !/^\d{4}$/.test(y) || +y>d || d-Number(y)>9)) throw Error('Invalid or duplicate access row: '+line)
    obs.set(code+d,{school, literacy, values, year:y ? Number(y) : d})
  }
  for (const [area,{ countries,partial,from }] of Object.entries(map)) {
    if (!countries.length || new Set(countries).size !== countries.length || !countries.every(c => /^[A-Z]{3}$/.test(c))) throw Error('Bad countries: '+area)
    const series = []
    for (let decade=FIRST; decade<=LAST; decade+=10) {
      if (from && decade<from) continue
      const known = countries.map(c => obs.get(c+decade)).filter(Boolean)
      if (!known.length) continue
      const values = known.flatMap(x => x.values), asOf = Math.min(...known.map(x=>x.year))
      const schools = known.filter(x=>x.school != null).length, reading = known.some(x=>x.literacy != null)
      series.push({decade,low:Math.min(...values),high:Math.max(...values),
        ...(reading ? {basis:schools ? 'mixed' : 'literacy'} : {}),
        ...(asOf < decade ? {asOf} : {}),
        ...(schools && schools < known.length ? {incompleteSchool:true} : {}),
        ...(known.length<countries.length ? {missing:countries.length-known.length} : {})})
    }
    areas[area] = {countries,...(partial ? {partial:true} : {}),...(from ? {from} : {}),series}
  }
  return {decades:[FIRST,LAST],areas}
}

export const render = o => '{\n  "decades": ' + JSON.stringify(o.decades) + ',\n  "areas": {\n' + Object.entries(o.areas).map(([k, a]) => {
  const { series, ...head } = a
  return '    '+JSON.stringify(k)+': { '+Object.entries(head).map(([n,v])=>JSON.stringify(n)+': '+JSON.stringify(v)).join(', ')+', "series": [\n'+series.map(s=>'      '+JSON.stringify(s)).join(',\n')+'\n    ] }'
}).join(',\n') + '\n  }\n}\n'
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, dir] = process.argv.slice(2)
  if (cmd === 'extract') extract(dir)
  const output = render(compile())
  if (cmd === '--check') {
    if (fs.readFileSync(OUT,'utf8') !== output) throw Error('Rebuild modern-access.json')
    console.log('Open extract and regional file agree.')
  } else fs.writeFileSync(OUT,output)
}
