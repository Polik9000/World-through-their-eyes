import { areaFeatureId } from './local';
import { horizons } from './modern';
/** Drops a place named by a link that the loaded dataset does not contain (a typo or a removed record), so the rest of the
 * link still opens. Returns the same object when the place exists. An unknown perspective has its own page in the app. */
export function existingView(s, { atlas, settlement }) {
    const id = s.featureId;
    if (!id || atlas.features.some((f) => f.id === id) || [...settlement.areas, ...horizons].some((a) => areaFeatureId(a.id) === id))
        return s;
    return { ...s, featureId: null, comparisonSide: 'A' };
}
