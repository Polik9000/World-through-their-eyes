// Schooling, literacy and radio by region and decade: the evidence behind the modern part of the knowledge model.
//
//   node scripts/knowledge/modern-access.mjs extract <dir>   rebuild data/knowledge/modern-countries.csv from the three downloads below
//   node scripts/knowledge/modern-access.mjs                 rebuild data/knowledge/modern-access.json from the committed extract
//   node scripts/knowledge/modern-access.mjs --check         fail when the two do not agree
//
// The downloads (retrieved 2026-12-23) are not committed. Only the rows the model uses are, as whole decades:
//   schooling.csv  https://ourworldindata.org/grapher/population-having-attained-at-least-basic-education-by-region.csv
//                  share of people aged 15–64 with some formal education, 1870–2020 (Lee & Lee 2016, Barro & Lee 2015)
//   literacy.csv   https://ourworldindata.org/grapher/cross-country-literacy-rates.csv
//                  adult literacy (UNESCO 1953, 1957 and 2026; Buringh & van Zanden 2009; van Zanden et al. 2014)
//   radio.csv      https://data.nber.org/data-appendix/w15319/FinalCHAT_72909.csv
//                  radio receivers and population (Comin & Hobijn 2009)
// Terms of use are listed in docs/LICENSING.md.
// The Soviet republics are missing from these tables before 1990. Their literacy comes from data/knowledge/soviet-literacy.csv, typed in from the census table in
// Narodnoe obrazovanie, nauka i kul'tura v SSSR (Moscow 1971), pp. 21-22. It counts people aged 9-49 only and is an official figure.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'knowledge')
const EXTRACT = path.join(DATA, 'modern-countries.csv'), OUT = path.join(DATA, 'modern-access.json'), SOVIET = path.join(DATA, 'soviet-literacy.csv')
const FIRST = 1800, LAST = 2020, decades = Array.from({ length: (LAST - FIRST) / 10 + 1 }, (_, i) => FIRST + i * 10)
/** Schooling and radio speak for ten more years. The last literacy figure is kept until a newer one appears: literacy rarely falls, so an old figure errs on the low side. */
const FRESH = 10
/** The historical literacy estimates jump from 1750 to 1900. The year 1750 is kept as the starting point for the first half of the 19th century. */
const EARLY = 1750

