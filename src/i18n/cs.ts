import type { Key } from './en'
// Partial Czech translation: shows how translations plug in. Missing keys fall back to English.
export const cs: Partial<Record<Key, string>> = {
  tagline: 'Jak si lidé představovali svět?',
  search: 'Hledat místa a historická jména', modeKnown: 'Známý svět', modeReconstruction: 'Rekonstrukce', modeActual: 'Skutečný svět', modeTransmission: 'Šíření', modeCompare: 'Porovnání',
  perspectives: 'Perspektivy', year: 'Rok', play: 'Přehrát', pause: 'Pozastavit', speed: 'Rychlost', prevEvent: 'Předchozí událost', nextEvent: 'Další událost', events: 'Události',
  draftBanner: 'Pracovní verze dat — citace nejsou recenzované. Každé tvrzení berte jako vodítko k ověření.',
  legend: 'Legenda', cls_visited: 'Navštíveno nebo přímo zmapováno', cls_reliable: 'Spolehlivé doložené informace', cls_indirect: 'Nepřímé zprávy', cls_mentioned: 'Zmíněno, špatně známo',
  cls_legendary: 'Legendární nebo spekulativní', cls_misconception: 'Doložený omyl', cls_documented_unknown: 'Doloženě neznámé', cls_no_evidence: 'Žádné dochované doklady',
  clsHint_no_evidence: 'Nic se nedochovalo. To NEZNAMENÁ, že to neznali.', gallery: 'Galerie map', compare: 'Porovnat', theme: 'Vzhled', light: 'Světlý', dark: 'Tmavý', language: 'Jazyk',
  about: 'O projektu a metodě', close: 'Zavřít', overview: 'Přehled', sources: 'Prameny',
}
