// External coverage probe, deliberately NOT a pass/fail regression gate.
// npm run data:build && npm run knowledge:external -- [commit ...]
import { evidence, controls } from '../../tests/validation/external.mjs'
import { openEngine, table, S } from './engines.mjs'
const args = process.argv.slice(2)
const engines = []
const targets = new Set(S.areas.map(a=>a.id))
function score(engine, [id,lon,lat,years,role,wanted], control) {
  const traces = years.map(year => {
    const o = engine.observe({lon,lat}, year, role)
    if (!o) throw new Error(id + ' has no observer in ' + year)
    const keys = wanted.flatMap(t => [t, ...(targets.has(t) || t.startsWith('horizon-') ? ['area-'+t] : [])])
    return [...new Set(keys)].flatMap(k => {
      const f = o.resolution.features.get(k)
      if (!f || ['documented_unknown','legendary','misconception'].includes(f.primary.claim.knowledgeType)) return []
      return [k+' '+(f.tier || f.status)+' '+(f.primary.claim.recon?.ring ?? '')]
    })
  })
  return { match: traces.every(t => control ? !t.length : !!t.length), details: traces.map(t => t.join(', ') || '—').join(' / ') }
}
try {
  for (const ref of [...args, undefined]) engines.push(await openEngine(ref))
  for (const cases of [evidence, controls]) {
    const control = cases === controls
    const rows = cases.map(row=>engines.map(e=>score(e,row,control)))
    table([control?'Chronology controls':'Coverage probes',...engines.map(e=>e.name)], [
      ...rows.map((results,i)=>[cases[i][0],...results.map(r=>r.details)]),
      [control?'No premature signal':'Region recovered',...engines.map((_,j)=>rows.filter(r=>r[j].match).length+'/'+rows.length)]])
  }
} finally { for (const e of engines) await e.close() }