const CHAT_NAMES = {
  AFG: 'Afghanistan', AGO: 'Angola', ALB: 'Albania', ARG: 'Argentina', ARM: 'Armenia', AUS: 'Australia', AUT: 'Austria', AZE: 'Azerbaijan', BEL: 'Belgium', BEN: 'Benin', BGD: 'Bangladesh', BGR: 'Bulgaria', BLR: 'Belarus', BLZ: 'Belize', BOL: 'Bolivia', BRA: 'Brazil',
  CAF: 'Central African Republic', CAN: 'Canada', CHE: 'Switzerland', CHL: 'Chile', CHN: 'China', CIV: 'Ivory Coast', CMR: 'Cameroon', COD: 'Democratic Republic of the Congo', COL: 'Colombia', CRI: 'Costa Rica', CUB: 'Cuba', CZE: 'Czech Republic', DEU: 'Germany', DNK: 'Denmark', DOM: 'Dominican Republic', DZA: 'Algeria',
  ECU: 'Ecuador', EGY: 'Egypt', ESP: 'Spain', ETH: 'Ethiopia', FIN: 'Finland', FRA: 'France', GBR: 'United Kingdom', GEO: 'Georgia', GHA: 'Ghana', GMB: 'Gambia', GRC: 'Greece', GTM: 'Guatemala', GUY: 'Guyana', HND: 'Honduras', HTI: 'Haiti', HUN: 'Hungary',
  IDN: 'Indonesia', IND: 'India', IRL: 'Ireland', IRN: 'Iran', IRQ: 'Iraq', ISL: 'Iceland', ITA: 'Italy', JOR: 'Jordan', JPN: 'Japan', KAZ: 'Kazakhstan', KEN: 'Kenya', KHM: 'Cambodia', KOR: 'South Korea', KWT: 'Kuwait', LAO: 'Laos', LBR: 'Liberia', LBY: 'Libya', LKA: 'Sri Lanka', LSO: 'Lesotho',
  MAR: 'Morocco', MDG: 'Madagascar', MEX: 'Mexico', MLI: 'Mali', MMR: 'Burma', MNG: 'Mongolia', MOZ: 'Mozambique', MWI: 'Malawi', MYS: 'Malaysia', NER: 'Niger', NGA: 'Nigeria', NIC: 'Nicaragua', NLD: 'Netherlands', NOR: 'Norway', NPL: 'Nepal', NZL: 'New Zealand', OMN: 'Oman',
  PAK: 'Pakistan', PAN: 'Panama', PER: 'Peru', PHL: 'Philippines', PNG: 'Papua New Guinea', POL: 'Poland', PRT: 'Portugal', PRY: 'Paraguay', ROU: 'Romania', RUS: 'Russia', SAU: 'Saudi Arabia', SDN: 'Sudan', SEN: 'Senegal', SLE: 'Sierra Leone', SLV: 'El Salvador', SOM: 'Somalia', SRB: 'Serbia', SWE: 'Sweden', SWZ: 'Swaziland', SYR: 'Syria',
  TCD: 'Chad', TGO: 'Togo', THA: 'Thailand', TJK: 'Tajikistan', TKM: 'Turkmenistan', TUN: 'Tunisia', TUR: 'Turkey', TZA: 'Tanzania', UGA: 'Uganda', UKR: 'Ukraine', URY: 'Uruguay', USA: 'United States', UZB: 'Uzbekistan', VEN: 'Venezuala', VNM: 'Vietnam', YEM: 'Yemen', ZAF: 'South Africa', ZMB: 'Zambia', ZWE: 'Zimbabwe',
}
const cells = line => { const out = []; let s = '', q = false; for (const c of line) { if (c === '"') q = !q; else if (c === ',' && !q) { out.push(s); s = '' } else s += c } out.push(s); return out }
const table = file => { const [head, ...rows] = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/).map(cells); return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]]))) }
const readMap = () => JSON.parse(fs.readFileSync(path.join(DATA, 'area-countries.json'), 'utf8'))
const codesOf = map => [...new Set(Object.values(map).flatMap(a => [...a.countries, ...(a.proxy ?? [])]))].sort()

/** Whole decades only: the observation of that year, else the nearest one of the years 1–9 of the decade before it. */
function extract(dir) {
  const codes = codesOf(readMap()), series = { schooling: new Map(), literacy: new Map(), radio: new Map() }
  const add = (kind, code, year, value) => { if (Number.isFinite(value) && Number.isInteger(year)) { const m = series[kind]; if (!m.has(code)) m.set(code, []); m.get(code).push([year, value]) } }
  for (const r of table(path.join(dir, 'schooling.csv'))) add('schooling', r.Code, Number(r.Year), parseFloat(r['Share of population with some formal education']))
  for (const r of table(path.join(dir, 'literacy.csv'))) add('literacy', r.Code, Number(r.Year), parseFloat(r['Literacy rate']))
  for (const { country, ...years } of table(SOVIET)) for (const [y, v] of Object.entries(years)) add('literacy', country, Number(y), parseFloat(v))
  const byName = new Map(Object.entries(CHAT_NAMES).map(([c, n]) => [n, c]))
  for (const r of table(path.join(dir, 'radio.csv'))) { const code = byName.get(r.country_name), pop = parseFloat(r.xlpopulation), n = parseFloat(r.radio); if (code && pop > 0 && n > 0) add('radio', code, Number(r.year), 100 * n / pop) }
  const lines = ['country,decade,schooling,literacy,radio']
  for (const code of codes) for (const d of [EARLY, ...decades]) {
    const pick = kind => { const obs = (series[kind].get(code) ?? []).filter(([y]) => y <= d && y > d - 10).sort((a, b) => b[0] - a[0])[0]; return obs ? String(Math.round(obs[1] * 10) / 10) : '' }
    const row = [pick('schooling'), pick('literacy'), pick('radio')]
    if (row.some(Boolean)) lines.push([code, d, ...row].join(','))
  }
  fs.writeFileSync(EXTRACT, lines.join('\n') + '\n')
  return lines.length - 1
}

