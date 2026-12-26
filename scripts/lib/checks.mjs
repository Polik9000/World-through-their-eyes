// Dataset validation: structure (JSON Schema), references, citations, chronology, geometry, duplicates.
// Returns { errors, warnings } so callers can fail on errors and merely report warnings.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import Ajv from 'ajv'
import { ROOT } from './data.mjs'

const continents = new Set(JSON.parse(fs.readFileSync(path.join(ROOT,'data/settlement/modern-horizons.json'),'utf8')).map(h=>h.id))
const schemaDir = path.join(ROOT, 'schema')
const schemas = Object.fromEntries(
  fs.readdirSync(schemaDir).filter((f) => f.endsWith('.schema.json')).map((f) => [f.replace('.schema.json', ''), JSON.parse(fs.readFileSync(path.join(schemaDir, f), 'utf8'))]),
)
const ajv = new Ajv({ allErrors: true, strict: false })
const validators = Object.fromEntries(Object.entries(schemas).map(([k, s]) => [k, ajv.compile(s)]))

const MODERN_NAMES = ['United States', 'Germany', 'France', 'Italy', 'Spain', 'Russia', 'Mexico', 'Brazil', 'Türkiye', 'Turkey', 'Israel', 'Pakistan', 'Indonesia']
const KIND_FOR_EVIDENCE = {
  primary_source: ['primary_text'], contemporary_map: ['contemporary_map'], secondary_academic: ['secondary_academic'], archaeological_evidence: ['archaeological_report'],
}
// The start of a claim is its first documented year. Earliest/latest possible bounds are uncertainty ranges, never the start.
const RANK_START = (c) => c.firstDocumentedYear

function lonLatOk(c) { return Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90 }
function walkCoords(coords, fn) { if (typeof coords[0] === 'number') fn(coords); else coords.forEach((c) => walkCoords(c, fn)) }
function checkRings(geom, where, err) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : null
  if (!polys) return
  for (const poly of polys) for (const ring of poly) {
    if (ring.length < 4) err(`${where}: ring with fewer than 4 positions`)
    else { const a = ring[0], b = ring[ring.length - 1]; if (a[0] !== b[0] || a[1] !== b[1]) err(`${where}: ring is not closed`) }
  }
}

/** Canonical JSON, identical to canon() in scripts/build_geometry.py, so a committed geometry file can be checked against its source specs without Natural Earth. */
export const canon = (x) => Array.isArray(x) ? '[' + x.map(canon).join(',') + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().map((k) => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}' : JSON.stringify(x)
export const specHash = (features) => crypto.createHash('sha256').update(canon(features.map((f) => ({ id: f.id, geometry: f.geometry })))).digest('hex')
export const scriptHash = () => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'scripts', 'build_geometry.py'))).digest('hex')

