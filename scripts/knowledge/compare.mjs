#!/usr/bin/env node
// Compare the engine before the knowledge model with the one of the working tree, or any two commits, on the same data.
// Prints the tables of docs/audits/KNOWLEDGE_MODEL_REPORT.md in Markdown.
// usage: npm run data:build && npm run knowledge:compare -- [older commit] [newer commit]
import { atlas, count, geometry, known, openEngine, percent, regionsKnown, ROLES, S, strength, table } from './engines.mjs'

const [older = 'origin/main', newer] = process.argv.slice(2)
// Use 'default' as second argument to audit the UI with the opt-in switch off.
const right=await openEngine(newer==='default'?undefined:newer)
if (newer==='default') {
  const base=right.context
  right.context=claims=>({...base(claims),classic:true})
  right.ctx=right.context(atlas.claims)
  right.name='default'
}
const engines = [await openEngine(older),right], tests = newer && newer!=='default' ? await openEngine() : right
const names = engines.map(e => e.name)
const { SPOTS, PLACES, featureOf, regionsOf } = await tests.use('/tests/fixtures/atlas-world.ts')
const { CASES, ROLE } = await tests.use('/tests/fixtures/history-cases.ts')
console.log(`# ${names[0]} and ${names[1]} compared\n\nMade by scripts/knowledge/compare.mjs.`)

// ── 1. The historical cases of the tests, judged by strength only: the older engine has other names for its reasons ──
const inside = (o, targets) => known(o).filter(([id]) => regionsOf(id).some(r => targets.includes(r)))
function verdict(engine, [place, years, roles, targets, expected]) {
  const wanted = typeof targets === 'string' ? targets.split(' ') : targets, want = expected.split(' ')[0], wrong = new Set()
  for (const year of years) for (const r of roles) {
    const o = engine.observe(PLACES[place], year, ROLE[r])
    if (want === 'no') { if (inside(o, wanted).length) wrong.add('invented') }
    else for (const t of wanted) { const got = strength(o?.resolution.features.get(featureOf(t))); if (got !== want) wrong.add(got === 'no' ? 'missing' : 'strength') }
  }
  return wrong
}
console.log('\n## Development cases (original targets, not independent validation)')
const judged = CASES.map(([title, rows]) => [title, engines.map(e => rows.map(r => verdict(e, r)))])
const passed = list => list.filter(w => !w.size).length, sum = pick => judged.reduce((n, [, both]) => n + pick(both), 0)
table(['Group', 'Cases', ...names], [...judged.map(([title, both]) => [title, both[0].length, ...both.map(passed)]), ['**All**', ...[b => b[0].length, b => passed(b[0]), b => passed(b[1])].map(f => `**${sum(f)}**`)]])
table(['What was wrong (a case can have several faults)', ...names], [['knows what the case rules out', 'invented'], ['does not know what the case expects', 'missing'], ['knows it with another strength', 'strength']]
  .map(([text, kind]) => [text, ...[0, 1].map(i => sum(b => b[i].filter(w => w.has(kind)).length))]))

