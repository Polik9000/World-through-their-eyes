// Dataset validation: structure (JSON Schema), references, citations, chronology, geometry, duplicates.
// Returns { errors, warnings } so callers can fail on errors and merely report warnings.
import fs from 'node:fs'
import path from 'node:path'
import Ajv from 'ajv'
import { ROOT } from './data.mjs'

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

export function validateAtlas(data) {
  const errors = [], warnings = []
  const err = (m) => errors.push(m), warn = (m) => warnings.push(m)

  // 1. Structure
  const coll = [['perspectives', 'perspective'], ['features', 'feature'], ['sources', 'source'], ['claims', 'claim'], ['events', 'event'], ['transmissions', 'transmission'], ['maps', 'map'], ['historicalGeometry', 'historical_geometry']]
  for (const [key, sk] of coll) for (const item of data[key] || []) {
    const copy = { ...item }; delete copy._file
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
    if (['locator_checked', 'expert_reviewed'].includes(s.verification) && !(s.url || s.access?.urls?.length)) err(`source "${s.id}": verification "${s.verification}" requires a url`)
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
    if (v.level === 'passage_supports' && !v.passageNote) err(`${w}: passage_supports requires passageNote`)
    if (v.level === 'passage_supports' && v.checks && (v.checks.passageSupportsClaim !== 'confirmed')) err(`${w}: passage_supports requires checks.passageSupportsClaim = confirmed (use "partial" claims only with level locator_confirmed and a correction)`)
    if (v.level === 'expert_reviewed' && (v.checkedBy !== 'qualified_expert' || !v.reviewer)) err(`${w}: expert_reviewed requires checkedBy "qualified_expert" and a named reviewer; AI checks may never be recorded as expert review`)
    if (c.reviewStatus === 'expert_reviewed' && v.level !== 'expert_reviewed') err(`${w}: reviewStatus expert_reviewed conflicts with verification.level "${v.level}"`)
    if (v.checkedBy === 'ai_assistant' && v.level === 'expert_reviewed') err(`${w}: AI-reviewed claims cannot be expert_reviewed`)
    const cites = c.citations || []
    if (!cites.length && c.evidenceType !== 'insufficient_evidence') err(`${w}: every claim needs at least one citation`)
    const srcs = []
    for (const ct of cites) { const s = S.get(ct.sourceId); if (!s) err(`${w}: citation to unknown source "${ct.sourceId}"`); else srcs.push(s) }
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
  for (const id of geoById.keys()) if (!F.has(id)) err(`modern_geometry.json: geometry for unknown feature "${id}"`)
  // Misleading-geometry report (aggregated so CI output stays readable)
  const modernUsed = [...new Set((data.claims || []).filter((c) => ['visited', 'reliable'].includes(c.knowledgeType) && F.get(c.featureId)?.geometryQuality === 'modern_reference').map((c) => c.featureId))]
  if (modernUsed.length) warn(`${modernUsed.length} feature(s) draw modern country outlines for visited/reliable knowledge (shown with a "modern reference outline" label): ${modernUsed.join(', ')}`)
  const circles = (data.features || []).filter((f) => f.geometryQuality === 'schematic_circle').map((f) => f.id)
  if (circles.length) warn(`${circles.length} feature(s) are schematic circles with no historical basis: ${circles.join(', ')}`)
  const used = new Set((data.claims || []).map((c) => c.featureId))
  for (const f of data.features || []) if (!used.has(f.id)) warn(`feature "${f.id}" is not used by any claim`)
  const cited = new Set()
  const addC = (arr) => (arr || []).forEach((x) => cited.add(x.sourceId))
  ;(data.claims || []).forEach((c) => addC(c.citations)); (data.transmissions || []).forEach((t) => addC(t.citations)); (data.historicalGeometry || []).forEach((h) => addC(h.citations)); (data.events || []).forEach((ev) => addC(ev.citations)); if ((data.features || []).some((f) => f.pleiadesId)) cited.add('pleiades')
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
  return { errors, warnings }
}
