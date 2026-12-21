import type { Perspective } from '../lib/types'
import type { Lang } from './index'

/** Czech display names for perspectives. The historical data itself (claims, sources) is kept in English; only these labels are localised. */
const CS: Record<string, [string, string]> = {
  greek: ['Starověké Řecko', 'Starověké Řecko (řecky mluvící svět)'],
  rome: ['Řím', 'Římská republika a císařství'],
  'han-china': ['Říše Chan', 'Čína za dynastie Chan'],
  abbasid: ['Abbásovský chalífát', 'Abbásovský chalífát (a jeho geografové)'],
  'latin-europe': ['Latinská Evropa', 'Latinská křesťanská Evropa'],
  norse: ['Seveřané', 'Severští mořeplavci severního Atlantiku'],
  'medieval-peasants': ['Středověcí rolníci', 'Středověcí latinsko-evropští rolníci'],
  ptolemy: ['Ptolemaios', 'Klaudios Ptolemaios'],
  'al-idrisi': ['al-Idrísí', 'Muhammad al-Idrísí'],
  columbus: ['Kolumbus', 'Kryštof Kolumbus'],
  'all-peoples': ['Souhrn', 'Souhrn: perspektivy všech společenství'],
  herodotus: ['Hérodotos', 'Hérodotos z Halikarnassu'],
  'marco-polo': ['Marco Polo', 'Marco Polo'],
  pigafetta: ['Pigafetta', 'Antonio Pigafetta'],
  'zhang-qian': ['Čang Čchien', 'Čang Čchien'],
  mexica: ['Mexikové', 'Mexikové (Tenochtitlán a Trojspolek)'],
  inca: ['Inkové', 'Inkové (Tawantinsuyu)'],
  pochteca: ['Pochtekové', 'Pochtekové (dálkoví obchodníci z Tlatelolca a Tenochtitlánu)'],
  'zhao-rugua': ['Čao Ru-kua', 'Čao Ru-kua'],
  'song-maritime-china': ['Námořní Čína doby Sung', 'Čínští námořní úředníci a obchodníci doby Sung'],
  'ibn-battuta': ['Ibn Battúta', 'Ibn Battúta'],
  'egypt-old-kingdom': ['Egypt Staré říše', 'Egypt ve Staré říši (3.–6. dynastie)'],
  harkhuf: ['Harchuf', 'Harchuf, vůdce karavan (6. dynastie)'],
  'egypt-new-kingdom': ['Egypt Nové říše', 'Egypt v Nové říši (18.–20. dynastie)'],
  assyria: ['Asýrie', 'Asýrie (střední a novoasyrské královské záznamy)'],
  'society-islands-navigators': ['Mořeplavci Společenských ostrovů', 'Mořeplavci a informátoři ze Společenských ostrovů (zaznamenaní 1769–70)'],
  tupaia: ['Tupaia', 'Tupaia z Raiatey'],
  'james-cook': ['James Cook', 'James Cook'],
  humboldt: ['Alexander von Humboldt', 'Alexander von Humboldt'],
  faxian: ['Fa-sien', 'Fa-sien'],
  xuanzang: ['Süan-cang', 'Süan-cang'],
  'radhanite-routes': ['Židovští kupci v Knize cest', 'Židovští kupci v Knize cest'],
  'island-informants': ['Karibští průvodci a lidé na kánoích', 'Karibští průvodci a lidé na kánoích'],
  'copan-court': ['Copánský dvůr na stéle A', 'Copánský dvůr na stéle A'],
  'xingu-road-users': ['Uživatelé cest na horním Xingu', 'Uživatelé cest na horním Xingu'],
  'prague-market': ['Obchodníci na pražském trhu', 'Obchodníci na pražském trhu'],
  'sahara-couriers': ['Saharští obchodníci, poslové a průvodci', 'Saharští obchodníci, poslové a průvodci'],
  'diu-seafarers': ['Mořeplavci z gudžarátského Díú', 'Mořeplavci z gudžarátského Díú'],
  'swahili-shipping': ['Posádky a ostrovní obchodníci svahilského pobřeží', 'Posádky a ostrovní obchodníci svahilského pobřeží'],
  'aden-quays': ['Obchodníci v přístavu Aden', 'Obchodníci v přístavu Aden'],
  'pegu-shippers': ['Zásobovací lodě z Pegu', 'Zásobovací lodě z Pegu'],
  'melaka-sailors': ['Námořní komunity v Malacce', 'Námořní komunity v Malacce'],
  'port-interpreters': ['Posádky člunů a tlumočníci roku 1498', 'Posádky člunů a tlumočníci roku 1498'],
  'tuki-chart': ['Tukiho mapa na ostrově Norfolk', 'Tukiho mapa na ostrově Norfolk'],
  'wangal-voyage': ['Yemmerrawanne a Bennelong', 'Yemmerrawanne a Bennelong'],
  'yolngu-testimony': ['Vzpomínky Yolŋu na Makasary', 'Vzpomínky Yolŋu na Makasary'],
  'sakha-carriers': ['Sachští přepravci a dodavatelé koní', 'Sachští přepravci a dodavatelé koní'],
  'bering-letters': ['Píšící si lidé z obou stran Beringova průlivu', 'Píšící si lidé z obou stran Beringova průlivu'],
}
export function perspectiveName(p: Pick<Perspective, 'id' | 'name' | 'shortName'>, lang: Lang): { shortName: string; name: string } {
  const c = lang === 'cs' ? CS[p.id] : undefined
  return c ? { shortName: c[0], name: c[1] } : { shortName: p.shortName, name: p.name }
}
export const CS_PERSPECTIVE_IDS = Object.keys(CS)