// ── 2. Documents hidden from the engines: how much of the record can each of them work out from its general rules? ──
const POSITIVE = new Set(['visited', 'reliable', 'indirect_report', 'mentioned'])
const READERS = { community_accessible: ROLES, profession_accessible: ['merchant', 'official', 'scholar'], collective_tradition: ['official', 'scholar'] }
const societies = new Map()
for (const z of S.zones) for (const p of new Set([z.documentedPerspectiveId, ...Object.values(z.roleDocumented ?? {})])) if (p) societies.set(p, [...(societies.get(p) ?? []), z])
const placed = new Set(geometry.features.map(f => String(f.id ?? f.properties?.id)))
const questions = new Map()
for (const c of atlas.claims) if (c.evidenceBasis === 'direct_evidence' && ['passage_supports', 'expert_reviewed'].includes(c.verification.level) && READERS[c.attribution] && placed.has(c.featureId)) for (const zone of societies.get(c.perspectiveId) ?? []) {
  const regions = regionsOf(c.featureId)
  if (c.evidenceYear < zone.from || c.evidenceYear > zone.to || !regions.length || regions.some(r => zone.areaIds.includes(r))) continue
  const kind = POSITIVE.has(c.knowledgeType) ? 'known' : c.knowledgeType === 'documented_unknown' ? 'unknown' : null
  if (kind) questions.set([zone.id, c.evidenceYear, kind, regions.join()].join('|'), { zone, year: c.evidenceYear, kind, regions, perspective: c.perspectiveId, featureId: c.featureId, roles: READERS[c.attribution] })
}
const recorded = (perspective, year) => new Set(atlas.claims.filter(c => c.perspectiveId === perspective && c.evidenceBasis === 'direct_evidence' && ['passage_supports', 'expert_reviewed'].includes(c.verification.level) && POSITIVE.has(c.knowledgeType) && c.evidenceYear <= year && placed.has(c.featureId)).flatMap(c => regionsOf(c.featureId)))
const RANK = ['no', 'hypothetical', 'probable']
const hidden = engines.map(engine => {
  const ctx = engine.context([]), out = { found: 0, probable: 0, denied: 0, shown: 0, confirmed: 0, asked: 0 }
  for (const q of questions.values()) {
    const people = q.roles.map(r => engine.ofSociety(ctx, q.zone, q.year, r)), features = [...q.regions.map(r => 'area-' + r), q.featureId]
    const best = Math.max(...people.flatMap(o => features.map(f => RANK.indexOf(strength(o.resolution.features.get(f))))))
    if (q.kind === 'unknown') { if (best) out.denied++; continue }
    const shown = new Set(people.flatMap(regionsKnown)), record = recorded(q.perspective, q.year)
    out.asked++; out.found += best > 0; out.probable += best === 2; out.shown += shown.size; out.confirmed += [...shown].filter(r => record.has(r)).length
  }
  return out
})
console.log('\n## Hidden claims, checked direct evidence (other authored data remain)')
console.log(`\nBoth engines with the claim table hidden, asked about ${hidden[0].asked} regions of which a record of the same society and year exists.`)
table(['', ...names], [
  ['documented regions the engine arrives at', ...hidden.map(h => `${h.found} (${percent(h.found, h.asked)})`)], ['of these "probable"', ...hidden.map(h => h.probable)],
  ['regions beyond home it shows in the same situations, on average', ...hidden.map(h => (h.shown / h.asked).toFixed(1))],
  ['of these confirmed by any record of the society up to that year', ...hidden.map(h => percent(h.confirmed, h.shown))],
  ['negative questions available', ...hidden.map(() => questions.size - hidden[0].asked)],
  ['regions it shows although the record says that they were unknown', ...hidden.map(h => h.denied)]])

