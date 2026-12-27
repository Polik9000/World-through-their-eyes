/** Strongest to weakest. insufficient_evidence is a gap, listed last. */
export const CERTAINTY_ORDER = ['documented', 'documented_attribution', 'plausible_access', 'inferred', 'speculative', 'insufficient_evidence'];
export function weakestStage(chain) {
    return chain.stages.reduce((w, s) => (CERTAINTY_ORDER.indexOf(s.certainty) > CERTAINTY_ORDER.indexOf(w.certainty) ? s : w), chain.stages[0]);
}
/** Number of stages in each certainty class (only classes present). */
export function certaintyCounts(chain) {
    const out = {};
    for (const s of chain.stages)
        out[s.certainty] = (out[s.certainty] ?? 0) + 1;
    return out;
}
/** True when every stage up to and including `index` is documented: the chain is documented so far, not beyond. */
export function documentedThrough(chain, index) {
    return chain.stages.slice(0, index + 1).every((s) => s.certainty === 'documented');
}
/** The URL stage index, clamped to the chain (a stale link never crashes). */
export function clampStage(chain, n) { return Math.max(0, Math.min(chain.stages.length - 1, Number.isFinite(n) ? n : 0)); }
