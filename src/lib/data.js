import { dataUrl } from './dataUrl';
import { withKnowledgeSources } from './knowledge/model';
import { localized } from './l10n';
export async function loadAll() {
    const get = async (name) => {
        const r = await fetch(dataUrl(name));
        if (!r.ok)
            throw new Error(`${name}: ${r.status}`);
        return r.json();
    };
    const [atlas, geometry, land, borders, settlement] = await Promise.all([get('atlas.json'), get('geometry.json'), get('land.json'), get('borders.json'), get('settlement.json')]);
    if (!Array.isArray(settlement?.epochs) || !Array.isArray(settlement?.channels)) {
        throw new Error('Incompatible settlement data');
    }
    return { atlas, geometry, land, borders, settlement: withKnowledgeSources(settlement) };
}
/** Story steps are loaded only when a story is opened. */
let storiesPromise = null;
export const loadStories = localized(loadStoriesRaw);
function loadStoriesRaw() {
    storiesPromise ??= fetch(dataUrl('stories.json')).then((r) => { if (!r.ok)
        throw new Error(`stories.json: ${r.status}`); return r.json(); });
    return storiesPromise;
}
/** Historical map annotations are loaded only when the viewer is opened. */
let worldMapsPromise = null;
export const loadWorldMaps = localized(loadWorldMapsRaw);
function loadWorldMapsRaw() {
    worldMapsPromise ??= fetch(dataUrl('worldmaps.json')).then((r) => { if (!r.ok)
        throw new Error(`worldmaps.json: ${r.status}`); return r.json(); });
    return worldMapsPromise;
}
/** Journeys are loaded only when the Journey mode is first opened (they are not part of atlas.json). */
let journeysPromise = null;
export const loadJourneys = localized(loadJourneysRaw);
export function loadJourneysRaw() {
    journeysPromise ??= fetch(dataUrl('journeys.json')).then((r) => { if (!r.ok)
        throw new Error(`journeys.json: ${r.status}`); return r.json(); });
    return journeysPromise;
}
/** Scenario templates are loaded only when the scenario panel is opened. */
let scenariosPromise = null;
export const loadScenarios = localized(loadScenariosRaw);
function loadScenariosRaw() {
    scenariosPromise ??= fetch(dataUrl('scenarios.json')).then((r) => { if (!r.ok)
        throw new Error(`scenarios.json: ${r.status}`); return r.json(); });
    return scenariosPromise;
}
/** Knowledge chains are loaded only when the explorer is opened. */
let chainsPromise = null;
export const loadChains = localized(loadChainsRaw);
function loadChainsRaw() {
    chainsPromise ??= fetch(dataUrl('knowledge_chains.json')).then((r) => { if (!r.ok)
        throw new Error(`knowledge_chains.json: ${r.status}`); return r.json(); });
    return chainsPromise;
}
