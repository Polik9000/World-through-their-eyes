// Loading and normalising the raw data files. Shared by the validator, the build script and the tests.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const readIf = (p, fallback) => (fs.existsSync(p) ? readJson(p) : fallback)

/** Load every raw collection from a data directory (default: <repo>/data). */
export function loadRaw(dataDir = path.join(ROOT, 'data'), geometryFile = path.join(ROOT, 'public', 'data', 'modern_geometry.json')) {
  const claimsDir = path.join(dataDir, 'claims')
  const claims = fs.existsSync(claimsDir)
    ? fs.readdirSync(claimsDir).filter((f) => f.endsWith('.json')).sort().flatMap((f) => readJson(path.join(claimsDir, f)).map((c) => ({ ...c, _file: f })))
    : []
  return {
    perspectives: readIf(path.join(dataDir, 'perspectives.json'), []),
    features: readIf(path.join(dataDir, 'features.json'), []),
    sources: readIf(path.join(dataDir, 'sources.json'), []),
    claims,
    events: readIf(path.join(dataDir, 'events.json'), []),
    transmissions: readIf(path.join(dataDir, 'transmissions.json'), []),
    maps: readIf(path.join(dataDir, 'maps.json'), []),
    historicalGeometry: readIf(path.join(dataDir, 'historical_geometry.json'), []),
    journeys: readIf(path.join(dataDir, 'journeys.json'), []),
    stories: readIf(path.join(dataDir, 'stories.json'), []),
    worldMaps: readIf(path.join(dataDir, 'world_maps.json'), []),
    scenarios: readIf(path.join(dataDir, 'scenarios.json'), { schemaVersion: 1, templates: [], unsupportedRoles: [], suggestedComparisons: [] }),
    knowledgeChains: readIf(path.join(dataDir, 'knowledge_chains.json'), { schemaVersion: 1, certaintyClasses: {}, chains: [] }),
    modernGeometry: readIf(geometryFile, { type: 'FeatureCollection', features: [] }),
  }
}

const QUALITY_BY_SPEC = { countries: 'modern_reference', circle: 'schematic_circle', point: 'point' }

function ringArea(r) { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return a / 2 }
function ringCentroid(r) { const A = ringArea(r) || 1e-9; let x = 0, y = 0; for (let i = 0; i < r.length - 1; i++) { const f = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; x += (r[i][0] + r[i + 1][0]) * f; y += (r[i][1] + r[i + 1][1]) * f } return [x / (6 * A), y / (6 * A)] }
const round3 = (n) => Math.round(n * 1000) / 1000
/** Feature properties (label anchor, planar area) for a hand-authored GeoJSON geometry. */
export function inlineProps(f, g) {
  let label, area = 0
  if (g.type === 'Point') label = g.coordinates
  else if (g.type === 'MultiPoint') label = g.coordinates[0]
  else if (g.type === 'LineString') label = g.coordinates[Math.floor(g.coordinates.length / 2)]
  else if (g.type === 'MultiLineString') { const l = g.coordinates[0]; label = l[Math.floor(l.length / 2)] }
  else { const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; area = polys.reduce((a, p) => a + Math.abs(ringArea(p[0])), 0); label = ringCentroid(polys[0][0]) }
  return { id: f.id, name: f.modernName, kind: f.kind, label: [round3(label[0]), round3(label[1])], area: round3(area) }
}

/** Fill defaults and derived fields (kept out of the authored files so contributors write less). */
export function normalise(raw) {
  const persById = new Map(raw.perspectives.map((p) => [p.id, p]))
  const claims = raw.claims.map((c) => {
    const { _file, ...rest } = c
    const p = persById.get(c.perspectiveId)
    const defaultAttribution = !p ? 'collective_tradition' : p.type === 'individual' ? (c.knowledgeType === 'visited' ? 'personally_experienced' : 'personally_documented') : p.type === 'social_group' ? 'community_accessible' : 'collective_tradition'
    return {
      earliestPossibleYear: null, latestPossibleYear: null, validUntilYear: null, historicalName: null, geometryId: null,
      interpretationNotes: null, isReconstruction: false, supersedes: [], coverage: 'full', howKnown: null, transmissionId: null,
      evidenceBasis: p && p.type === 'social_group' ? 'scholarly_generalization' : 'direct_evidence', reviewStatus: 'draft',
      retrospective: false, lastAttestedYear: null, persistence: 'assumed_continuous', attribution: defaultAttribution, subgroup: null, dimensions: [],
      verification: { level: 'unreviewed' },
      ...rest,
      evidenceYear: c.evidenceYear ?? c.firstDocumentedYear,
      endKind: c.endKind ?? (c.validUntilYear != null ? 'attestation_ends' : null),
      sourceIds: [...new Set((c.citations || []).map((x) => x.sourceId))],
    }
  })
  const features = raw.features.map((f) => ({ ...f, geometryQuality: f.geometryQuality ?? QUALITY_BY_SPEC[f.geometry?.type] ?? (f.geometry?.type === 'inline' ? 'approximate_region' : undefined) }))
  // Hand-authored (inline) feature geometry joins the generated modern reference geometry.
  const base = raw.modernGeometry?.features || []
  const inline = features.filter((f) => f.geometry?.type === 'inline').map((f) => ({ type: 'Feature', id: f.id, properties: inlineProps(f, f.geometry.geojson), geometry: f.geometry.geojson }))
  const inlineIds = new Set(inline.map((g) => g.id))
  const featById = new Map(features.map((f) => [f.id, f]))
  const journeys = (raw.journeys || []).map((j) => ({
    ...j,
    stops: j.stops.map((st) => { const g = featById.get(st.featureId)?.geometry; const c = g?.type === 'inline' && g.geojson.type === 'Point' ? g.geojson.coordinates : g?.type === 'point' ? g.coordinates : null; return { ...st, name: featById.get(st.featureId)?.modernName ?? st.featureId, coordinates: c } }),
  }))
  return { ...raw, claims, features, journeys, modernGeometry: { type: 'FeatureCollection', meta: raw.modernGeometry?.meta, features: [...base.filter((g) => !inlineIds.has(g.id ?? g.properties?.id)), ...inline] } }
}
