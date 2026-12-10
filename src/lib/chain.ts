// Knowledge chains: pure helpers. A chain is never given one overall score; the helpers only report what each stage says.
import type { ChainCertainty, ChainStage, KnowledgeChain } from './types'

/** Strongest to weakest. insufficient_evidence is a gap, listed last. */
export const CERTAINTY_ORDER: ChainCertainty[] = ['documented', 'documented_attribution', 'plausible_access', 'inferred', 'speculative', 'insufficient_evidence']

export function weakestStage(chain: KnowledgeChain): ChainStage {
  return chain.stages.reduce((w, s) => (CERTAINTY_ORDER.indexOf(s.certainty) > CERTAINTY_ORDER.indexOf(w.certainty) ? s : w), chain.stages[0])
}
/** Number of stages in each certainty class (only classes present). */
export function certaintyCounts(chain: KnowledgeChain): Partial<Record<ChainCertainty, number>> {
  const out: Partial<Record<ChainCertainty, number>> = {}
  for (const s of chain.stages) out[s.certainty] = (out[s.certainty] ?? 0) + 1
  return out
}
/** True when every stage up to and including `index` is documented: the chain is documented so far, not beyond. */
export function documentedThrough(chain: KnowledgeChain, index: number): boolean {
  return chain.stages.slice(0, index + 1).every((s) => s.certainty === 'documented')
}
/** The URL stage index, clamped to the chain (a stale link never crashes). */
export function clampStage(chain: KnowledgeChain, n: number): number { return Math.max(0, Math.min(chain.stages.length - 1, Number.isFinite(n) ? n : 0)) }
