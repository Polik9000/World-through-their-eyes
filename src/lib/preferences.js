import { DEFAULT_STATE, decodeState, encodeState } from './urlstate';
import { isValidYear, MIN_YEAR, MAX_YEAR } from './years';
// Storage can throw even on access, e.g. when site data is disabled.
export const preferences = {
    getItem(key) { try {
        return localStorage.getItem(key);
    }
    catch {
        return null;
    } },
    setItem(key, value) { try {
        localStorage.setItem(key, value);
    }
    catch { /* session only */ } },
    removeItem(key) { try {
        localStorage.removeItem(key);
    }
    catch { /* session only */ } },
};
export const VIEW_KEY = 'wtte-view-v1';
export const firstView = { ...DEFAULT_STATE, perspectiveId: 'greek', year: -300 };
export const bare = (hash) => !hash || hash === '#/';
// Only the primary perspective and its observer context survive a fresh visit.
// Never reopen a sheet, comparison, selected feature, story or playback.
function primaryView(s) {
    const { perspectiveId, year, figure, role, figureLock, evidence, access } = s;
    return { ...DEFAULT_STATE, perspectiveId, year, ...(figure ? { figure, role, figureLock, evidence, access } : {}) };
}
export function savedView(s, known) {
    if (!known(s.perspectiveId) || !isValidYear(s.year) || s.year < MIN_YEAR || s.year > MAX_YEAR)
        return null;
    return encodeState(primaryView(s));
}
export function openView(hash, known) {
    if (!bare(hash))
        return { ...DEFAULT_STATE, ...decodeState(hash) };
    const raw = preferences.getItem(VIEW_KEY);
    if (!raw || raw.length > 1024)
        return firstView;
    const view = primaryView({ ...DEFAULT_STATE, ...decodeState(raw) });
    // Only accept canonical records produced by this version of the atlas.
    return savedView(view, known) === raw ? view : firstView;
}
