#!/usr/bin/env node
// How much do the results depend on the assumptions of the knowledge model? Every parameter of data/knowledge/parameters.json is moved to both ends of its
// plausible range, first alone and then all together. Prints the tables of docs/audits/KNOWLEDGE_MODEL_REPORT.md in Markdown.
// usage: npm run data:build && npm run knowledge:sensitivity   (about three minutes)
import { count, known, openEngine, percent, regionsKnown, ROLES, strength, table } from './engines.mjs'

const engine = await openEngine()
const { MODEL, PARAMETERS, paramsWith } = await engine.use('/src/lib/knowledge/model.ts')
const { SPOTS, PLACES, featureOf, regionsOf } = await engine.use('/tests/fixtures/atlas-world.ts')
const { CASES, ROLE } = await engine.use('/tests/fixtures/history-cases.ts')
const ERAS = [['before 1500', [-2500, -1000, -300, 100, 600, 1000, 1300, 1450]], ['1500–1800', [1550, 1650, 1790]], ['since 1801', [1850, 1900, 1950, 2000]]]
const spots = [...SPOTS.values(), ...Object.values(PLACES)]
const people = ERAS.flatMap(([era, years]) => spots.flatMap(pos => years.flatMap(year => ROLES.map(role => ({ era, pos, year, role })))))

/** Estimates only. Documented knowledge does not depend on any parameter. */
function answers(model) {
  const ctx = { ...engine.ctx, model }
  return people.map(({ pos, year, role }) => {
    const o = engine.observe(pos, year, role, { ctx })
    return { list: new Map(known(o).filter(([, f]) => f.status === 'reconstructed').map(([id, f]) => [id, f.tier])), size: o ? regionsKnown(o).length : null }
  })
}
const basis = answers(MODEL)
/** Shares of the estimates of the published model: gone, new, and the same with another strength. */
function changes(other) {
  const out = Object.fromEntries(ERAS.map(([era]) => [era, { all: 0, gone: 0, added: 0, tier: 0 }]))
  people.forEach(({ era }, i) => {
    const a = basis[i].list, b = other[i].list, n = out[era]
    n.all += a.size
    for (const [id, tier] of a) if (!b.has(id)) n.gone++; else if (b.get(id) !== tier) n.tier++
    for (const id of b.keys()) if (!a.has(id)) n.added++
  })
  return out
}
// Compare the actual answers at the default parameters, not the old calibration labels.
const queries = CASES.flatMap(([title, rows]) => rows.map(([place, years, roles, targets, expected, why]) => {
  const wanted = typeof targets === 'string' ? targets.split(' ') : targets, denied = expected === 'no'
  const signature = ctx => JSON.stringify(years.flatMap(year => [...roles].map(r => {
    const o = engine.observe(PLACES[place], year, ROLE[r], { ctx })
    return denied ? known(o).filter(([id]) => regionsOf(id).some(q => wanted.includes(q))).map(([id,f]) => [id, strength(f)]).sort()
      : wanted.map(t => strength(o?.resolution.features.get(featureOf(t))))
  })))
  return { title, denied, text: `${place} ${years.join(', ')}: ${why}`, signature, original: signature(engine.ctx) }
}))
function broken(model) {
  const ctx = { ...engine.ctx, model }
  return queries.filter(q => q.signature(ctx) !== q.original)
}
const show = v => (typeof v === 'object' ? Object.entries(v).map(([role, pair]) => `${role} ${pair.join('/')}`).join(', ') : v)
const cell = n => `−${percent(n.gone, n.all)} +${percent(n.added, n.all)} ±${percent(n.tier, n.all)}`

const single = Object.keys(PARAMETERS).flatMap(name => ['low', 'high'].map(side => ({ name, side, model: { ...MODEL, params: paramsWith(name, side) } })))
for (const v of single) { v.changes = changes(answers(v.model)); v.broken = broken(v.model); v.net = Object.values(v.changes).reduce((n, c) => n + c.added - c.gone, 0) }
/** All parameters at once, each at the end that gives people less or more. */
const extreme = more => {
  const sides = Object.keys(PARAMETERS).map(name => single.filter(v => v.name === name).sort((a, b) => (more ? b.net - a.net : a.net - b.net))[0])
  const model = { ...MODEL, params: Object.assign({}, ...sides.map(v => ({ [v.name]: v.model.params[v.name] }))) }, list = answers(model)
  return { model, list, changes: changes(list), broken: broken(model) }
}
const less = extreme(false), more = extreme(true)

const cases = CASES.reduce((n, [, rows]) => n + rows.length, 0), all = ERAS.map(([era]) => basis.reduce((n, a, i) => n + (people[i].era === era ? a.list.size : 0), 0))
console.log(`# Sensitivity of the knowledge model\n\nMade by scripts/knowledge/sensitivity.mjs.\n`)
console.log(`Estimates of the published model for five occupations in ${spots.length} places, one in each region and ${spots.length - SPOTS.size} well-known ones: ${ERAS.map(([era], i) => `${count(all[i])} ${era}`).join(', ')}.`)
console.log('−: estimates that disappear, +: new ones, ±: estimates that stay with another strength, all as a share of the published ones.')
table(['Parameter', 'published', 'changed to', ...ERAS.map(([era]) => era), `cases of ${cases} that change`], [
  ...single.map(v => [PARAMETERS[v.name].name.en, show(PARAMETERS[v.name].value), show(PARAMETERS[v.name][v.side]), ...ERAS.map(([era]) => cell(v.changes[era])), v.broken.length]),
  ['**all, people know less**', '', '', ...ERAS.map(([era]) => cell(less.changes[era])), less.broken.length], ['**all, people know more**', '', '', ...ERAS.map(([era]) => cell(more.changes[era])), more.broken.length]])

console.log('\n## Regions beyond home, median and 90th percentile')
const spread = (list, era, role) => { const n = list.filter((a, i) => a.size != null && people[i].era === era && people[i].role === role).map(a => a.size).sort((a, b) => a - b); return `${n[n.length >> 1]} / ${n[Math.floor(n.length * .9)]}` }
table(['Period', 'Occupation', 'people know less', 'published', 'people know more'], ERAS.flatMap(([era]) => ROLES.map(role => [era, role, ...[less.list, basis, more.list].map(l => spread(l, era, role))])))

console.log('\n## Cases that depend on a parameter\n')
const by = new Map()
for (const v of [...single, { name: 'all', side: 'less', broken: less.broken }, { name: 'all', side: 'more', broken: more.broken }]) for (const c of v.broken) {
  const line = `${c.title} · ${c.text}${c.denied ? ' (expected: nothing)' : ''}`
  by.set(line, [...(by.get(line) ?? []), `${v.name} ${v.side}`])
}
for (const [line, names] of by) console.log(`- ${line}: ${names.join(', ')}`)
await engine.close()
