import { cachedJson, readJson as get } from './jsonLoader'
import { withKnowledgeSources } from './knowledge/model'
import { localized } from './l10n'
import type { Settlement } from './settlement'
import type { KnowledgeChainFile, Atlas, Journey, ScenarioFile, Story, WorldMap } from './types'

export interface Loaded { atlas: Atlas; geometry: GeoJSON.FeatureCollection; land: GeoJSON.Feature; borders: GeoJSON.FeatureCollection; settlement: Settlement }
export async function loadAll(): Promise<Loaded> {
  const [atlas, geometry, land, borders, settlement] = await Promise.all([get<Atlas>('atlas.json'), get<GeoJSON.FeatureCollection>('geometry.json'), get<GeoJSON.Feature>('land.json'), get<GeoJSON.FeatureCollection>('borders.json'), get<Settlement>('settlement.json')])
  if (!Array.isArray(settlement?.epochs) || !Array.isArray(settlement?.channels)) {
    throw new Error('Incompatible settlement data')
  }
  return { atlas, geometry, land, borders, settlement: withKnowledgeSources(settlement) }
}

/** Story steps are loaded only when a story is opened. */
const loadStoriesRaw = cachedJson<Story[]>('stories.json')
export const loadStories = localized(loadStoriesRaw)

/** Historical map annotations are loaded only when the viewer is opened. */
const loadWorldMapsRaw = cachedJson<WorldMap[]>('worldmaps.json')
export const loadWorldMaps = localized(loadWorldMapsRaw)

/** Journeys are loaded only when the Journey mode is first opened (they are not part of atlas.json). */
export const loadJourneysRaw = cachedJson<Journey[]>('journeys.json')
export const loadJourneys = localized(loadJourneysRaw)

/** Scenario templates are loaded only when the scenario panel is opened. */
const loadScenariosRaw = cachedJson<ScenarioFile>('scenarios.json')
export const loadScenarios = localized(loadScenariosRaw)

/** Knowledge chains are loaded only when the explorer is opened. */
const loadChainsRaw = cachedJson<KnowledgeChainFile>('knowledge_chains.json')
export const loadChains = localized(loadChainsRaw)
