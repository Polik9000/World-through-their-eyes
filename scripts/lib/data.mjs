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
    modernGeometry: readIf(geometryFile, { type: 'FeatureCollection', features: [] }),
  }
}

/** Fill defaults and derived fields (kept out of the authored files so contributors write less). */
export function normalise(raw) {
  const persById = new Map(raw.perspectives.map((p) => [p.id, p]))
  const claims = raw.claims.map((c) => {
    const { _file, ...rest } = c
    const p = persById.get(c.perspectiveId)
    return {
      earliestPossibleYear: null, latestPossibleYear: null, validUntilYear: null, historicalName: null, geometryId: null,
      interpretationNotes: null, isReconstruction: false, supersedes: [], coverage: 'full', howKnown: null, transmissionId: null,
      evidenceBasis: p && p.type === 'social_group' ? 'scholarly_generalization' : 'direct_evidence', reviewStatus: 'draft',
      ...rest,
      sourceIds: [...new Set((c.citations || []).map((x) => x.sourceId))],
    }
  })
  return { ...raw, claims }
}
