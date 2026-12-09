export type KnowledgeType = 'visited' | 'reliable' | 'indirect_report' | 'mentioned' | 'legendary' | 'misconception' | 'documented_unknown'
/** What the map shows for a region. 'no_evidence' (nothing survives) is deliberately distinct from 'documented_unknown' (a source says "unknown"). */
export type KnowledgeClass = 'visited' | 'reliable' | 'indirect' | 'mentioned' | 'legendary' | 'misconception' | 'documented_unknown' | 'no_evidence'
export type Confidence = 'secure' | 'probable' | 'uncertain' | 'disputed'
export type EvidenceType = 'primary_source' | 'contemporary_map' | 'secondary_academic' | 'archaeological_evidence' | 'modern_reconstruction' | 'reasoned_inference' | 'speculative_illustration' | 'insufficient_evidence'
export type EvidenceBasis = 'direct_evidence' | 'scholarly_generalization' | 'plausible_estimate' | 'unknown'
export type Coverage = 'full' | 'partial' | 'coastal' | 'point' | 'local'
export type PerspectiveType = 'civilization' | 'community' | 'individual' | 'social_group' | 'aggregate'

export interface Citation { sourceId: string; locator: string; quote?: string }
export interface Claim {
  id: string; perspectiveId: string; featureId: string; knowledgeType: KnowledgeType
  earliestPossibleYear: number | null; latestPossibleYear: number | null; firstDocumentedYear: number; validUntilYear: number | null
  confidence: Confidence; evidenceType: EvidenceType; evidenceBasis: EvidenceBasis; coverage: Coverage
  citations: Citation[]; sourceIds: string[]; historicalName: string | null; description: string; howKnown: string | null
  geometryId: string | null; isReconstruction: boolean; interpretationNotes: string | null; supersedes: string[]; transmissionId: string | null
  reviewStatus: 'draft' | 'citation_checked' | 'expert_reviewed'
}
export interface Perspective {
  id: string; type: PerspectiveType; name: string; shortName: string; existsFrom: number; existsTo: number; existenceNote: string; description: string
  communityIds?: string[]; members?: string[]
}
export interface Feature { id: string; modernName: string; kind: 'region' | 'settlement' | 'island' | 'sea' | 'mythical'; geometry: { type: string }; pleiadesId?: string; geometryNotes?: string }
export interface Source { id: string; author: string; title: string; kind: string; dateFrom: number; dateTo: number; suggestedEdition?: string; url?: string; note?: string; verification: 'unreviewed' | 'locator_checked' | 'expert_reviewed' }
export interface Waypoint { name: string; coordinates: [number, number]; documented: boolean; featureId?: string; note?: string }
export interface Transmission {
  id: string; name: string; type: string; perspectiveIds: string[]; startYear: number; endYear: number; timingUncertaintyYears: number
  directionCertainty: 'documented' | 'uncertain' | 'bidirectional'; routeCertainty: string; path: Waypoint[]; description: string; effect?: string; citations: Citation[]
}
export interface HistoricalEvent { id: string; year: number; approximate?: boolean; title: string; description: string; perspectiveIds?: string[]; featureIds?: string[]; citations?: Citation[] }
export interface HistoricalGeometry {
  id: string; perspectiveId: string; title: string; kind: string; validFrom: number; validTo: number
  geometry: GeoJSON.Geometry; basis: string; caveat: string; citations: Citation[]; reviewStatus: string
}
export interface HistoricalMap {
  id: string; title: string; author: string; dateLabel: string; year: number | null; civilization: string; perspectiveIds: string[]; coverage: string
  orientationProjection: string; historicalContext: string; limitations: string; kind: string; overlayPolicy: string; overlayNote?: string
  image: { provider: string; file: string; license: string; licenseCheck?: string; filePage: string }
}
export interface Atlas {
  perspectives: Perspective[]; features: Feature[]; sources: Source[]; claims: Claim[]; events: HistoricalEvent[]
  transmissions: Transmission[]; maps: HistoricalMap[]; historicalGeometry: HistoricalGeometry[]
  meta: { schemaVersion: number; datasetStatus: string; counts: Record<string, number> }
}
