/**
 * SYNTHETIC TEST FIXTURES — NOT HISTORICAL DATA.
 * Invented perspectives, features and claims used only to exercise the engine. They live under tests/ and are never
 * bundled into public/data/atlas.json. Every id is prefixed "synthetic-".
 */
import type { Atlas, Claim, Perspective } from '../../src/lib/types'

export const SYNTHETIC = true
export function claim(o: Partial<Claim> & Pick<Claim, 'id' | 'perspectiveId' | 'featureId' | 'knowledgeType' | 'firstDocumentedYear'>): Claim {
  return {
    earliestPossibleYear: null, latestPossibleYear: null, validUntilYear: null, confidence: 'secure', evidenceType: 'primary_source', evidenceBasis: 'direct_evidence',
    coverage: 'full', citations: [{ sourceId: 'synthetic-src', locator: 'x' }], sourceIds: ['synthetic-src'], historicalName: null, description: 'synthetic claim for tests', howKnown: null,
    geometryId: null, isReconstruction: false, interpretationNotes: null, supersedes: [], transmissionId: null, reviewStatus: 'draft',
    evidenceYear: o.firstDocumentedYear, retrospective: false, lastAttestedYear: null, persistence: 'assumed_continuous', endKind: null, attribution: 'collective_tradition', subgroup: null, dimensions: [],
    verification: { level: 'unreviewed' }, ...o,
  }
}
export const persp = (o: Partial<Perspective> & Pick<Perspective, 'id' | 'type' | 'existsFrom' | 'existsTo'>): Perspective => ({ name: o.id, shortName: o.id, existenceNote: 'synthetic', description: 'synthetic', ...o })

export function syntheticAtlas(claims: Claim[], perspectives?: Perspective[]): Atlas {
  return {
    perspectives: perspectives ?? [
      persp({ id: 'synthetic-empire', type: 'civilization', existsFrom: -500, existsTo: 400 }),
      persp({ id: 'synthetic-kingdom', type: 'civilization', existsFrom: 100, existsTo: 900 }),
      persp({ id: 'synthetic-traveller', type: 'individual', existsFrom: 10, existsTo: 70, communityIds: ['synthetic-empire'] }),
      persp({ id: 'synthetic-all', type: 'aggregate', existsFrom: -500, existsTo: 900, members: ['synthetic-empire', 'synthetic-kingdom'] }),
    ],
    features: ['a', 'b', 'c', 'd'].map((x) => ({ id: `synthetic-${x}`, modernName: x, kind: 'region' as const, geometry: { type: 'circle' } })),
    sources: [], claims, events: [], transmissions: [], maps: [], historicalGeometry: [], meta: { schemaVersion: 1, datasetStatus: 'synthetic', counts: {} },
  }
}
