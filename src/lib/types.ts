export type KnowledgeType = 'visited' | 'reliable' | 'indirect_report' | 'mentioned' | 'legendary' | 'misconception' | 'documented_unknown'
/** What the map shows for a region. 'no_evidence' (nothing survives) is deliberately distinct from 'documented_unknown' (a source says "unknown"). */
export type KnowledgeClass = 'visited' | 'reliable' | 'indirect' | 'mentioned' | 'legendary' | 'misconception' | 'documented_unknown' | 'no_evidence'
export type Confidence = 'secure' | 'probable' | 'uncertain' | 'disputed'
export type EvidenceType = 'primary_source' | 'contemporary_map' | 'secondary_academic' | 'archaeological_evidence' | 'modern_reconstruction' | 'reasoned_inference' | 'speculative_illustration' | 'insufficient_evidence'
export type EvidenceBasis = 'direct_evidence' | 'scholarly_generalization' | 'plausible_estimate' | 'unknown'
export type Coverage = 'full' | 'partial' | 'coastal' | 'point' | 'local'
export type VerificationLevel = 'unreviewed' | 'source_located' | 'locator_confirmed' | 'passage_supports' | 'expert_reviewed'
export type CheckResult = 'confirmed' | 'partial' | 'not_supported' | 'unchecked'
export interface ClaimVerification {
  level: VerificationLevel; checkedBy?: 'ai_assistant' | 'human_researcher' | 'qualified_expert'; reviewer?: string; checkedOn?: string
  url?: string; edition?: string; passageNote?: string
  checks?: Partial<Record<'locator' | 'passageSupportsClaim' | 'perspective' | 'date' | 'place' | 'classification', CheckResult>>
  uncertainty?: string; competingInterpretations?: string[]; corrections?: string[]
}
export type Attribution = 'personally_experienced' | 'personally_documented' | 'community_accessible' | 'profession_accessible' | 'collective_tradition' | 'unsupported_assumption'
export type Dimension = 'existence' | 'location' | 'shape' | 'extent' | 'distance' | 'direction' | 'connectivity' | 'accessibility' | 'environment' | 'culture' | 'politics' | 'cosmology'
export type EndKind = 'knowledge_lost' | 'corrected' | 'superseded' | 'attestation_ends'
export type GeometryQuality = 'point' | 'route' | 'coastline' | 'approximate_region' | 'schematic_circle' | 'modern_reference'
export type PerspectiveType = 'civilization' | 'community' | 'individual' | 'social_group' | 'aggregate'

export interface Citation { sourceId: string; locator: string; quote?: string }
export interface Claim {
  id: string; perspectiveId: string; featureId: string; knowledgeType: KnowledgeType
  earliestPossibleYear: number | null; latestPossibleYear: number | null; firstDocumentedYear: number; validUntilYear: number | null
  confidence: Confidence; evidenceType: EvidenceType; evidenceBasis: EvidenceBasis; coverage: Coverage
  citations: Citation[]; sourceIds: string[]; historicalName: string | null; description: string; howKnown: string | null
  geometryId: string | null; isReconstruction: boolean; interpretationNotes: string | null; supersedes: string[]; transmissionId: string | null
  reviewStatus: 'draft' | 'citation_checked' | 'expert_reviewed'
  /** Year the surviving evidence was composed; later than firstDocumentedYear for retrospective testimony. */
  evidenceYear: number; retrospective: boolean; lastAttestedYear: number | null; persistence: 'assumed_continuous' | 'attested_period'; endKind: EndKind | null
  attribution: Attribution; subgroup: string | null; dimensions: Dimension[]; verification: ClaimVerification
  /** Only on modelled (never authored) claims of the local-perspective layer: how the estimate was made. */
  recon?: ReconBasis
}
export type ReconRing = 'information' | 'origin' | 'home' | 'adjacent' | 'network' | 'network_extended' | 'society' | 'individual' | 'memory' | 'record'
export interface ReconBasis { tier: 'probable' | 'hypothetical'; ring: ReconRing; zoneId: string; role: string; networkId?: string; contextClaim?: string; audienceId?: string; basisKinds: string[]
  /** Distance from the figure to the nearest edge of the area (0 inside), when the estimate depends on where the figure stands. */
  distanceKm?: number
  /** Weakest contact on the way between the area and the observer's society: attested, probable or only a hypothetical possibility. */
  contact?: 'attested' | 'probable' | 'hypothetical'
  /** Exchange network: the areas on the way, from the observer's side, and the last year the intermediary could have heard, when their own dealings had ended. */
  path?: string[]; legIndices?: number[]; legs?: number; recalledFrom?: number
  /** Ring "memory": when people here last had it at first hand, how, and which society that was. */
  memory?: { lastYear: number; witnessUntil?: number; state: 'witnesses' | 'handed_down'; ring: ReconRing | 'documented'; zoneId: string; networkId?: string }
  /** Ring "record": the text, map, archive or tradition, and the copy these people could use. */
  record?: { carrierId: string; copyId: string; state: 'dated' | 'assumed' } }
