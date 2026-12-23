// Which fields of the dataset are user-visible prose, shared by the build script, the runtime and the tests.
// Everything else (ids, locators, editions, source titles, licences) stays as researched.
export const TRANSLATABLE_KEYS = new Set([
  'name', 'shortName', 'existenceNote', 'description', 'modernName', 'geometryNotes', 'title', 'summary', 'text', 'caution', 'caveats', 'note', 'label',
  'statement', 'carries', 'limits', 'effect', 'basis', 'caveat', 'coverage', 'orientationProjection', 'historicalContext', 'limitations', 'overlayNote',
  'altText', 'orientationNote', 'transformNote', 'modernEquivalent', 'identificationNote', 'commentary', 'dateNote', 'culture', 'setting', 'placeName',
  'interpretationNotes', 'unsupportedConditions', 'role', 'occupation', 'region', 'historicalName', 'subgroup', 'howKnown',
  'geometrySource', 'geometryMethod', 'dateLabel', 'civilization', 'condition', 'reason', 'needs', 'why',
  // inside a claim's verification record
  'passageNote', 'uncertainty', 'corrections', 'competingInterpretations',
])
// Subtrees that are research records, not prose for readers.
export const SKIP_KEYS = new Set(['citations', 'evidence', 'geometry', 'coordinates', 'state'])
// Records where only a few fields are ours to translate: titles, authors, editions and file names stay as published.
// The last two are keyed by an enum value (a literacy setting, a certainty class) and hold its explanation.
const SUBTREE_KEYS = {
  sources: new Set(['note', 'license']), image: new Set(['license', 'licenseCheck']),
  unsupported: new Set(['literate', 'not_literate', 'unspecified']),
  certaintyClasses: new Set(['documented', 'documented_attribution', 'plausible_access', 'inferred', 'speculative', 'insufficient_evidence']),
}
// lower-case single tokens (full, partial, first_hand …) are enum values the code compares against, never prose
// (except in fields that are always free text: a claim held by the "court")
const FREE_TEXT_KEYS = new Set(['subgroup'])
const isProse = (s, key) => typeof s === 'string' && /[A-Za-z]{3}/.test(s) && (FREE_TEXT_KEYS.has(key) || !/^[a-z][a-z_]*$/.test(s))
export function walk(node, visit, key = '', keys = TRANSLATABLE_KEYS) {
  if (typeof node === 'string') { if (keys.has(key) && isProse(node, key)) visit(node, key); return }
  if (Array.isArray(node)) { for (const x of node) walk(x, visit, key, keys); return }
  if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) { if (!SKIP_KEYS.has(k)) walk(v, visit, k, SUBTREE_KEYS[k] ?? keys) }
}
export const collectStrings = (node, into) => { walk(node, (s) => into.add(s)); return into }

/**
 * Long prose is translated per sentence, so boilerplate sentences repeated across hundreds of claims are translated once.
 * Splits only after a word of 3+ characters ("c. 1355", "tr.", "p. 26" stay joined).
 */
export const splitSentences = (s) => s.split(/(?<=[A-Za-z0-9)\u2019'"]{3}[.!?])\s+(?=[A-Z"'(\u2018])/)
export function translateString(s, dict) {
  if (dict[s]) return dict[s]
  const parts = splitSentences(s)
  return parts.length > 1 && parts.some((p) => dict[p]) ? parts.map((p) => dict[p] ?? p).join(' ') : s
}
/** Returns a copy of `node` with every translatable string replaced by its translation (unknown strings stay English). */
export function translateTree(node, dict, key = '', keys = TRANSLATABLE_KEYS) {
  if (typeof node === 'string') return keys.has(key) && isProse(node, key) ? translateString(node, dict) : node
  if (Array.isArray(node)) return node.map((x) => translateTree(x, dict, key, keys))
  if (node && typeof node === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(node)) out[k] = SKIP_KEYS.has(k) ? v : translateTree(v, dict, k, SUBTREE_KEYS[k] ?? keys)
    return out
  }
  return node
}
