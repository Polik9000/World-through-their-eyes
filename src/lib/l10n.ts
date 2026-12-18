import { dataUrl } from './dataUrl'
// Czech overlay for the dataset text. The researched data stays English (and is the source of truth); a dictionary of
// English sentence -> Czech sentence is applied to the user-visible prose fields when the interface is Czech.
// Anything without a translation stays English, and a test (tests/unit/l10n.test.ts) keeps the dictionary complete.
import { translateTree } from './l10n-shared.mjs'

export type Dict = Record<string, string>
let dictPromise: Promise<Dict> | null = null
export const loadCsDict = (): Promise<Dict> => (dictPromise ??= fetch(dataUrl('cs.json')).then((r) => { if (!r.ok) throw new Error(`cs.json: ${r.status}`); return r.json() }))
export const translate = <T,>(node: T, dict: Dict | null): T => (dict ? (translateTree(node, dict) as T) : node)

let locale: 'en' | 'cs' = 'en'
export const setDataLocale = (l: 'en' | 'cs') => { locale = l }
export const dataLocale = () => locale
/** Wraps an on-demand loader so its result is translated when the interface is Czech. */
export function localized<T>(load: () => Promise<T>): () => Promise<T> {
  return async () => { const data = await load(); if (locale !== 'cs') return data; try { return translate(data, await loadCsDict()) } catch { return data } }
}
