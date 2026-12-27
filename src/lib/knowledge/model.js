import parameters from '../../../data/knowledge/parameters.json';
import audiences from '../../../data/knowledge/audiences.json';
import legs from '../../../data/knowledge/legs.json';
import apart from '../../../data/knowledge/apart.json';
import hubs from '../../../data/knowledge/hubs.json';
import lineages from '../../../data/knowledge/lineages.json';
import communities from '../../../data/knowledge/communities.json';
import carriers from '../../../data/knowledge/carriers.json';
import losses from '../../../data/knowledge/losses.json';
import access from '../../../data/knowledge/modern-access.json';
import sources from '../../../data/knowledge/sources.json';
export const PARAMETERS = parameters;
/** The authored values, or one parameter moved to the end of its plausible range (sensitivity analysis). */
export function paramsWith(name, side = 'low') {
    return Object.fromEntries(Object.entries(PARAMETERS).map(([k, p]) => [k, k === name ? p[side] : p.value]));
}
export const MODEL = {
    audiences: audiences, params: paramsWith(), legs: legs, apart, hubs: hubs, lineages: lineages,
    communities: communities, carriers: carriers, losses: losses,
    access: access.areas,
};
/** References of the model, in the same shape as the bibliography of the settlement data. */
export const knowledgeSources = sources;
export const withKnowledgeSources = (S) => ({ ...S, bibliography: { ...knowledgeSources, ...S.bibliography } });
