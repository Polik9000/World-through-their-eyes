import { en, type Key } from './en'
import { cs } from './cs'

export type Lang = 'en' | 'cs'
export const LANGS: { id: Lang; label: string }[] = [{ id: 'en', label: 'English' }, { id: 'cs', label: 'Čeština' }]
const dicts: Record<Lang, Partial<Record<Key, string>>> = { en, cs }

export function makeT(lang: Lang) {
  return (key: Key): string => dicts[lang][key] ?? en[key] ?? key
}
export type T = ReturnType<typeof makeT>
export type { Key }