export interface Perspective {
  id: string; type: PerspectiveType; name: string; shortName: string; existsFrom: number; existsTo: number; existenceNote: string; description: string
  communityIds?: string[]; members?: string[]
}
export interface Feature { id: string; modernName: string; kind: 'region' | 'settlement' | 'island' | 'sea' | 'mythical'; geometry: { type: string }; pleiadesId?: string; geometryNotes?: string; geometryQuality?: GeometryQuality; geometrySource?: string; geometryMethod?: string; disputed?: boolean }
export interface Source { id: string; author: string; title: string; kind: string; dateFrom: number; dateTo: number; suggestedEdition?: string; url?: string; note?: string; verification: 'unreviewed' | 'source_located' | 'locator_checked' | 'expert_reviewed'; access?: { exists?: string; accessible?: string; license?: string; checkedOn?: string; urls?: string[]; identifiers?: Record<string, string> } }
export interface Waypoint { name: string; coordinates: [number, number]; documented: boolean; featureId?: string; note?: string }
export interface Transmission {
  id: string; name: string; type: string; perspectiveIds: string[]; startYear: number; endYear: number; timingUncertaintyYears: number
  directionCertainty: 'documented' | 'uncertain' | 'bidirectional'; routeCertainty: string; path: Waypoint[]; description: string; effect?: string; citations: Citation[]
}
export interface HistoricalEvent { id: string; year: number; approximate?: boolean; title: string; description: string; perspectiveIds?: string[]; featureIds?: string[]; citations?: Citation[] }
export interface HistoricalGeometry {
  id: string; perspectiveId: string; title: string; kind: string; validFrom: number; validTo: number
  /** earth: lon/lat geometry drawn on the map. diagram: an independent schematic with NO coordinates, never drawn on the map. */
  coordinateSpace: 'earth' | 'diagram'
  geometry?: GeoJSON.Geometry; diagram?: { type: 'concentric'; layers: { label: string; note?: string; divisions?: string[] }[] }
  basis: string; caveat: string; citations: Citation[]; reviewStatus: string
}
/** Only Earth-referenced reconstructions may reach the map layer; cosmological diagrams are drawn in their own coordinate space. */
export type EarthHistoricalGeometry = HistoricalGeometry & { geometry: GeoJSON.Geometry }
export const isEarthReferenced = (h: HistoricalGeometry): h is EarthHistoricalGeometry => h.coordinateSpace === 'earth' && !!h.geometry
export interface HistoricalMap {
  id: string; title: string; author: string; dateLabel: string; year: number | null; civilization: string; perspectiveIds: string[]; coverage: string
  orientationProjection: string; historicalContext: string; limitations: string; kind: string; overlayPolicy: string; overlayNote?: string
  image: { provider: string; file: string; license: string; licenseCheck?: string; filePage: string }
}
export type StopPresence = 'attested_present' | 'route_inferred' | 'reported' | 'rumour'
export type RouteCertainty = 'documented' | 'inferred' | 'illustrative'
export type TimingKind = 'documented' | 'editorial' | 'interpolated'
export interface JourneyStop { id: string; featureId: string; presence: StopPresence; onRoute: boolean; disputed?: boolean; claimIds: string[]; note?: string; name: string; coordinates: [number, number] }
export interface JourneySegment {
  id: string; from: string; to: string; method: 'land' | 'sea' | 'river' | 'mixed' | 'unknown'; routeCertainty: RouteCertainty
  departYear: number; arriveYear: number; timingKind: TimingKind; timingUncertaintyYears: number; citations: Citation[]
  geometry: { type: 'LineString'; coordinates: [number, number][] } | null; geometrySource: string; note: string; alternatives?: { label: string; note: string }[]
}
export interface Journey { id: string; perspectiveId: string; title: string; summary: string; startYear: number; endYear: number; caveats: string[]; stops: JourneyStop[]; segments: JourneySegment[] }
export interface JourneyIndexEntry { id: string; perspectiveId: string; title: string; startYear: number; endYear: number; segments: number; stops: number }
export type Identification = 'label_legible' | 'inferred_from_position' | 'disputed' | 'no_modern_equivalent'
export interface MapAnnotation {
  id: string; x: number; y: number; label: string; labelLegible?: boolean; featureId?: string | null; modernEquivalent: string
  identification: Identification; identificationNote: string; commentary: string; citations: Citation[]; checkedOn: string
}
export interface WorldMap {
  id: string; mapId: string; title: string; altText: string; summary: string
  coordinateSpace: { kind: 'image'; width: number; height: number; orientation: string; orientationNote: string; symbolic?: boolean; transformPolicy: 'none'; transformNote: string }
  annotations: MapAnnotation[]
}
export interface WorldMapIndexEntry { id: string; mapId: string; title: string; annotations: number }
export interface StoryStep { title: string; text: string; caution?: string; claimIds?: string[]; state: { perspectiveId?: string; year?: number; mode?: string; featureId?: string | null; worldMapId?: string; worldMapAnn?: string; persona?: string; personaB?: string } }
export interface Story { id: string; title: string; summary: string; steps: StoryStep[] }
export interface StoryIndexEntry { id: string; title: string; summary: string; steps: number }
export interface ScenarioIndexEntry { id: string; title: string; role: string; regionFeatureId: string; validFrom: number; validTo: number; items: number }
export interface Atlas {
  chainIndex?: { id: string; title: string; stages: number; subjectFeatureIds: string[] }[]
  scenarioIndex?: ScenarioIndexEntry[]
  storyIndex?: StoryIndexEntry[]
  worldMapIndex?: WorldMapIndexEntry[]
  journeyIndex?: JourneyIndexEntry[]
  perspectives: Perspective[]; features: Feature[]; sources: Source[]; claims: Claim[]; events: HistoricalEvent[]
  transmissions: Transmission[]; maps: HistoricalMap[]; historicalGeometry: HistoricalGeometry[]
  meta: { schemaVersion: number; datasetStatus: string; counts: Record<string, number> }
}