// ── 3. Year by year in 34 places: what disappears, and how? ──
const YEARLY = { Rome: 0, Athens: 0, Constantinople: 0, Cairo: 0, Baghdad: 0, Beijing: 0, Luoyang: 0, Hangzhou: 0, Samarkand: 0, London: 0, Paris: 0, Seville: 0, Iceland: 0, Greenland: 0, Moscow: 0, Kyiv: 0, Seoul: 0, Sendai: 0, Delhi: 0, Calicut: 0, Malacca: 0, Kilwa: 0, Timbuktu: 0, Kongo: 0, Cusco: 0, Tenochtitlan: 0, Hispaniola: 0, Cahokia: 0, Philadelphia: 0, Hawaii: 0, Tahiti: 0, Aotearoa: 0, 'Arnhem Land': 0, Sydney: 0 }
const before = y => (y === 1 ? -1 : y - 1)
const FADING = new Set(['memory', 'record'])
const schedule = Object.keys(YEARLY).flatMap(place => ROLES.map(role => ({
  place, role, years: new Set(engines.flatMap(e => e.changeYears(PLACES[place], role))),
})))
// Set WTTE_LOSSES=1 to audit every strong disappearance at the transition where it happens.
const gone = engines.map(engine => {
  const out = { total: 0, allFirm: 0, steps: 0, changed: 0, faded: 0, sudden: 0, probable: 0, regional: 0 }
  for (const { place, role, years } of schedule) for (const year of years) {
    const o = engine.observe(PLACES[place], year, role), p = engine.observe(PLACES[place], before(year), role)
    if (!o || !p) continue
    out.steps++
    const lost = known(p).filter(([id]) => !o.resolution.features.has(id))
    if (lost.length) out.changed++
    for (const [id, f] of lost) {
      out.total++
      const firm = ['documented', 'probable'].includes(strength(f))
      if (firm) {
        out.allFirm++
        if (process.env.WTTE_LOSSES === '1') console.error([engine.name,place,year,role,p.zone.id,o.zone.id,id,strength(f),f.primary.claim.recon?.ring ?? 'claim'].join(','))
      }
      if (year === 1801) out.regional++
      else if (f.status === 'reconstructed' && f.tier === 'hypothetical' && FADING.has(f.primary.claim.recon.ring)) out.faded++
      else { out.sudden++; if (firm) out.probable++ }
    }
  }
  return out
})
console.log(`\n## What disappears\n\nUnion of the two sets of change years, for five occupations in ${Object.keys(YEARLY).length} places.`)
table(['', ...names], [['steps in time compared', 'steps'], ['steps in which something disappears', 'changed'], ['ALL entries lost, including fading and 1801', 'total'], ['of ALL losses, documented or probable before', 'allFirm'], ['entries that end after a period of fading memory or an old record', 'faded'], ['other losses excluding fading and 1801', 'sudden'],
  ['of these documented or probable the year before', 'probable'], ['entries that end in 1801, where the atlas changes to regional models', 'regional']].map(([text, key]) => [text, ...gone.map(g => count(g[key]))]))

// ── 4. How much people know ──
console.log('\n## How many other regions people know\n\nOne place in each of the 95 regions: median, 90th percentile and maximum of 95.')
const at = (list, q) => list[Math.min(list.length - 1, Math.floor(list.length * q))]
const ERAS = [['before 1500', [-2500, -1000, -300, 100, 600, 1000, 1300, 1491]], ['1500–1800', [1550, 1700, 1790]], ['since 1801', [1850, 1900, 1950, 2000, 2026]]]
let asked = 0
const spent = engines.map(() => 0)
const sizes = engines.map((engine, i) => ERAS.map(([, years]) => ROLES.map(role => {
  const n = [], t = performance.now()
  for (const pos of SPOTS.values()) for (const year of years) { const o = engine.observe(pos, year, role); if (o) n.push(regionsKnown(o).length); if (!i) asked++ }
  spent[i] += performance.now() - t
  return n.sort((a, b) => a - b)
})))
table(['Period', 'Occupation', ...names], ERAS.flatMap(([era], e) => ROLES.map((role, r) => [era, role, ...sizes.map(s => [.5, .9, 1].map(q => at(s[e][r], q)).join(' / '))])))

// ── 5. The mode that shows documented knowledge only must not depend on the model ──
const signature = o => (o ? [...known(o).map(([id, f]) => [id, f.status, f.cls, f.primary.claim.id].join(':')), 'from ' + o.documentedFrom, 'withheld ' + [...o.withheldIds].sort(), 'personal ' + [...o.individualIds].sort()].sort().join('|') : '')
let strict = 0
const differ = new Map()
for (const pos of [...SPOTS.values(), ...Object.values(PLACES)]) for (const year of ERAS.flatMap(([, y]) => y)) for (const role of ROLES) {
  const [a, b] = engines.map(e => e.observe(pos, year, role, { evidence: 'attested' }))
  strict++
  if (signature(a) !== signature(b)) differ.set((a ?? b).zone.id, (differ.get((a ?? b).zone.id) ?? 0) + 1)
}
console.log(`\n## "Documented only"\n\n${count(strict)} people compared, ${[...differ.values()].reduce((a, b) => a + b, 0)} differences${differ.size ? ` (${[...differ].map(([z, n]) => `${z} ${n}`).join(', ')})` : ''}.`)

console.log(`\n## Speed\n`)
console.log(engines.map((e, i) => `${e.name}: ${(spent[i] / asked).toFixed(2)} ms per person`).join(', ') + `, ${count(asked)} people each.`)
for (const e of new Set([...engines, tests])) await e.close()
