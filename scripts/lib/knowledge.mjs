// Checks the data of the knowledge model (data/knowledge). The engine imports the files as they are, so a mistake here would reach the map unnoticed.
// Rules worth stating: every date and transfer needs a source or an explicit reason, nothing crosses a language without a dated translation (maps excepted),
// and a "probable" reading public has to be argued for.
import fs from 'node:fs'
import path from 'node:path'
import { compile, render } from '../knowledge/modern-access.mjs'
import { ROOT } from './data.mjs'

const FILES = { statBands: 'stat-bands', statShapes: 'stat-shapes', statSeries: 'stat-series', exposure: 'global-school', internet: 'internet', audiences: 'audiences', parameters: 'parameters', legs: 'legs', apart: 'apart', hubs: 'hubs', lineages: 'lineages', communities: 'communities', carriers: 'carriers', losses: 'losses', access: 'modern-access', countries: 'area-countries', sources: 'sources' }
export function loadKnowledgeRaw(dataDir = path.join(ROOT, 'data')) {
  const read = (name) => fs.readFileSync(path.join(dataDir, 'knowledge', name), 'utf8')
  const modern = (name) => JSON.parse(fs.readFileSync(path.join(dataDir, 'settlement', `modern-${name}.json`), 'utf8'))
  const continuity = JSON.parse(read('continuity.json'))
  const raw = { ...Object.fromEntries(Object.entries(FILES).map(([key, name]) => [key, JSON.parse(read(name + '.json'))])), csv: read('access-open.csv'), horizons: modern('horizons').map((h) => h.id), modernSources: modern('sources') }
  for (const id of Object.keys(continuity.sources)) if (id in raw.sources) throw Error('Duplicate continuity source ' + id)
  return { ...raw, origins: continuity.origins, hubs: [...raw.hubs, ...continuity.hubs], sources: { ...raw.sources, ...continuity.sources } }
}

const ROLES = ['commoner', 'merchant', 'traveller', 'official', 'scholar'], TIERS = ['probable', 'hypothetical'], CONTACTS = ['attested', 'probable', 'hypothetical']
const EVENTS = ['written', 'copied', 'read', 'translated', 'printed', 'edition', 'told'], ENDS = ['lost', 'unreadable', 'removed', 'isolated', 'refused'], KINDS = ['same', 'successor', 'mixed', 'replaced']
const POSITIVE = ['visited', 'reliable', 'indirect_report', 'mentioned']
const bilingual = (t) => !!t && ['en', 'cs'].every((k) => typeof t[k] === 'string' && t[k].trim().length > 0)
const isYear = (y) => Number.isInteger(y) && y !== 0 && y >= -3000 && y <= 2026
const slug = (s) => typeof s === 'string' && /^[a-z][a-z0-9-]*$/.test(s)