/** Lowest and highest national value per region and decade. A region without any observation has no entry: the model then says that evidence is missing. */
export function compile(csv = fs.readFileSync(EXTRACT, 'utf8'), map = readMap()) {
  const [, ...rows] = csv.trim().split('\n').map(l => l.split(','))
  const obs = new Map(rows.map(([c, d, s, l, r]) => [`${c}:${d}`, { schooling: s === '' ? null : Number(s), literacy: l === '' ? null : Number(l), radio: r === '' ? null : Number(r) }]))
  /** Latest observation up to the decade: [value, decade observed]. */
  const latest = (code, d, kind, span = Infinity) => { for (const y of [...decades.filter(y => y <= d).reverse(), EARLY]) { if (d - y > span) break; const v = obs.get(`${code}:${y}`)?.[kind]; if (v != null) return [v, y] } return null }
  /** Fresh schooling first, together with fresh literacy when both exist. Old literacy only stands in where there is no schooling figure. */
  const nation = (code, d) => {
    const s = latest(code, d, 'schooling', FRESH), l = latest(code, d, 'literacy'), r = latest(code, d, 'radio', FRESH)
    if (!s && !l) return null
    const used = s ? [s, ...(l && d - l[1] <= FRESH ? [l] : [])] : [l]
    return { low: Math.min(...used.map(x => x[0])), high: Math.max(...used.map(x => x[0])), asOf: Math.min(...used.map(x => x[1])), school: !!s, radio: r?.[0] ?? null }
  }
  const areas = {}
  for (const [area, { countries, proxy, partial, from }] of Object.entries(map)) {
    const series = []
    // A country's figures say nothing about a region before it belonged to that country and its schools.
    for (const d of decades) {
      if (from && d < from) continue
      const read = list => list.map(c => nation(c, d)).filter(Boolean)
      let known = read(countries), borrowed = false
      if (!known.length && proxy) { known = read(proxy); borrowed = known.length > 0 }
      if (!known.length) continue
      // Weakest country for the cautious reading, strongest for the possible one.
      const radios = known.map(x => x.radio).filter(x => x != null), radio = radios.length === known.length ? Math.min(...radios) : null, radioHigh = radios.length ? Math.max(...radios) : null
      const schools = known.filter(x => x.school).length
      const asOf = Math.min(...known.map(x => x.asOf))
      series.push({ decade: d, low: Math.min(...known.map(x => x.low)), high: Math.max(...known.map(x => x.high)), ...(radio != null ? { radio } : {}), ...(radioHigh != null && radioHigh !== radio ? { radioHigh } : {}),
        ...(schools < known.length ? { basis: schools ? 'mixed' : 'literacy' } : {}),
        ...(d - asOf > FRESH ? { asOf } : {}), ...(known.length < countries.length && !borrowed ? { missing: countries.length - known.length } : {}), ...(borrowed ? { borrowed: true } : {}) })
    }
    areas[area] = { countries, ...(proxy ? { proxy } : {}), ...(partial ? { partial: true } : {}), ...(from ? { from } : {}), series }
  }
  return { decades: [FIRST, LAST], areas }
}
export const render = o => '{\n  "decades": ' + JSON.stringify(o.decades) + ',\n  "areas": {\n' + Object.entries(o.areas).map(([k, a]) => {
  const { series, ...head } = a
  return `    ${JSON.stringify(k)}: { ${Object.entries(head).map(([n, v]) => `${JSON.stringify(n)}: ${JSON.stringify(v)}`).join(', ')}, "series": [\n${series.map(s => '      ' + JSON.stringify(s)).join(',\n')}\n    ] }`
}).join(',\n') + '\n  }\n}\n'

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, dir] = process.argv.slice(2)
  if (cmd === 'extract') { if (!dir) throw Error('extract needs the directory with schooling.csv, literacy.csv and radio.csv'); console.log(`${extract(dir)} country decades extracted`) }
  const text = render(compile())
  if (cmd === '--check') { if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('data/knowledge/modern-access.json does not match modern-countries.csv. Run node scripts/knowledge/modern-access.mjs'); process.exit(1) } console.log('modern access data are up to date') }
  else { fs.writeFileSync(OUT, text); console.log(`wrote ${path.relative(process.cwd(), OUT)}`) }
}