export function validateAtlas(data) {
  const errors = [], warnings = []
  const err = (m) => errors.push(m), warn = (m) => warnings.push(m)

  // 1. Structure
  const coll = [['perspectives', 'perspective'], ['features', 'feature'], ['sources', 'source'], ['claims', 'claim'], ['events', 'event'], ['transmissions', 'transmission'], ['maps', 'map'], ['historicalGeometry', 'historical_geometry'], ['journeys', 'journey'], ['worldMaps', 'world_map'], ['stories', 'story']]
  for (const [key, sk] of coll) for (const item of data[key] || []) {
    const copy = { ...item }; delete copy._file
    if (key === 'journeys') copy.stops = (item.stops || []).map(({ name, coordinates, ...st }) => st) // derived by normalise()
    if (key === 'claims') { // derived fields are added by normalise(); they are not authored
      delete copy.sourceIds
    }
    if (!validators[sk](copy)) for (const e of validators[sk].errors) err(`${sk} "${item.id}": ${e.instancePath || '(root)'} ${e.message}`)
  }

  // 2. Unique ids
  for (const [key] of coll) {
    const seen = new Set()
    for (const it of data[key] || []) { if (seen.has(it.id)) err(`${key}: duplicate id "${it.id}"`); seen.add(it.id) }
  }
  const by = (k) => new Map((data[k] || []).map((x) => [x.id, x]))
  const P = by('perspectives'), F = by('features'), S = by('sources'), C = by('claims'), T = by('transmissions'), H = by('historicalGeometry')

  // 3. Perspectives
  for (const p of data.perspectives || []) {
    if (p.existsFrom >= p.existsTo) err(`perspective "${p.id}": existsFrom must be before existsTo`)
    if (p.type === 'individual' && p.existsTo - p.existsFrom > 120) warn(`perspective "${p.id}": individual lifespan > 120 years`)
    for (const id of p.communityIds || []) { const q = P.get(id); if (!q) err(`perspective "${p.id}": unknown communityId "${id}"`); else if (!['civilization', 'community'].includes(q.type)) err(`perspective "${p.id}": communityId "${id}" must be a civilization or community`) }
    if (p.type === 'aggregate') {
      if (!p.members?.length) err(`perspective "${p.id}": aggregate needs members`)
      for (const id of p.members || []) { const q = P.get(id); if (!q) err(`perspective "${p.id}": unknown member "${id}"`); else if (['individual', 'social_group', 'aggregate'].includes(q.type)) err(`perspective "${p.id}": member "${id}" is a ${q.type}; aggregates may only combine civilizations and communities`) }
    } else if (p.members) err(`perspective "${p.id}": only aggregates may have members`)
  }

  // 4. Sources
  for (const s of data.sources || []) {
    if (s.dateFrom > s.dateTo) err(`source "${s.id}": dateFrom after dateTo`)
    if (['source_located', 'locator_checked', 'expert_reviewed'].includes(s.verification) && !(s.url || s.access?.urls?.length)) err(`source "${s.id}": verification "${s.verification}" requires a url`)
    if (s.verification === 'source_located' && !s.access?.checkedOn) err(`source "${s.id}": source_located requires access.checkedOn`)
  }

  // 5. Claims
  const claimsByKey = new Map()
  for (const c of data.claims || []) {
    const w = `claim "${c.id}"`
    const p = P.get(c.perspectiveId)
    if (!p) err(`${w}: unknown perspective "${c.perspectiveId}"`)
    const f = F.get(c.featureId)
    if (!f) err(`${w}: unknown feature "${c.featureId}"`)
    if (p?.type === 'aggregate') err(`${w}: aggregate perspectives cannot own claims (they are computed)`)
    const start = RANK_START(c)
    const e = c.earliestPossibleYear
    if (e != null && start != null && e > start) err(`${w}: earliestPossibleYear (${e}) is after the documented start (${start})`)
    if (c.latestPossibleYear != null && c.earliestPossibleYear != null && c.latestPossibleYear < c.earliestPossibleYear) err(`${w}: latestPossibleYear before earliestPossibleYear`)
    if (c.validUntilYear != null && start != null && c.validUntilYear < start) err(`${w}: validUntilYear before start`)
    if (p && start != null) {
      if (start < p.existsFrom || start > p.existsTo) err(`${w}: start year ${start} lies outside the existence of perspective "${p.id}" (${p.existsFrom}…${p.existsTo})`)
      if (e != null && e < p.existsFrom) err(`${w}: earliestPossibleYear ${e} precedes the existence of perspective "${p.id}"`)
      if (c.validUntilYear != null && c.validUntilYear > p.existsTo) err(`${w}: validUntilYear ${c.validUntilYear} exceeds the existence of perspective "${p.id}"`)
    }
    // --- temporal semantics (docs/HISTORICAL_DATA_STANDARDS.md §Time) ---
    if (c.latestPossibleYear != null && c.latestPossibleYear > start) err(`${w}: latestPossibleYear (${c.latestPossibleYear}) is after the first documented year (${start})`)
    if (c.evidenceYear != null && c.evidenceYear < start) err(`${w}: evidenceYear (${c.evidenceYear}) precedes firstDocumentedYear (${start})`)
    if (c.retrospective && !(c.evidenceYear > start)) err(`${w}: retrospective claims need evidenceYear later than firstDocumentedYear`)
    if (!c.retrospective && c.evidenceYear != null && c.evidenceYear !== start) err(`${w}: evidenceYear differs from firstDocumentedYear but the claim is not marked retrospective`)
    if (c.persistence === 'attested_period' && c.lastAttestedYear == null) err(`${w}: persistence "attested_period" requires lastAttestedYear`)
    if (c.lastAttestedYear != null && c.lastAttestedYear < start) err(`${w}: lastAttestedYear before first documented year`)
    if (c.validUntilYear != null && !c.endKind) err(`${w}: validUntilYear needs endKind`)
    if (c.endKind === 'knowledge_lost' && !c.interpretationNotes) err(`${w}: knowledge_lost must be justified in interpretationNotes (never invent dates of loss)`)
    // --- claim-level verification ---
    const v = c.verification || { level: 'unreviewed' }
    if (v.level !== 'unreviewed' && !v.checkedOn) err(`${w}: verification level "${v.level}" requires checkedOn`)
    if (['locator_confirmed', 'passage_supports', 'expert_reviewed'].includes(v.level) && !v.url) err(`${w}: verification level "${v.level}" requires the url of the edition that was consulted`)
    if (['locator_confirmed', 'passage_supports', 'expert_reviewed'].includes(v.level) && !v.checkedBy) err(`${w}: verification level "${v.level}" requires checkedBy`)
    if (v.level === 'locator_confirmed' && v.checks?.locator !== 'confirmed') err(`${w}: locator_confirmed requires checks.locator = confirmed`)
    if (v.level === 'passage_supports' && !v.passageNote?.trim()) err(`${w}: passage_supports requires passageNote`)
    if (v.level === 'passage_supports') {
      if (!v.edition?.trim()) err(`${w}: passage_supports requires the edition actually consulted`)
      const checks = v.checks ?? {}
      for (const key of ['locator', 'passageSupportsClaim']) {
        if (checks[key] !== 'confirmed') err(`${w}: passage_supports requires checks.${key} = confirmed`)
      }
      for (const key of ['perspective', 'date', 'place', 'classification']) {
        // A text can name a mythical or disputed place without supplying a modern location.
        if (key === 'place' && checks.place === 'not_supported' && f?.geometry?.type === 'unlocated') continue
        if (!['confirmed', 'partial'].includes(checks[key])) err(`${w}: passage_supports requires a supported ${key} check`)
      }
      if (Object.values(checks).some(x => x !== 'confirmed') && !v.uncertainty?.trim()) err(`${w}: explain incomplete checks in verification.uncertainty`)
    }
    if (v.level === 'expert_reviewed' && (v.checkedBy !== 'qualified_expert' || !v.reviewer)) err(`${w}: expert_reviewed requires checkedBy "qualified_expert" and a named reviewer; AI checks may never be recorded as expert review`)
    if (c.reviewStatus === 'expert_reviewed' && v.level !== 'expert_reviewed') err(`${w}: reviewStatus expert_reviewed conflicts with verification.level "${v.level}"`)
    if (v.checkedBy === 'ai_assistant' && v.level === 'expert_reviewed') err(`${w}: AI-reviewed claims cannot be expert_reviewed`)
    const cites = c.citations || []
    if (!cites.length && c.evidenceType !== 'insufficient_evidence') err(`${w}: every claim needs at least one citation`)
    const srcs = []
    for (const ct of cites) { const s = S.get(ct.sourceId); if (!s) err(`${w}: citation to unknown source "${ct.sourceId}"`); else srcs.push(s) }
    if (v.level === 'passage_supports' && !srcs.some(s => ['source_located', 'locator_checked', 'expert_reviewed'].includes(s.verification))) {
      err(`${w}: passage_supports needs a located witness, including the consulted intermediary for indirect citations`)
    }
    if (srcs.length) {
      const need = KIND_FOR_EVIDENCE[c.evidenceType]
      if (need && !srcs.some((s) => need.includes(s.kind))) err(`${w}: evidenceType "${c.evidenceType}" requires a cited source of kind ${need.join('/')}`)
      if (start != null && !srcs.some((s) => s.dateTo >= start)) err(`${w}: anachronism: every cited source was written before the claimed start year ${start}`)
    }
    if (c.evidenceBasis === 'direct_evidence' && p?.type === 'social_group') warn(`${w}: social-group claim marked direct_evidence; use scholarly_generalization or plausible_estimate unless a source speaks of the group itself`)
    if (c.evidenceBasis === 'direct_evidence' && c.evidenceType === 'reasoned_inference') warn(`${w}: reasoned inference is not 'direct_evidence'`)
    if (c.historicalName && p && p.existsTo < 1700) for (const m of MODERN_NAMES) if (new RegExp(`\\b${m}\\b`).test(c.historicalName)) warn(`${w}: historicalName "${c.historicalName}" contains the modern name "${m}"`)
    if (c.geometryId) { const h = H.get(c.geometryId); if (!h) err(`${w}: unknown geometryId "${c.geometryId}"`); else if (h.perspectiveId !== c.perspectiveId) err(`${w}: geometry belongs to another perspective`) }
    if (c.isReconstruction && !c.geometryId) err(`${w}: isReconstruction requires geometryId`)
    if (c.transmissionId && !T.has(c.transmissionId)) err(`${w}: unknown transmissionId "${c.transmissionId}"`)
    for (const sid of c.supersedes || []) {
      const o = C.get(sid)
      if (!o) err(`${w}: supersedes unknown claim "${sid}"`)
      else {
        if (o.perspectiveId !== c.perspectiveId || o.featureId !== c.featureId) err(`${w}: supersedes "${sid}" which concerns another perspective or feature`)
        if (RANK_START(o) > start) err(`${w}: supersedes "${sid}" which starts later`)
      }
    }
    const key = `${c.perspectiveId}|${c.featureId}|${c.knowledgeType}|${start}`
    if (claimsByKey.has(key)) err(`${w}: duplicate of claim "${claimsByKey.get(key)}" (same perspective, feature, type and year)`)
    else claimsByKey.set(key, c.id)
  }
  const sig = new Map()
  for (const c of data.claims || []) {
    const k = `${c.perspectiveId}|${c.featureId}|${c.knowledgeType}|${(c.citations || []).map((x) => x.sourceId + '#' + x.locator).sort().join(';')}`
    if (sig.has(k)) warn(`claims "${sig.get(k)}" and "${c.id}": same perspective, feature, type and citations (possible duplicate)`); else sig.set(k, c.id)
  }

  // 6. Features and modern geometry
  const geoById = new Map((data.modernGeometry?.features || []).map((g) => [g.id ?? g.properties?.id, g]))
  for (const f of data.features || []) {
    if (f.geometry?.type === 'unlocated') { if (geoById.has(f.id)) err(`feature "${f.id}": unlocated features must have no geometry`); continue }
    if (f.geometry?.type === 'inline') { if (!f.geometrySource || !f.geometryMethod) err(`feature "${f.id}": inline geometry requires geometrySource and geometryMethod (document how every shape was made)`) }
    const g = geoById.get(f.id)
    if (!g) { err(`feature "${f.id}": missing from modern_geometry.json (run: python3 scripts/build_geometry.py)`); continue }
    walkCoords(g.geometry.coordinates, (c) => { if (!lonLatOk(c)) err(`feature "${f.id}": invalid coordinate ${JSON.stringify(c)}`) })
    checkRings(g.geometry, `feature "${f.id}"`, err)
  }
  { // stale-geometry guard: the committed modern_geometry.json must have been built from these feature specs and this script
    const meta = data.modernGeometry?.meta
    if (data.modernGeometry?.features?.length) {
      if (!meta) err('modern_geometry.json has no meta block (run: python3 scripts/build_geometry.py)')
      else {
        if (meta.specHash !== specHash(data.features)) err('modern_geometry.json is stale: the geometry specs in data/features.json changed since it was built (run: python3 scripts/build_geometry.py)')
        if (meta.scriptSha256 !== scriptHash()) err('modern_geometry.json is stale: scripts/build_geometry.py changed since it was built (run: python3 scripts/build_geometry.py)')
      }
    }
  }
  for (const [id, g] of geoById) {
    if (g.properties?.base) { if (!F.has(g.properties.base) || !/^[a-z0-9-]+~(coastal|point)$/.test(id)) err(`modern_geometry.json: invalid coverage variant "${id}"`); continue }
    if (!F.has(id)) err(`modern_geometry.json: geometry for unknown feature "${id}"`)
  }
  // Coverage-aware drawing: a coastal claim on a polygon needs a coastal band; point/local claims on a polygon need a sourced anchor,
  // otherwise they are drawn as an unfilled outline ("extent not specified"), which is reported so it stays visible.
  {
    const isPoly = (f) => f && (f.geometry?.type === 'countries' || f.geometry?.type === 'circle' || (f.geometry?.type === 'inline' && ['Polygon', 'MultiPolygon'].includes(f.geometry.geojson?.type)))
    const noBand = new Set(), noAnchor = new Set()
    for (const c of data.claims || []) {
      const f = F.get(c.featureId); if (!isPoly(f)) continue
      if (c.coverage === 'coastal' && !geoById.has(`${c.featureId}~coastal`)) noBand.add(c.featureId)
      if ((c.coverage === 'point' || c.coverage === 'local') && !geoById.has(`${c.featureId}~point`)) noAnchor.add(c.featureId)
    }
    for (const id of noBand) err(`feature "${id}": a claim has coastal coverage but the shape has no coastal band (landlocked or band empty); use another coverage or a coastline feature`)
    if (noAnchor.size) warn(`${noAnchor.size} polygon feature(s) carry point/local claims but declare no sourced \`anchor\`; they are drawn as outline only: ${[...noAnchor].join(', ')}`)
  }
  // Misleading-geometry report (aggregated so CI output stays readable)
  const modernUsed = [...new Set((data.claims || []).filter((c) => ['visited', 'reliable'].includes(c.knowledgeType) && F.get(c.featureId)?.geometryQuality === 'modern_reference').map((c) => c.featureId))]
  if (modernUsed.length) warn(`${modernUsed.length} feature(s) draw modern country outlines for visited/reliable knowledge (shown with a "modern reference outline" label): ${modernUsed.join(', ')}`)
  const circles = (data.features || []).filter((f) => f.geometryQuality === 'schematic_circle').map((f) => f.id)
  if (circles.length) warn(`${circles.length} feature(s) are schematic circles with no historical basis: ${circles.join(', ')}`)
  const used = new Set((data.claims || []).map((c) => c.featureId))
  // Features may also be used by journeys, historical-map annotations and scenario templates; they are not "unused" then.
  const usedElsewhere = new Set()
  for (const w of data.worldMaps || []) for (const a of w.annotations || []) if (a.featureId) usedElsewhere.add(a.featureId)
  for (const j of data.journeys || []) for (const st of j.stops || []) usedElsewhere.add(st.featureId)
  for (const t of data.scenarios?.templates || []) { usedElsewhere.add(t.region?.featureId); for (const i of t.items || []) if (i.featureId) usedElsewhere.add(i.featureId); for (const h of t.inputs?.hypotheticalTravel || []) usedElsewhere.add(h.featureId) }
  for (const f of data.features || []) if (!used.has(f.id) && !usedElsewhere.has(f.id)) warn(`feature "${f.id}" is not used by any claim, journey, map annotation or scenario`)
  const cited = new Set()
  const addC = (arr) => (arr || []).forEach((x) => cited.add(x.sourceId))
  ;(data.claims || []).forEach((c) => addC(c.citations)); (data.transmissions || []).forEach((t) => addC(t.citations)); (data.historicalGeometry || []).forEach((h) => addC(h.citations)); (data.events || []).forEach((ev) => addC(ev.citations))
  // Sources used only in historical-map annotations or scenario templates are in use (they are not attached to knowledge claims).
  for (const w of data.worldMaps || []) for (const a of w.annotations || []) addC(a.citations)
  for (const t of data.scenarios?.templates || []) { for (const i of t.items || []) addC(i.citations); for (const n of t.inputs?.networks || []) addC(n.evidence); for (const h of t.inputs?.hypotheticalTravel || []) addC(h.evidence); for (const x of [...(t.institutions || []), ...(t.mobilityEvidence || []), ...(t.educationEvidence || [])]) addC(x.citations) }
  for (const j of data.journeys || []) for (const sg of j.segments || []) addC(sg.citations)
  if ((data.features || []).some((f) => f.pleiadesId)) cited.add('pleiades')
  for (const id of data.settlementRefs || []) cited.add(id)
  for (const s of data.sources || []) if (!cited.has(s.id)) warn(`source "${s.id}" is never cited`)

  // 7. Historical geometry
  for (const h of data.historicalGeometry || []) {
    const w = `historical geometry "${h.id}"`
    if (!P.has(h.perspectiveId)) err(`${w}: unknown perspective`)
    if (h.validFrom > h.validTo) err(`${w}: validFrom after validTo`)
    if (h.geometry?.coordinates) {
      walkCoords(h.geometry.coordinates, (c) => { if (!lonLatOk(c)) err(`${w}: invalid coordinate ${JSON.stringify(c)}`) })
      checkRings(h.geometry, w, err)
    }
    for (const ct of h.citations || []) if (!S.has(ct.sourceId)) err(`${w}: unknown source "${ct.sourceId}"`)
    const p = P.get(h.perspectiveId); if (p && (h.validFrom < p.existsFrom || h.validTo > p.existsTo)) err(`${w}: valid period exceeds the existence of "${p.id}"`)
  }

  // 8. Transmissions
  for (const t of data.transmissions || []) {
    const w = `transmission "${t.id}"`
    if (t.startYear > t.endYear) err(`${w}: startYear after endYear`)
    for (const id of t.perspectiveIds || []) if (!P.has(id)) err(`${w}: unknown perspective "${id}"`)
    for (const ct of t.citations || []) if (!S.has(ct.sourceId)) err(`${w}: unknown source "${ct.sourceId}"`)
    for (const wp of t.path || []) { if (!lonLatOk(wp.coordinates)) err(`${w}: invalid waypoint "${wp.name}"`); if (wp.featureId && !F.has(wp.featureId)) err(`${w}: unknown featureId "${wp.featureId}"`) }
  }

  // 9. Events and maps
  for (const ev of data.events || []) {
    for (const id of ev.perspectiveIds || []) if (!P.has(id)) err(`event "${ev.id}": unknown perspective "${id}"`)
    for (const id of ev.featureIds || []) if (!F.has(id)) err(`event "${ev.id}": unknown feature "${id}"`)
    for (const ct of ev.citations || []) if (!S.has(ct.sourceId)) err(`event "${ev.id}": unknown source "${ct.sourceId}"`)
  }
  for (const m of data.maps || []) {
    for (const id of m.perspectiveIds || []) if (!P.has(id)) err(`map "${m.id}": unknown perspective "${id}"`)
    if (!m.image?.license) err(`map "${m.id}": image licence is required`)
    if (m.kind === 'modern_reconstruction' && m.overlayPolicy !== 'none') err(`map "${m.id}": modern reconstructions may not be offered as overlays`)
  }

  // 10. Journeys: itinerary (location) is kept apart from knowledge (claims); every stop is tied to claims of the same traveller.
  for (const j of data.journeys || []) {
    const w = `journey "${j.id}"`
    const p = P.get(j.perspectiveId)
    if (!p) { err(`${w}: unknown perspective "${j.perspectiveId}"`); continue }
    if (p.type !== 'individual') err(`${w}: traveller perspective must be an individual`)
    if (j.startYear < p.existsFrom || j.endYear > p.existsTo + 1) err(`${w}: period ${j.startYear}-${j.endYear} lies outside the lifetime of "${p.id}"`)
    if (j.startYear > j.endYear) err(`${w}: startYear after endYear`)
    const stops = new Map()
    for (const st of j.stops || []) {
      const sw = `${w}, stop "${st.id}"`
      if (stops.has(st.id)) err(`${sw}: duplicate stop id`)
      stops.set(st.id, st)
      const f = F.get(st.featureId)
      if (!f) { err(`${sw}: unknown feature "${st.featureId}"`); continue }
      if (!(st.coordinates && lonLatOk(st.coordinates))) err(`${sw}: feature "${st.featureId}" has no point geometry; journey stops must be points`)
      const kinds = []
      for (const cid of st.claimIds || []) {
        const c = C.get(cid)
        if (!c) { err(`${sw}: unknown claim "${cid}"`); continue }
        if (c.perspectiveId !== j.perspectiveId) err(`${sw}: claim "${cid}" belongs to another perspective`)
        if (c.featureId !== st.featureId) err(`${sw}: claim "${cid}" concerns feature "${c.featureId}", not "${st.featureId}"`)
        kinds.push(c.knowledgeType)
      }
      if (st.presence === 'attested_present' && !kinds.includes('visited')) err(`${sw}: attested_present needs at least one 'visited' claim (presence must be stated by the source)`)
      if (st.presence === 'route_inferred' && kinds.includes('visited')) warn(`${sw}: route_inferred but a 'visited' claim exists; consider attested_present`)
      if (st.presence === 'route_inferred' && !st.onRoute) err(`${sw}: route_inferred stops must be on the route`)
      if (['reported', 'rumour'].includes(st.presence) && (st.onRoute || kinds.includes('visited'))) err(`${sw}: ${st.presence} places are not on the route and must not have 'visited' claims`)
    }
    let prev = null
    for (const sg of j.segments || []) {
      const gw = `${w}, segment "${sg.id}"`
      for (const k of ['from', 'to']) { const st = stops.get(sg[k]); if (!st) err(`${gw}: unknown stop "${sg[k]}"`); else if (!st.onRoute) err(`${gw}: stop "${st.id}" is not on the route`) }
      if (sg.arriveYear < sg.departYear) err(`${gw}: arrives before it departs`)
      if (sg.departYear < j.startYear || sg.arriveYear > j.endYear) err(`${gw}: outside the journey period`)
      if (prev) {
        if (prev.to !== sg.from) err(`${gw}: starts at "${sg.from}" but the previous segment ended at "${prev.to}"`)
        if (sg.departYear < prev.arriveYear) err(`${gw}: departs before the previous segment arrived`)
      }
      prev = sg
      for (const ct of sg.citations || []) { if (!S.has(ct.sourceId)) err(`${gw}: unknown source "${ct.sourceId}"`); if (!ct.locator || ct.locator.length < 2) err(`${gw}: citation needs a locator`) }
      if (['documented', 'inferred'].includes(sg.routeCertainty) && !(sg.citations || []).length) err(`${gw}: ${sg.routeCertainty} routes need at least one citation`)
      if (sg.geometry && /^none/i.test(sg.geometrySource)) err(`${gw}: geometry present but geometrySource says none`)
      if (sg.geometry) walkCoords(sg.geometry.coordinates, (c) => { if (!lonLatOk(c)) err(`${gw}: invalid coordinate ${JSON.stringify(c)}`) })
      if (!sg.geometry && !/connector|none/i.test(sg.geometrySource)) err(`${gw}: a segment without geometry must say so in geometrySource`)
      if (sg.timingKind === 'documented' && !(sg.citations || []).length) err(`${gw}: documented timing needs a citation`)
    }
    const segs = j.segments || []
    if (segs.length && (segs[0].departYear !== j.startYear || segs[segs.length - 1].arriveYear !== j.endYear)) err(`${w}: journey period must equal the first departure and last arrival`)
    const used = new Set(segs.flatMap((s) => [s.from, s.to]))
    for (const st of stops.values()) if (st.onRoute && !used.has(st.id)) err(`${w}: on-route stop "${st.id}" is used by no segment`)
  }

  // 11. Historical world representations: image space only; every annotation is cited and honest about how it was identified.
  const GM = new Map((data.maps || []).map((m) => [m.id, m]))
  for (const w of data.worldMaps || []) {
    const ww = `worldMap "${w.id}"`
    const gm = GM.get(w.mapId)
    if (!gm) err(`${ww}: unknown gallery map "${w.mapId}"`)
    else if (gm.kind === 'modern_reconstruction') err(`${ww}: modern reconstructions are not historical representations`)
    else if (gm.overlayPolicy !== 'none') err(`${ww}: gallery map "${gm.id}" must have overlayPolicy none (no warping is implemented)`)
    const seen = new Set()
    for (const a of w.annotations || []) {
      const aw = `${ww}, annotation "${a.id}"`
      if (seen.has(a.id)) err(`${aw}: duplicate id`)
      seen.add(a.id)
      if (a.featureId && !F.has(a.featureId)) err(`${aw}: unknown feature "${a.featureId}"`)
      for (const ct of a.citations || []) { if (!S.has(ct.sourceId)) err(`${aw}: unknown source "${ct.sourceId}"`); if (!ct.locator || ct.locator.length < 2) err(`${aw}: citation needs a locator`) }
      if (a.identification === 'label_legible' && a.labelLegible === false) err(`${aw}: identification says the label is legible but labelLegible is false`)
      if (a.identification === 'inferred_from_position' && a.labelLegible === true) warn(`${aw}: inferred from position but the label is marked legible`)
      if (a.identification === 'no_modern_equivalent' && /^(the )?modern equivalent:/i.test(a.modernEquivalent)) err(`${aw}: no_modern_equivalent must not state a modern equivalent`)
    }
    if (w.coordinateSpace?.symbolic && !/never|no |none|would invent|not offered/i.test(w.coordinateSpace.transformNote)) warn(`${ww}: symbolic map should explain why it is not georeferenced`)
  }

  // 12. Stories: framing text only. Every step must point at existing, consistent data.
  const WM = new Map((data.worldMaps || []).map((w) => [w.id, w]))
  const personaOk = (v, w) => { const [pid, y] = String(v).split(','); const p = P.get(pid); if (!p) return err(`${w}: unknown persona perspective "${pid}"`); if (!Number.isInteger(+y)) err(`${w}: persona year is not an integer`) }
  for (const s of data.stories || []) {
    s.steps.forEach((st, i) => {
      const w = `story "${s.id}", step ${i + 1}`
      const sp = st.state.perspectiveId
      if (sp && !P.has(sp)) err(`${w}: unknown perspective "${sp}"`)
      if (st.state.featureId && !F.has(st.state.featureId)) err(`${w}: unknown feature "${st.state.featureId}"`)
      if (sp && st.state.year != null) { const p = P.get(sp); if (p && (st.state.year < p.existsFrom || st.state.year > p.existsTo)) err(`${w}: year ${st.state.year} is outside "${sp}"`) }
      for (const cid of st.claimIds || []) {
        const c = C.get(cid)
        if (!c) { err(`${w}: unknown claim "${cid}"`); continue }
        if (sp && c.perspectiveId !== sp) err(`${w}: claim "${cid}" belongs to "${c.perspectiveId}", not "${sp}"`)
        if (st.state.year != null && c.firstDocumentedYear > st.state.year) err(`${w}: claim "${cid}" starts in ${c.firstDocumentedYear}, after the step year ${st.state.year}`)
      }
      if (st.state.worldMapId) {
        const wm = WM.get(st.state.worldMapId)
        if (!wm) err(`${w}: unknown world map "${st.state.worldMapId}"`)
        else if (st.state.worldMapAnn && !wm.annotations.some((a) => a.id === st.state.worldMapAnn)) err(`${w}: unknown annotation "${st.state.worldMapAnn}"`)
      }
      for (const k of ['persona', 'personaB']) if (st.state[k]) personaOk(st.state[k], `${w} ${k}`)
      if (!(st.claimIds || []).length && !st.state.worldMapId && !st.state.persona) err(`${w}: a step must point at claims, a map annotation or a persona; text alone would be unsourced`)
    })
  }
  // 13. Scenarios (Through Your Eyes 2.0): templates describe evidence for a ROLE, never a person's knowledge.
  const SC = data.scenarios
  if (SC) {
    if (!validators.scenario(SC)) for (const e of validators.scenario.errors) err(`scenarios: ${e.instancePath || '(root)'} ${e.message}`)
    const TPL = new Map((SC.templates || []).map((t) => [t.id, t]))
    const dup = (arr, what) => { const seen = new Set(); for (const x of arr) { if (seen.has(x)) err(`${what}: duplicate id "${x}"`); seen.add(x) } }
    dup((SC.templates || []).map((t) => t.id), 'scenario templates'); dup((SC.unsupportedRoles || []).map((t) => t.id), 'unsupported roles')
    const cites = (list, w) => { for (const c of list || []) { if (!S.has(c.sourceId)) err(`${w}: unknown source "${c.sourceId}"`); if (!c.locator || c.locator.length < 2) err(`${w}: citation needs a locator`) } }
    for (const t of SC.templates || []) {
      const w = `scenario "${t.id}"`
      if (!F.has(t.region?.featureId)) err(`${w}: unknown region feature "${t.region?.featureId}"`)
      if (t.validFrom >= t.validTo) err(`${w}: validFrom must be before validTo`)
      if (t.evidenceFrom < t.validFrom || t.evidenceFrom > t.validTo) err(`${w}: evidenceFrom (${t.evidenceFrom}) must lie inside the template window`)
      if (t.defaultYear != null && (t.defaultYear < t.validFrom || t.defaultYear > t.validTo)) err(`${w}: defaultYear lies outside the template window`)
      const nets = new Map((t.inputs?.networks || []).map((n) => [n.id, n])); dup((t.inputs?.networks || []).map((n) => n.id), `${w} networks`)
      for (const n of nets.values()) cites(n.evidence, `${w} network "${n.id}"`)
      const lit = new Set(t.inputs?.literacy?.supported || [])
      for (const k of Object.keys(t.inputs?.literacy?.unsupported || {})) if (lit.has(k)) err(`${w}: literacy "${k}" is both supported and unsupported`)
      for (const h of t.inputs?.hypotheticalTravel || []) { if (h.validFrom != null && (h.validFrom < t.validFrom || h.validFrom > t.validTo)) err(`${w}: hypothetical travel validFrom lies outside the window`); if (!F.has(h.featureId)) err(`${w}: hypothetical travel to unknown feature "${h.featureId}"`); cites(h.evidence, `${w} travel "${h.featureId}"`) }
      for (const i of t.institutions || []) cites(i.citations, `${w} institution "${i.id}"`)
      for (const m of [...(t.mobilityEvidence || []), ...(t.educationEvidence || [])]) cites(m.citations, `${w} evidence`)
      for (const cs of t.claimSources || []) if (!P.has(cs.perspectiveId)) err(`${w}: claim source perspective "${cs.perspectiveId}" does not exist`)
      const aIds = new Set((t.assumptions || []).map((a) => a.id)); dup([...aIds], `${w} assumptions`)
      const ids = (t.items || []).map((x) => x.id); dup(ids, `${w} items`)
      for (const it of t.items || []) {
        const iw = `${w}, item "${it.id}"`
        if (it.featureId != null && !F.has(it.featureId)) err(`${iw}: unknown feature "${it.featureId}"`)
        cites(it.citations, iw)
        for (const cid of it.claimIds || []) { const c = C.get(cid); if (!c) err(`${iw}: unknown claim "${cid}"`); else if (it.featureId && c.featureId !== it.featureId) err(`${iw}: claim "${cid}" is about "${c.featureId}", not "${it.featureId}"`) }
        if (it.assumptionId && !aIds.has(it.assumptionId)) err(`${iw}: unknown assumption "${it.assumptionId}"`)
        if (['named_individual', 'comparable_individuals', 'scholarly_generalization'].includes(it.category) && it.requires) err(`${iw}: a ${it.category} item records documented evidence and must not carry requires (literacy/network); conditional access belongs on information_access or uncertain_assumption items`)
        if (it.acquiredVia && it.category === 'insufficient_evidence') err(`${iw}: an insufficient-evidence item has no acquisition path`)
        for (const n of it.requires?.networks || []) if (!nets.has(n)) err(`${iw}: requires unknown network "${n}"`)
        for (const l of it.requires?.literacy || []) if (!['literate', 'not_literate', 'unspecified'].includes(l)) err(`${iw}: requires unknown literacy "${l}"`)
        const needsSource = !['uncertain_assumption', 'insufficient_evidence'].includes(it.category)
        if (needsSource && !(it.citations || []).length) err(`${iw}: a ${it.category} item must cite a source`)
        if (!needsSource && it.basis !== 'inferred' && it.basis !== 'none') err(`${iw}: ${it.category} items have basis "inferred" or "none"`)
        if (it.category === 'insufficient_evidence' && (it.citations || []).length) err(`${iw}: an insufficient-evidence item must not cite a source as if it were evidence`)
        if (it.verification?.level === 'expert_reviewed' && it.verification.checkedBy !== 'qualified_expert') err(`${iw}: expert_reviewed requires checkedBy qualified_expert`)
        if (needsSource && ['passage_supports', 'locator_confirmed'].includes(it.verification?.level) && !it.verification.checkedBy) err(`${iw}: a checked item names who checked it`)
        if ((it.validFrom ?? t.validFrom) < t.validFrom || (it.validTo ?? t.validTo) > t.validTo) err(`${iw}: validity falls outside the template window`)
        if (it.category === 'named_individual' && !(t.claimSources || []).length && it.basis === 'first_hand' && it.featureId === null && !/[A-Z]/.test(it.statement)) err(`${iw}: named-individual statement must name the person`)
      }
      for (const a of aIds) if (!(t.items || []).some((x) => x.assumptionId === a)) warn(`${w}: assumption "${a}" is used by no item`)
      if (!(t.items || []).some((x) => x.category === 'insufficient_evidence')) err(`${w}: every template states at least one evidence gap`)
    }
    for (const r of SC.unsupportedRoles || []) for (const id of r.relatedTemplateIds || []) if (!TPL.has(id)) err(`unsupported role "${r.id}": unknown related template "${id}"`)
    for (const c of SC.suggestedComparisons || []) for (const side of [c.a, c.b]) {
      if (side.templateId && !TPL.has(side.templateId)) err(`suggested comparison "${c.id}": unknown template "${side.templateId}"`)
      if (side.perspectiveId && !P.has(side.perspectiveId)) err(`suggested comparison "${c.id}": unknown perspective "${side.perspectiveId}"`)
      if (!side.templateId && !side.perspectiveId) err(`suggested comparison "${c.id}": a side needs a template or a perspective`)
    }
  }
  // 14. Knowledge chains: each stage has its own certainty and its own evidence.
  const KC = data.knowledgeChains
  if (KC) {
    if (!validators.knowledge_chain(KC)) for (const e of validators.knowledge_chain.errors) err(`knowledge chains: ${e.instancePath || '(root)'} ${e.message}`)
    const seenChain = new Set()
    for (const ch of KC.chains || []) {
      const w = `chain "${ch.id}"`
      if (seenChain.has(ch.id)) err(`${w}: duplicate id`); seenChain.add(ch.id)
      for (const f of ch.subjectFeatureIds || []) if (!F.has(f)) err(`${w}: unknown subject feature "${f}"`)
      for (const p of ch.perspectiveIds || []) if (!P.has(p)) err(`${w}: unknown perspective "${p}"`)
      const sid = new Set()
      for (const st of ch.stages || []) {
        const sw = `${w}, stage "${st.id}"`
        if (sid.has(st.id)) err(`${sw}: duplicate stage id`); sid.add(st.id)
        if (!(st.certainty in (KC.certaintyClasses || {}))) err(`${sw}: certainty "${st.certainty}" is not a declared class`)
        if (st.featureId != null && !F.has(st.featureId)) err(`${sw}: unknown feature "${st.featureId}"`)
        for (const party of [st.from, st.to]) if (party.featureId != null && !F.has(party.featureId)) err(`${sw}: unknown party feature "${party.featureId}"`)
        for (const e of st.evidence || []) { if (!S.has(e.sourceId)) err(`${sw}: unknown source "${e.sourceId}"`); if (!e.locator || e.locator.length < 4) err(`${sw}: evidence needs a locator`) }
        for (const cid of st.claimIds || []) if (!C.has(cid)) err(`${sw}: unknown claim "${cid}"`)
        if (['documented', 'documented_attribution', 'plausible_access', 'inferred'].includes(st.certainty) && !(st.evidence || []).length) err(`${sw}: a ${st.certainty} stage must cite a source`)
        if (st.certainty === 'insufficient_evidence' && ((st.evidence || []).length || (st.claimIds || []).length)) err(`${sw}: an insufficient-evidence stage must not cite evidence`)
        if (st.yearFrom != null && st.yearTo != null && st.yearFrom > st.yearTo) err(`${sw}: yearFrom is after yearTo`)
      }
      if (!(ch.stages || []).some((st) => ['documented', 'documented_attribution'].includes(st.certainty))) err(`${w}: a chain needs at least one documented or documented-attribution stage`)
    }
  }
  return { errors, warnings }
}

