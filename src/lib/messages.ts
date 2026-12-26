// Texts composed inside the engines (reasons, withheld notes) in the interface language set by the app; English by default.
import { makeT, type Key } from '../i18n'
import { dataLocale } from './l10n'

export function msg(key: Key, vars: Record<string, string | number> = {}): string {
  return makeT(dataLocale())(key).replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all))
}

/** Label key of a claim's knowledge type. */
export const clsKey = (type: string) => `cls_${type === 'indirect_report' ? 'indirect' : type}` as Key