// ---- Scenarios (Through Your Eyes 2.0) ----
export type ScenarioCategory = 'named_individual' | 'comparable_individuals' | 'scholarly_generalization' | 'information_access' | 'uncertain_assumption' | 'insufficient_evidence'
export type ScenarioBasis = 'first_hand' | 'reported_by_others' | 'recorded_text' | 'institutional' | 'inferred' | 'none'
export type Literacy = 'literate' | 'not_literate' | 'unspecified'
export interface ScenarioItemVerification { level: VerificationLevel; checkedBy?: 'ai_assistant' | 'human_researcher' | 'qualified_expert'; checkedOn?: string; edition?: string; passageNote?: string }
export interface ScenarioItem {
  id: string; category: ScenarioCategory; basis: ScenarioBasis; featureId: string | null; statement: string; citations: Citation[]; claimIds?: string[]; assumptionId?: string
  validFrom?: number; validTo?: number; requires?: { literacy?: Literacy[]; networks?: string[] }; verification: ScenarioItemVerification; note?: string; acquiredVia?: string
}
export interface ScenarioNetwork { id: string; label: string; default: boolean; evidence: Citation[]; note: string }
export interface ScenarioTemplate {
  id: string; title: string; summary: string; role: { id: string; label: string }; region: { featureId: string; label: string }
  validFrom: number; validTo: number; evidenceFrom: number; defaultYear?: number; dateNote: string; culture: string; setting: string; occupation: string
  inputs: { literacy: { supported: Literacy[]; unsupported: Record<string, string> }; networks: ScenarioNetwork[]; hypotheticalTravel: { featureId: string; evidence: Citation[]; note: string; validFrom?: number }[] }
  institutions: { id: string; label: string; note: string; citations: Citation[] }[]
  mobilityEvidence: { text: string; citations: Citation[] }[]; educationEvidence: { text: string; citations: Citation[] }[]
  claimSources?: { perspectiveId: string; category: 'named_individual' | 'comparable_individuals' | 'scholarly_generalization' | 'information_access'; basis: string; note: string }[]
  items: ScenarioItem[]; assumptions: { id: string; text: string; status: string }[]; unsupportedConditions: { condition: string; reason: string }[]
}
export interface UnsupportedRole { id: string; label: string; region: string; period: string; reason: string; needs: string; relatedTemplateIds: string[] }
export interface ScenarioSide { templateId?: string; perspectiveId?: string; year: number }
export interface SuggestedComparison { id: string; a: ScenarioSide; b: ScenarioSide; title: string; why: string }
export interface ScenarioFile { schemaVersion: 1; status?: string; note?: string; templates: ScenarioTemplate[]; unsupportedRoles: UnsupportedRole[]; suggestedComparisons: SuggestedComparison[] }

// ---- Knowledge chains (Phase 5) ----
export type ChainCertainty = 'documented' | 'documented_attribution' | 'plausible_access' | 'inferred' | 'speculative' | 'insufficient_evidence'
export interface ChainParty { name: string; kind: 'person' | 'group' | 'community' | 'tradition' | 'text' | 'artifact' | 'place' | 'unknown'; featureId?: string | null }
export interface ChainStage {
  id: string; from: ChainParty; to: ChainParty; medium: 'oral' | 'text' | 'chart' | 'observation_and_reports' | 'unknown'
  yearFrom?: number | null; yearTo?: number | null; placeName?: string | null; featureId?: string | null
  carries: string; certainty: ChainCertainty; evidence: { sourceId: string; locator: string }[]; claimIds?: string[]; limits: string
}
export interface KnowledgeChain { id: string; title: string; summary: string; subjectFeatureIds: string[]; perspectiveIds?: string[]; stages: ChainStage[] }
export interface KnowledgeChainFile { schemaVersion: 1; note?: string; certaintyClasses: Record<string, string>; chains: KnowledgeChain[] }