/**
 * Settlement layer checks (data/settlement/*): the local-perspective model must never rest on modern borders or on a traveller, every zone says why it is
 * there (references to real sources in sources.json), years follow the no-year-0 convention, and the model never claims years beyond its own range.
 */
const inPoly = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c } return c }
// Island regions whose islands are all large enough to be in the coarse land outline (checked by the geometry builder, which fails on an empty shape).
const LAND_ISLAND_REGIONS = new Set(['madagascar', 'sri-lanka', 'iceland-faroe', 'hawaii', 'new-zealand'])
export function validateSettlement(S, data) {
  const errors = [], warnings = []
  const err = (m) => errors.push(m), warn = (m) => warnings.push(m)
  const P = new Map((data.perspectives || []).map((p) => [p.id, p])), SRC = new Set((data.sources || []).map((x) => x.id))
  const A = new Map(S.areas.map((a) => [a.id, a])), Z = new Map(), ECON = ['foragers', 'farmers', 'pastoralists', 'chiefdoms', 'states', 'maritime', 'mixed']
  const year = (y, w) => { if (!Number.isInteger(y) || y === 0) err(`${w}: year ${y} is invalid (integer, no year 0)`); else if (y < S.range.from || y > S.range.to) err(`${w}: year ${y} is outside the model range ${S.range.from}..${S.range.to}`) }
  const ring = (r, w) => { if (!Array.isArray(r) || r.length < 4) return err(`${w}: ring needs at least 4 points`); const f = r[0], l = r[r.length - 1]; if (f[0] !== l[0] || f[1] !== l[1]) err(`${w}: ring is not closed`); for (const [x, y] of r) if (!(x >= -180 && x <= 180 && y >= -90 && y <= 90)) err(`${w}: coordinate out of range`) }
  const bi = (t, w) => { if (!t || !t.en || !t.cs) err(`${w}: needs both English and Czech text`) }
  // structural shape of the raw authored records (the built extras such as bbox and adjacency are allowed)
  for (const [list, name] of [[S.areas, 'settlement_area'], [S.zones.filter((z) => !z.generic), 'settlement_zone'], [S.networks, 'settlement_network'], [S.islands || [], 'settlement_island']])
    for (const x of list) if (!validators[name](x)) err(`${name} "${x.id}": ${ajv.errorsText(validators[name].errors)}`)
  const refs = new Set()
  for (const a of S.areas) {
    const w = `area "${a.id}"`; bi(a.name, w); ring(a.polygon, w)
    if (!a.phases?.length) err(`${w}: needs at least one phase`)
    const ph = [...(a.phases || [])].sort((x, y) => x.from - y.from)
    ph.forEach((p, i) => { year(p.from, w); year(p.to, w); if (p.from > p.to) err(`${w}: phase from > to`); if (!ECON.includes(p.economy)) err(`${w}: unknown economy "${p.economy}"`); if (i && ph[i - 1].to > p.from) err(`${w}: phases overlap`) })
  }
  for (const z of S.zones) {
    const w = `zone "${z.id}"`
    if (Z.has(z.id)) err(`${w}: duplicate id`); Z.set(z.id, z)
    bi(z.name, w); year(z.from, w); year(z.to, w)
    if (z.from > z.to) err(`${w}: from > to`)
    if (!['core', 'probable', 'uncertain'].includes(z.certainty)) err(`${w}: unknown certainty`)
    if (!ECON.includes(z.economy)) err(`${w}: unknown economy`)
    if (!z.areaIds?.length) err(`${w}: needs areaIds (the geographic areas it belongs to)`)
    for (const id of z.areaIds || []) if (!A.has(id)) err(`${w}: unknown area "${id}"`)
    for (const r of z.polygons || []) ring(r, w)
    if (!z.generic && !(z.refs || []).length) err(`${w}: a named culture zone must cite at least one reference`)
    for (const r of z.refs || []) { if (!SRC.has(r)) err(`${w}: unknown source "${r}"`); refs.add(r) }
    for (const id of [z.documentedPerspectiveId, ...Object.values(z.roleDocumented || {})].filter(Boolean)) {
      const p = P.get(id); if (!p) err(`${w}: unknown perspective "${id}"`)
      else if (p.type === 'individual') err(`${w}: perspective "${id}" is an individual (travellers and authors never stand in for the local population)`)
    }
  }
  for (const z of S.zones) if (z.successorOf && !Z.has(z.successorOf)) err(`zone "${z.id}": unknown successorOf "${z.successorOf}"`)
  const firstPhase = (a) => Math.min(...a.phases.map((p) => p.from))
  for (const n of S.networks) {
    const w = `network "${n.id}"`; bi(n.name, w); year(n.from, w); year(n.to, w)
    if (!(n.refs || []).length) err(`${w}: needs references`)
    for (const r of n.refs || []) { if (!SRC.has(r)) err(`${w}: unknown source "${r}"`); refs.add(r) }
    for (const [ring, list] of [['core', n.core], ['extended', n.extended]]) for (const m of list) {
      const mw = `${w} ${ring} member "${m.area}"`, a = A.get(m.area)
      if (!a) { err(`${mw}: unknown area`); continue }
      const from = Math.max(n.from, m.from ?? n.from), to = Math.min(n.to, m.to ?? n.to)
      if (from > to) err(`${mw}: its own dates leave no overlap with the network (${m.from ?? '-'}..${m.to ?? '-'})`)
      // A network never links an area before people lived there: the member (or the network) must start after the area's first settlement.
      if (from < firstPhase(a)) err(`${mw}: anachronism, the network includes it from ${from} but the area is settled only from ${firstPhase(a)} (give the member a "from")`)
      if (m.contact === 'attested' && !(m.refs || []).length) err(`${mw}: contact "attested" needs refs`)
      for (const r of m.refs || []) { if (!SRC.has(r)) err(`${mw}: unknown source "${r}"`); refs.add(r) }
    }
  }
  const ISL = new Set()
  for (const i of S.islands || []) {
    const w = `island "${i.id}"`; bi(i.name, w)
    if (ISL.has(i.id)) err(`${w}: duplicate id`); ISL.add(i.id)
    const a = A.get(i.areaId)
    if (!a) { err(`${w}: unknown area "${i.areaId}"`); continue }
    if (!a.island) err(`${w}: area "${a.id}" is not an island region`)
    if (!inPoly(a.polygon, i.lon, i.lat)) err(`${w}: its centre lies outside area "${a.id}"`)
    if (i.settledFrom != null) { year(i.settledFrom, w); if (i.settledFrom < firstPhase(a)) err(`${w}: settledFrom ${i.settledFrom} precedes the area's first settlement ${firstPhase(a)}`) }
  }
  for (const a of S.areas) if (a.island && !(S.islands || []).some((i) => i.areaId === a.id) && !LAND_ISLAND_REGIONS.has(a.id)) warn(`area "${a.id}": island region without island masks (it must then rely on the coarse land outline)`)
  for (const u of S.uninhabited) { const w = `uninhabited "${u.id}"`; bi(u.name, w); bi(u.reason, w); ring(u.polygon, w); year(u.from, w); year(u.to, w) }
  let start = 1801
  for (const era of S.epochs) {
    if (era.from !== start || !(era.km > 0)) err('invalid modern epoch or gap')
    start = era.to + 1
  }
  if (start !== S.range.to + 1) err('incomplete modern epochs')
  for (const row of [...S.epochs,...S.channels]) {
    const w = row.name?.en || 'information'
    year(row.from,w); year(row.to,w); bi(row.name,w)
    if (row.from > row.to || !row.refs?.length) err(w + ': invalid duration or missing context')
    for (const key of row.refs ?? []) {
      const ref = S.bibliography[key]
      if (!ref?.title || !ref.url?.startsWith('https://')) err(w + ': unknown context ' + key)
    }
  }
  for (const c of S.channels) {
    const origins = [c.zones?.length, c.areas?.length, c.international === true].filter(Boolean)
    if (!c.targets?.length || origins.length !== 1 || !c.roles || (!c.international && !Object.keys(c.roles).length))
      err('incomplete information channel')
    if (c.site) {
      // Validate against normalised phases, including post-1800 regional models.
      for (const id of [...(c.areas??[]),...(c.targets??[]).filter(t=>!continents.has(t)),...(c.relay?[c.relay]:[])]) {
        const a = S.areas.find(area=>area.id===id)
        for(const y of [c.from,c.to]) if (!a?.phases.some(p=>p.from<=y && p.to>=y))
          err('contact ' + c.id + ' has an inactive area ' + id + ' in ' + y)
      }
    }
    if (c.international && Object.values(c.roles ?? {}).some(t => t !== 'hypothetical'))
      err('international media can only support hypotheses')
    for (const id of c.zones ?? []) {
      const z = S.zones.find(q => q.id === id)
      if (!z || z.from > c.to || z.to < c.from || (c.site && (z.from > c.from || z.to < c.to))) err('inactive origin ' + id)
    }
    for (const id of c.areas ?? []) if (!A.has(id)) err('unknown information area ' + id)
    for (const id of c.targets ?? []) {
      if (continents.has(id)) {
        if (c.from <= 1800 || !c.site || c.relay || Object.values(c.roles ?? {}).some(t=>t!=='hypothetical'))
          err('a continental print example needs a modern site and hypothetical roles')
      } else if (!A.has(id)) err('unknown information area ' + id)
    }
    for (const [role,tier] of Object.entries(c.roles ?? {}))
      if (!['commoner','merchant','traveller','official','scholar'].includes(role) || !['probable','hypothetical'].includes(tier)) err('invalid information role or tier')
  }
  data.settlementRefs = [...refs]
  return { errors, warnings }
}
