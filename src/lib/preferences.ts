import { DEFAULT_STATE, decodeState, encodeState, type AppState } from './urlstate'
import { isLocalId } from './local'
import { isValidYear, MIN_YEAR, MAX_YEAR } from './years'

// Storage can throw even on access, e.g. when site data is disabled.
export const preferences = {
  getItem(key: string) { try { return localStorage.getItem(key) } catch { return null } },
  setItem(key: string, value: string) { try { localStorage.setItem(key, value) } catch { /* session only */ } },
  removeItem(key: string) { try { localStorage.removeItem(key) } catch { /* session only */ } },
}
export const VIEW_KEY = 'wtte-view-v1'
export const firstView = { ...DEFAULT_STATE, perspectiveId: 'greek', year: -300 }
export const bare = (hash: string) => !hash || hash === '#/'

// Only the primary perspective and its observer context survive a fresh visit.
// Never reopen a sheet, comparison, selected feature, story or playback.
function primaryView(s: AppState): AppState {
  const { perspectiveId, year, figure, role, figureLock, evidence, access } = s
  return { ...DEFAULT_STATE, perspectiveId, year, ...(figure ? { figure, role, figureLock, evidence, access } : {}) }
}

export function savedView(s: AppState, known: (id: string) => boolean): string | null {
  if (!known(s.perspectiveId) || !isValidYear(s.year) || s.year < MIN_YEAR || s.year > MAX_YEAR) return null
  return encodeState(primaryView(s))
}

export function openView(hash: string, known: (id: string) => boolean): AppState {
  if (!bare(hash)) {
    const s = { ...DEFAULT_STATE, ...decodeState(hash) }
    // Preserve the codec's round trip, but discard stale documentary locks
    // before navigation. Local locks need the dated candidates from figureAt.
    const stale = (lock: string | null, id: string) => lock && !isLocalId(lock) && lock !== id
    if (stale(s.figureLock, s.perspectiveId)) s.figureLock = null
    if (s.observerB && stale(s.observerB.figureLock, s.compareB)) s.observerB.figureLock = null
    return s
  }
  const raw = preferences.getItem(VIEW_KEY)
  if (!raw || raw.length > 1024) return firstView
  const view = primaryView({ ...DEFAULT_STATE, ...decodeState(raw) })
  // Only accept canonical records produced by this version of the atlas.
  return savedView(view, known) === raw ? view : firstView
}
