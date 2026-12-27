// ITU via World Bank WDI, IT.NET.USER.ZS (CC BY 4.0). See docs/LICENSING.md.
// Download https://api.worldbank.org/v2/country/all/indicator/IT.NET.USER.ZS?format=json&per_page=30000
// node scripts/knowledge/internet.mjs response.json > data/knowledge/internet.json
import { readFileSync } from 'node:fs'
const [meta, rows] = JSON.parse(readFileSync(process.argv[2]))
if (meta.pages !== 1 || meta.total !== rows.length || rows.some(r => r.indicator.id !== 'IT.NET.USER.ZS')) throw Error('Wrong or incomplete response')
const codes = new Set(Object.values(JSON.parse(readFileSync('data/knowledge/area-countries.json'))).flatMap(a=>a.countries))
const data = Object.fromEntries([...codes].sort().map(c=>[c,{}]))
for (const {countryiso3code:code,date,value} of rows) {
  if (!codes.has(code) || +date < 2000 || +date > 2025 || value == null) continue
  if (!(Number.isFinite(value) && value>=0 && value<=100) || date in data[code]) throw Error('Bad observation '+code+date)
  data[code][date]=Number(value.toFixed(1))
}
console.log('{\n  "release": '+JSON.stringify(meta.lastupdated)+',\n  "series": {\n'+
  Object.entries(data).map(([k,v])=>'    "'+k+'": '+JSON.stringify(v)).join(',\n')+'\n  }\n}')