export function validateKnowledge(raw, S, atlas) {
  const errors = [], warnings = [], usedRefs = new Set()
  const err = (where, what) => errors.push(`knowledge ${where}: ${what}`)
  const areas = new Set(S.areas.map((a) => a.id)), zones = new Map(S.zones.map((z) => [z.id, z])), networks = new Map(S.networks.map((n) => [n.id, n]))
  const horizons = new Set(raw.horizons), features = new Set(atlas.modernGeometry.features.map((f) => String(f.id ?? f.properties?.id)))
  const atlasSources = new Set(atlas.sources.map((s) => s.id)), perspectives = new Set(atlas.perspectives.map((p) => p.id))
  const bibliography = { ...S.bibliography, ...raw.modernSources, ...raw.sources }
  const refs = (where, list, required = false) => {
    if (required && !list?.length) err(where, 'needs a source')
    for (const r of list ?? []) { usedRefs.add(r); if (!bibliography[r]) err(where, `unknown source ${r}`) }
  }
  const meet = (a, b) => a.areaIds.some((x) => b.areaIds.includes(x)) || [0, 1].every((i) => a.bbox[i] <= b.bbox[i + 2] && b.bbox[i] <= a.bbox[i + 2])
  const text = (where, t) => { if (!bilingual(t)) err(where, 'needs English and Czech text') }
  const span = (where, from, to) => {
    for (const y of [from, to]) if (y != null && !isYear(y)) err(where, `invalid year ${y}`)
    if (from != null && to != null && to < from) err(where, `ends before it begins (${from} to ${to})`)
  }
  const roles = (where, r) => { for (const [k, t] of Object.entries(r ?? {})) if (!ROLES.includes(k) || !TIERS.includes(t)) err(where, `unknown role or tier ${k}: ${t}`) }
  const site = (where, s) => { if (s && (!(Math.abs(s.lon) <= 180) || !(Math.abs(s.lat) <= 90) || !(s.radiusKm > 0 && s.radiusKm <= 300) || !bilingual(s.name))) err(where, 'invalid site') }

  for (const [id, s] of Object.entries(raw.sources)) if (!/^kn-[a-z0-9-]+$/.test(id) || !s.title?.trim() || !/^https?:\/\//.test(s.url ?? '')) err(`source ${id}`, 'needs an id kn-…, a title and a link')

  const groups = new Set()
  for (const a of raw.audiences) {
    const w = 'audience ' + a.id, z = zones.get(a.zone)
    if (!slug(a.id) || groups.has(a.id) || !z || !isYear(a.year) || a.year < z.from || a.year > z.to || !ROLES.includes(a.role) ||
      !['context','witness','office'].includes(a.scope) || !a.site || !a.claims?.length ||
      !atlas.perspectives.some(p => p.id === a.perspective && p.type !== 'individual')) err(w,'invalid group')
    groups.add(a.id); site(w,a.site); text(w,a.reason)
    for (const id of a.claims) {
      const c = atlas.claims.find(q => q.id === id)
      if (!c || c.perspectiveId !== a.perspective || !c.citations.some(r => r.sourceId === a.source) ||
        !['passage_supports','expert_reviewed'].includes(c.verification.level) || !POSITIVE.includes(c.knowledgeType) ||
        Math.max(c.firstDocumentedYear,c.evidenceYear ?? -Infinity) > a.year ||
        (a.scope === 'office' && (a.role !== 'official' || c.attribution !== 'collective_tradition' || c.evidenceBasis !== 'direct_evidence' || !c.subgroup)))
        err(w,'ineligible claim ' + id)
    }
  }
  for (const [id, p] of Object.entries(raw.parameters)) {
    const w = `parameter ${id}`
    text(w, p.name); text(w, p.reason); refs(w, p.refs)
    const flat = (v) => (typeof v === 'number' ? [v] : ROLES.flatMap((r) => v?.[r] ?? [NaN])), [lo, mid, hi] = [p.low, p.value, p.high].map(flat)
    if (!mid.every((v, i) => Number.isFinite(v) && lo[i] <= v && v <= hi[i])) err(w, 'the value must lie between low and high')
    if (typeof p.value !== 'number') for (const v of [p.low, p.value, p.high]) for (const r of ROLES) if (!(v[r]?.[0] <= v[r]?.[1])) err(w, `${r}: the hypothetical share must not exceed the probable one`)
  }

  for (const [id, n] of networks) {
    const def = raw.legs[id], w = `network ${id}`
    if (!def) { err(w, 'has no legs, so nobody could deal with anybody'); continue }
    const members = new Set([...n.core, ...n.extended].map((m) => m.area)), reached = new Set(), seen = []
    for (const l of def.legs) {
      const lw = `${w}, ${l.a}–${l.b}`
      if (l.a === l.b || !members.has(l.a) || !members.has(l.b)) err(lw, 'must join two different members of the network')
      if (l.scope && (!['route','material','report'].includes(l.scope) || !l.refs?.length)) err(lw, 'limited evidence needs a type and references')
      if (l.contact && !CONTACTS.includes(l.contact)) err(lw, `unknown contact ${l.contact}`)
      span(lw, l.from, l.to); refs(lw, l.refs, l.contact === 'attested'); if (l.note) text(lw, l.note)
      if (!['a-knows-b', 'b-knows-a', 'both'].includes(l.direction)) err(lw, 'needs an explicit direction')
      const phases = id => S.areas.find(a => a.id === id)?.phases ?? []
      const valid = phases(l.a).some(a => phases(l.b).some(b => {
        const bounds = [l, n, a, b, ...[...n.core, ...n.extended].filter(m => [l.a, l.b].includes(m.area))]
        return Math.max(...bounds.map(d => d.from ?? -Infinity)) <= Math.min(...bounds.map(d => d.to ?? Infinity))
      }))
      if (!valid) err(lw, 'no common active year for leg, network, members and settlement')
      const from = l.from ?? -Infinity, to = l.to ?? Infinity
      for (const [dir, key] of [['a-knows-b', l.a + '>' + l.b], ['b-knows-a', l.b + '>' + l.a]]) {
        if (l.direction !== 'both' && l.direction !== dir) continue
        if (seen.some((s) => s.key === key && s.from <= to && from <= s.to)) err(lw, 'is given twice for the same years')
        seen.push({ key, from, to })
      }
      reached.add(l.a); reached.add(l.b)
    }
    for (const u of def.unlinked ?? []) { text(`${w}, ${u.area}`, u.reason); refs(`${w}, ${u.area}`, u.refs); if (!members.has(u.area) || reached.has(u.area)) err(`${w}, ${u.area}`, 'is listed as unlinked but is not, or is no member') }
    for (const m of members) if (!reached.has(m) && !(def.unlinked ?? []).some((u) => u.area === m)) err(`${w}, ${m}`, 'has no leg and no reason why')
    for (const o of def.origins ?? []) if (!members.has(o)) err(w, `origin ${o} is no member`)
  }
  for (const id of Object.keys(raw.legs)) if (!networks.has(id)) err(`network ${id}`, 'does not exist in the settlement data')

  for (const p of raw.apart) {
    const w = `sea between ${p.areas?.join(' and ')}`, [a, b] = p.areas ?? []
    text(w, p.reason); refs(w, p.refs)
    if (p.areas?.length !== 2 || a === b || !areas.has(a) || !areas.has(b)) err(w, 'needs two different known areas')
    if (raw.apart.some((q) => q !== p && q.areas.includes(a) && q.areas.includes(b))) err(w, 'is given twice')
  }

  const hubIds = new Set(S.channels.map((c) => c.id).filter(Boolean))
  for (const [area,steps] of Object.entries(raw.exposure)) {
    const meta = raw.countries[area]
    let last = 1870
    if (!meta || meta.partial || !Array.isArray(steps) || !steps.length) {
      err(area,'invalid early exposure area')
      continue
    }
    for (const step of steps) {
      const [y,band] = Array.isArray(step) ? step : []
      if (!Number.isInteger(y) || y%5 || y<=last || y>1945 || y<(meta.from??1870) ||
          ![0,1,2,3].includes(band) || step.length!==2) err(area,'invalid early exposure step')
      last=y
    }
  }
  for (const [code,polygons] of Object.entries(raw.statShapes)) {
    if (!/^[A-Z]{3}$/.test(code) || !polygons.length || polygons.some(part=>!part.length || part.some(ring=>
      ring.length<4 || String(ring[0])!==String(ring.at(-1)) ||
      ring.some(([x,y])=>!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x)>180 || Math.abs(y)>90))))
      err(code,'invalid statistical footprint')
  }
  for (const [code,steps] of Object.entries(raw.statBands)) {
    if (!raw.statShapes[code] || steps.some(([year,value],i)=> !Number.isInteger(year) || year%5 || year<1875 || year>1945 ||
      ![-1,0,1,2,3].includes(value) || (i && year<=steps[i-1][0]))) err(code,'invalid national exposure schedule')
  }
  for (const [code,rows] of Object.entries(raw.statSeries)) {
    if (!/^[A-Z]{3}$/.test(code) || rows.some(({decade,low,high},i)=> !Number.isInteger(decade) || decade%10 || decade<1950 ||
      decade>2020 || (i && decade<=rows[i-1].decade) || !Number.isFinite(low) || !Number.isFinite(high) ||
      low<0 || high>100 || low>high)) err(code,'invalid national access series')
  }
  for (const h of raw.hubs) {
    const w = `centre ${h.id}`
    if (!slug(h.id) || hubIds.has(h.id)) err(w, 'missing or duplicate id')
    hubIds.add(h.id); text(w, h.name); text(w, h.context); span(w, h.from, h.to); refs(w, h.refs, true); roles(w, h.roles); site(w, h.site)
    if (!Object.keys(h.roles).length || !h.targets?.length) err(w, 'needs roles and targets')
    if (Number(!!h.zones) + Number(!!h.areas) !== 1 || !(h.zones ?? h.areas).length || (h.zones ?? []).some((z) => !zones.has(z)) || (h.areas ?? []).some((a) => !areas.has(a))) err(w, 'needs either known societies or known areas')
    if (h.nameOnly != null && (h.nameOnly !== true || !h.areas?.length || h.site || h.event || h.relay || h.international ||
      !isYear(h.from) || !isYear(h.to) || h.from >= h.to || Object.values(h.roles).some(t => t !== 'hypothetical')))
      err(w, 'a regional name requires a multi-year interval and hypothetical audience, without relay')
    if (h.event != null) {
      if (!['diplomacy','encounter','commemoration','letter','press','cable','broadcast','transport','digital'].includes(h.event)) err(w, 'unknown event mechanism')
      if (!h.site || !isYear(h.from) || !isYear(h.to) || h.international || Object.values(h.roles).some(t => t !== 'hypothetical')) err(w, 'needs a bounded site, dates and hypothetical audience')
    }
    for (const t of h.targets ?? []) if (!areas.has(t) && !(h.event && h.from >= 1801 && horizons.has(t))) err(w, `unknown target ${t}`)
  }

  const L = raw.lineages, linked = new Set()
  const successors = new Set()
  for (const o of raw.origins) {
    const key = o.before + '>' + o.after, w = 'origin transfer ' + key
    const a = zones.get(o.before), b = zones.get(o.after)
    if (!a || !b || a.to + (a.to === -1 ? 2 : 1) !== b.from || !L.links.new_rule.includes(key) || successors.has(o.after))
      err(w, 'needs one consecutive, linked change of government')
    successors.add(o.after)
    if (!o.roles.length || o.roles.some(r => !ROLES.includes(r))) err(w, 'needs named roles')
    if (!o.targets.length || o.targets.some(t => !L.homelands[o.before]?.some(h => h.areas.includes(t) && h.to >= a?.to)))
      err(w, 'needs a homeland still in use at transition')
    refs(w, o.refs, true); text(w, o.reason)
  }
  for (const [cls, c] of Object.entries(L.classes)) { text(`lineage class ${cls}`, c.text); if (!KINDS.includes(c.kind)) err(`lineage class ${cls}`, `unknown kind ${c.kind}`) }
  for (const id of L.newcomers) if (!zones.has(id)) err(`newcomers`, `unknown society ${id}`)
  for (const [cls, pairs] of Object.entries(L.links)) for (const pair of pairs) {
    const w = `lineage ${pair}`, [a, b] = pair.split('>').map((id) => zones.get(id))
    if (!L.classes[cls]) err(w, `unknown class ${cls}`)
    if (!a || !b) { err(w, 'unknown society'); continue }
    if (linked.has(pair)) err(w, 'is given twice')
    linked.add(pair)
    if (L.newcomers.includes(b.id)) err(w, 'newcomers cannot inherit')
    if (a.from >= b.to || (a.from > b.from && a.to >= b.to)) err(w, 'the heir must outlive its forebear')
    if (!meet(a, b)) err(w, 'the two societies never lived in the same place')
  }
  for (const [pair, r] of Object.entries(L.refs ?? {})) { refs(`lineage ${pair}`, r, true); if (!linked.has(pair)) err(`lineage ${pair}`, 'has sources but is not linked') }
  for (const [pair, limit] of Object.entries(L.limits ?? {})) {
    const w = 'transfer ' + pair
    if (!linked.has(pair) || !Array.isArray(limit.roles) || limit.roles.some(r=>!ROLES.includes(r))) err(w, 'invalid pair or role')
    if (limit.roles?.length && !L.refs?.[pair]?.length) err(w, 'restricted transfer needs a source')
    text(w, limit.reason)
  }
  for (const [id, list] of Object.entries(L.homelands)) for (const o of list) {
    const z = zones.get(id), w = `homeland of ${id}`
    if (!z) { err(w, 'unknown society'); continue }
    text(w, o.text); refs(w, o.refs, true); span(w, o.from, o.to)
    if (o.from == null || o.to == null || o.from < z.from || o.to > z.to) err(w, 'the years must lie within those of the society')
    if (!TIERS.includes(o.tier) || (o.commoner && !TIERS.includes(o.commoner))) err(w, 'unknown tier')
    if (!o.areas?.length || o.areas.some((a) => !areas.has(a) || z.areaIds.includes(a))) err(w, 'needs known areas outside the society itself')
  }

  for (const [id, c] of Object.entries(raw.communities)) {
    const w = `community ${id}`
    if (!slug(id)) err(w, 'invalid id')
    text(w, c.name)
    if (!c.members?.length && !c.regional?.length) err(w, 'has no members')
    refs(w, c.refs)
    for (const m of c.members ?? []) {
      const { zone, areas: only, from } = typeof m === 'string' ? { zone: m } : m, z = zones.get(zone)
      if (!z) { err(w, `unknown society ${zone}`); continue }
      for (const a of only ?? []) if (!z.areaIds.includes(a)) err(w, `${zone} does not live in ${a}`)
      if (from != null && (!isYear(from) || from < z.from || from > z.to)) err(w, `${zone} cannot join in ${from}`)
    }
    for (const a of c.regional ?? []) if (!areas.has(a)) err(w, `unknown area ${a}`)
    if (c.regionalFrom != null && (!isYear(c.regionalFrom) || !c.regional?.length)) err(w, 'the starting year of its regions is invalid')
  }

  const carriers = new Set()
  for (const c of raw.carriers) {
    const w = `record ${c.id}`
    if (!slug(c.id) || carriers.has(c.id)) err(w, 'missing or duplicate id')
    carriers.add(c.id); text(w, c.name)
    if (!['text', 'map', 'archive', 'oral', 'ritual'].includes(c.kind)) err(w, `unknown kind ${c.kind}`)
    for (const s of c.sources ?? []) if (!atlasSources.has(s)) err(w, `unknown atlas source ${s}`)
    for (const p of c.perspectives ?? []) if (!perspectives.has(p)) err(w, `unknown perspective ${p}`)
    for (const p of c.places ?? []) if (!areas.has(p) && !horizons.has(p) && !features.has(p)) err(w, `unknown place ${p}`)
    refs(w, c.contentRefs, !!c.places?.length && !!c.sources?.length)
    const claims = c.sources?.length ? atlas.claims.filter((q) => q.evidenceBasis === 'direct_evidence' && ['passage_supports', 'expert_reviewed'].includes(q.verification.level) && POSITIVE.includes(q.knowledgeType) && q.citations.some((r) => c.sources.includes(r.sourceId)) && (!c.perspectives || c.perspectives.includes(q.perspectiveId))) : []
    if (!c.places?.length && !claims.length) err(w, 'shows no place')
    const byId = new Map(c.copies.map((k) => [k.id, k]))
    if (byId.size !== c.copies.length) err(w, 'two copies share an id')
    for (const k of c.copies) {
      const kw = `${w} (${k.id})`, years = k.events.map((e) => e.year), parent = k.parent ? byId.get(k.parent) : null
      if (!raw.communities[k.community]) err(kw, `unknown community ${k.community}`)
      if (!k.lang) err(kw, 'needs a language')
      if (!k.events.length) { err(kw, 'needs a dated event'); continue }
      roles(kw, k.roles); site(kw, k.site)
      if (Object.values(k.roles).includes('probable')) text(`${kw}, reason for a probable reading public`, k.reason)
      k.events.forEach((e, i) => { const ew = `${kw}, ${e.year}`; if (!isYear(e.year) || !EVENTS.includes(e.how) || (i && e.year <= years[i - 1])) err(ew, 'events need a valid year, a known kind and ascending order'); text(ew, e.text); refs(ew, e.refs, !c.sources?.length) })
      if (k.parent && !parent) err(kw, `unknown original ${k.parent}`)
      if (parent) {
        const ancestors = new Set([k.id])
        for (let source = parent; source; source = byId.get(source.parent)) {
          if (ancestors.has(source.id)) { err(kw, 'cyclic chain of copies'); break }
          ancestors.add(source.id)
        }
        // An original may be rediscovered, deciphered or physically moved.
        // Require independent evidence for access after the original's window.
        if (parent.end && parent.end.year <= years[0] && !k.events[0].refs?.length) err(kw, 'recovery after access ended needs its own reference')
        if (parent.events[0].year > years[0]) err(kw, 'is older than its original')
        // Coastlines can be copied without a word being understood. A text cannot.
        const shared = parent.lang.split('/').some((l) => k.lang.split('/').includes(l))
        if (c.kind !== 'map' && !shared && k.events[0].how !== 'translated') err(kw, `changes the language from ${parent.lang} to ${k.lang} without a translation`)
      }
      if (k.end) { text(`${kw}, end`, k.end.text); refs(`${kw}, end`, k.end.refs); if (!ENDS.includes(k.end.kind) || !isYear(k.end.year) || k.end.year < years.at(-1)) err(`${kw}, end`, 'needs a known kind and a year after the last event') }
    }
  }

  const losses = new Set()
  for (const l of raw.losses) {
    const w = `loss ${l.id}`
    if (!slug(l.id) || losses.has(l.id)) err(w, 'missing or duplicate id')
    losses.add(l.id); text(w, l.name); text(w, l.text); refs(w, l.refs, true); span(w, l.from, l.to); site(w, l.site)
    if (!['distorted', 'removed'].includes(l.kind)) err(w, `unknown kind ${l.kind}`)
    if (!l.site && !l.areas?.length) err(w, 'needs a site or areas')
    if (!l.targets?.length) err(w, 'needs targets')
    for (const t of [...l.targets, ...(l.areas ?? [])]) if (!areas.has(t) && !horizons.has(t) && !features.has(t)) err(w, `unknown place ${t}`)
    for (const r of l.roles ?? []) if (!ROLES.includes(r)) err(w, `unknown role ${r}`)
  }

  for (const a of areas) if (!raw.countries[a]) err(`access ${a}`, 'no countries are listed for this area')
  for (const a of Object.keys(raw.countries)) if (!areas.has(a)) err(`access ${a}`, 'unknown area')
  try {
    if (render(compile(raw.csv, raw.countries)) !== render(raw.access)) err('access', 'modern-access.json does not match its sources. Run node scripts/knowledge/modern-access.mjs')
  } catch (error) { err('access', error.message) }

  refs('communications',['kn-stat-map','kn-early-school','kn-global-school','kn-kozenn','kn-internet','kn-relays','kn-site-india'],true)
  const codes = new Set(Object.values(raw.countries).flatMap(a=>a.countries))
  for (const iso of codes) if (!raw.internet.series[iso]) err('internet','missing country '+iso)
  for (const [iso,rows] of Object.entries(raw.internet.series)) {
    if (!codes.has(iso)) err('internet','unknown code '+iso)
    for (const [year,v] of Object.entries(rows)) if (!/^20(0[0-9]|1[0-9]|2[0-5])$/.test(year) || !Number.isFinite(v) || v<0 || v>100) err('internet','invalid observation '+iso+' '+year)
  }
  for (const id of Object.keys(raw.sources)) if (!usedRefs.has(id)) warnings.push(`knowledge source ${id} is not used`)
  return { errors, warnings }
}
