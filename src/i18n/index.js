import { en } from './en';
import { cs } from './cs';
export const LANGS = [{ id: 'en', label: 'English' }, { id: 'cs', label: 'Čeština' }];
const dicts = { en, cs };
export function makeT(lang) {
    return (key) => dicts[lang][key] ?? en[key] ?? key;
}
