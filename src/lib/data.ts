import { dataUrl } from './dataUrl'
import { withKnowledgeSources } from './knowledge/model'
import { localized } from './l10n'
import type { Settlement } from './settlement'
import type { KnowledgeChainFile, Atlas, Journey, ScenarioFile, Story, WorldMap } from './types'

export interface Loaded { atlas: Atlas; geometry: GeoJSON.FeatureCollection; land: GeoJSON.Feature; borders: GeoJSON.FeatureCollection; settlement: Settlement }
export async function loadAll(): Promise<Loaded> {
  const get = async <T,>(name: string): Promise<T> => {
    const r = await fetch(dataUrl(name))
    if (!r.ok) throw new Error(`${name}: ${r.status}`)
    return r.json()
  }
  const [atlas, geometry, land, borders, settlement] = await Promise.all([get<Atlas>('atlas.json'), get<GeoJSON.FeatureCollection>('geometry.json'), get<GeoJSON.Feature>('land.json'), get<GeoJSON.FeatureCollection>('borders.json'), get<Settlement>('settlement.json')])
  if (!Array.isArray(settlement?.epochs) || !Array.isArray(settlement?.channels)) {
    throw new Error('Incompatible settlement data')
  }
  return { atlas, geometry, land, borders, settlement: withKnowledgeSources(settlement) }
}

/** Story steps are loaded only when a story is opened. */
let storiesPromise: Promise<Story[]> | null = null
export const loadStories = localized(loadStoriesRaw)
function loadStoriesRaw(): Promise<Story[]> {
  storiesPromise ??= fetch(dataUrl('stories.json')).then((r) => { if (!r.ok) throw new Error(`stories.json: ${r.status}`); return r.json() })
  return storiesPromise
}

/** Historical map annotations are loaded only when the viewer is opened. */
let worldMapsPromise: Promise<WorldMap[]> | null = null
export const loadWorldMaps = localized(loadWorldMapsRaw)
function loadWorldMapsRaw(): Promise<WorldMap[]> {
  worldMapsPromise ??= fetch(dataUrl('worldmaps.json')).then((r) => { if (!r.ok) throw new Error(`worldmaps.json: ${r.status}`); return r.json() })
  return worldMapsPromise
}

/** Journeys are loaded only when the Journey mode is first opened (they are not part of atlas.json). */
let journeysPromise: Promise<Journey[]> | null = null
export const loadJourneys = localized(loadJourneysRaw)
export function loadJourneysRaw(): Promise<Journey[]> {
  journeysPromise ??= fetch(dataUrl('journeys.json')).then((r) => { if (!r.ok) throw new Error(`journeys.json: ${r.status}`); return r.json() })
  return journeysPromise
}

/** Scenario templates are loaded only when the scenario panel is opened. */
let scenariosPromise: Promise<ScenarioFile> | null = null
export const loadScenarios = localized(loadScenariosRaw)
function loadScenariosRaw(): Promise<ScenarioFile> {
  scenariosPromise ??= fetch(dataUrl('scenarios.json')).then((r) => { if (!r.ok) throw new Error(`scenarios.json: ${r.status}`); return r.json() })
  return scenariosPromise
}

/** Knowledge chains are loaded only when the explorer is opened. */
let chainsPromise: Promise<KnowledgeChainFile> | null = null
export const loadChains = localized(loadChainsRaw)
function loadChainsRaw(): Promise<KnowledgeChainFile> {
  chainsPromise ??= fetch(dataUrl('knowledge_chains.json')).then((r) => { if (!r.ok) throw new Error(`knowledge_chains.json: ${r.status}`); return r.json() })
  return chainsPromise
}
