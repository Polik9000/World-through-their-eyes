// The knowledge model on the real data: what people of a place could know about the world and, above all, what they could not.
// Every row gives a historical reason. A "no" never claims that the information was impossible. It says that the atlas has no mechanism for it and must not
// pretend to have one, neither as an estimate for the region nor as a record about any place inside it. Reasons for the rules themselves are in
// docs/KNOWLEDGE_DIFFUSION.md, the rules on an invented world in knowledge-graph, knowledge-memory and knowledge-schooling.
import { describe, expect, it } from 'vitest'
import { MODEL } from '../../src/lib/knowledge/model'
import { neighboursOf } from '../../src/lib/knowledge/neighbours'
import type { RoleId } from '../../src/lib/roles'
import { AFRICA, AMERICAS, answer, anythingAbout, ASIA, EUROPE, observe, OCEANIA, OLD_WORLD, PLACES, S, type Place } from '../fixtures/atlas-world'

const ROLE: Record<string, RoleId> = { c: 'commoner', m: 'merchant', t: 'traveller', o: 'official', s: 'scholar' }
const ALL = 'cmtos'
/** Place, years, occupations, regions, expected answer (the beginning of it), reason. */
type Row = [place: Place, years: number[], roles: string, targets: string | string[], expected: string, why: string]
const list = (t: string | string[]) => (typeof t === 'string' ? t.split(' ') : t)
const label = (t: string | string[]) => (list(t).length > 8 ? `${list(t).length} regions` : list(t).join(', '))

function check([place, years, roles, targets, expected]: Row) {
  const wrong: string[] = []
  for (const year of years) for (const r of roles) {
    const o = observe(PLACES[place], year, ROLE[r])
    if (!o) { wrong.push(`${year}: nobody lives here`); continue }
    if (expected === 'no') { const known = anythingAbout(o, list(targets)); if (known.length) wrong.push(`${year} ${ROLE[r]} knows ${known.join(', ')}`); continue }
    for (const t of list(targets)) { const got = answer(o, t); if (!got.startsWith(expected)) wrong.push(`${year} ${ROLE[r]} ${t}: ${got}`) }
  }
  expect(wrong).toEqual([])
}
const table = (title: string, rows: Row[]) => describe(title, () => {
  it.each(rows.map(r => [`${r[0]} ${r[1].join(', ')} [${r[2]}] ${label(r[3])}: ${r[4]} (${r[5]})`, r] as const))('%s', (_, row) => check(row))
})

table('People who dealt with each other knew of each other', [
  ['London', [-790, -300], 'm', 'gaul-france', 'probable network', 'metal crossed the Channel'],
  ['Tyre', [-700], 'm', 'iberia', 'probable network', 'Phoenician colonies in southern Spain'],
  ['Athens', [-590, -440], 'm', 'gaul-france', 'probable network', 'Massalia was a Greek city'],
  ['Carthage', [-300], 'm', 'iberia italy balkans-greece nile-egypt', 'probable network', 'Punic harbours traded with all of them'],
  ['Adulis', [100], 'm', 'nile-egypt', 'probable network', 'ships from Egypt called at Adulis'],
  ['Adulis', [100, 500], 'm', 'indus-punjab', 'hypothetical network', 'ships from Barygaza called at other ports of the Horn'],
  ['Luoyang', [100], 'm', 'tarim-dzungaria', 'probable network', 'the first leg of the road to the west'],
  ['Constantinople', [1000], 'm', 'italy mesopotamia nile-egypt', 'probable network', 'the city was the hinge of the eastern Mediterranean'],
  ['Timbuktu', [1200, 1300, 1400, 1500], 'm', 'maghreb-libya', 'probable network', 'caravans crossed the Sahara'],
  ['Kilwa', [1000, 1200], 'm', 'arabia zambezi-southeast-africa', 'probable network', 'the monsoon led to Arabia, coastal boats to Sofala'],
  ['Great Zimbabwe', [1400], 'm', 'swahili-coast', 'probable network', 'gold went out and glass beads came in through the coast'],
  ['Cahokia', [1100], 'm', 'southeast-woodlands great-lakes', 'probable network', 'sea shells and copper reached the city'],
  ['Chaco Canyon', [1050], 'm', 'northwest-mexico', 'probable network', 'macaws and copper bells came from the south'],
  ['Tenochtitlan', [1450, 1500], 'm', 'maya-yucatan oaxaca-veracruz', 'probable', 'the pochteca traded as far as the borders of the Maya'],
  ['Cusco', [1500], 'm', 'northern-andes chile-south-andes', 'probable', 'Inka roads led to both ends of the realm'],
  ['Merida', [1000, 1490], 'm', 'central-mexico oaxaca-veracruz central-america', 'probable network', 'canoes sailed round the peninsula'],
  ['Tahiti', [900], 'm', 'western-polynesia', 'probable network', 'voyages between the island groups'],
  ['Iceland', [1000, 1300], 'mt', 'greenland-coast', 'probable information', 'Greenland was settled from Iceland'],
  ['Iceland', [1000, 1300, 1700], 'mos', 'scandinavia', 'probable information', 'ships from Norway, later from Denmark'],
  ['Greenland', [1100, 1300], 'mos', 'iceland-faroe scandinavia', 'probable information', 'the royal ship sailed until 1369'],
  ['Bergen', [1250], 'm', 'iceland-faroe greenland-coast', 'probable information', 'the trade of the Norse islands went through Bergen'],
])

table('A chain of partners does not carry knowledge from end to end', [
  ['London', [-790, -300], ALL, 'italy nile-egypt levant anatolia mesopotamia balkans-greece maghreb-libya', 'no', 'tin passed through many hands. The former model gave a merchant all of these'],
  ['Rome', [100], ALL, 'west-african-coast korea japan new-guinea', 'no', 'nobody on the way told of them'],
  ['Luoyang', [100], 'cm', 'italy iberia gaul-france arabia nile-egypt', 'no', 'silk changed hands in Parthia and India'],
  ['Luoyang', [100], 'm', 'central-asia-steppe mongolian-plateau', 'hypothetical', 'one middleman away, so never more than possible'],
  ['Athens', [-430], ALL, 'north-china south-china korea japan', 'no', 'Herodotus knew of nobody beyond India'],
  ['Thebes', [-1450], ALL, 'deccan-south-india iberia british-isles north-china', 'no', 'no envoy or trader came from so far'],
  ['Babylon', [-1500, -700], ALL, 'iberia british-isles north-china south-china', 'no', 'beyond every partner of the region'],
  ['Adulis', [100], ALL, 'north-china south-china korea british-isles', 'no', 'the port lay in the middle of the chain, not at both ends'],
  ['Kyiv', [1000], ALL, 'north-china south-china korea japan ganges', 'no', 'the steppe was a chain of peoples, not one road'],
  ['Timbuktu', [1200, 1300, 1400], 'cm', 'italy british-isles central-europe scandinavia', 'no', 'Saharan gold reached Italy without the news travelling back'],
  ['Kilwa', [1000, 1200], 'cm', 'south-china north-china', 'no', 'Chinese bowls came through several ports'],
  ['Great Zimbabwe', [1400], ALL, 'arabia deccan-south-india south-china', 'no', 'beads and porcelain changed hands on the coast'],
  ['Kongo', [1200, 1300, 1400, 1480], ALL, 'iberia maghreb-libya sahara west-african-coast italy', 'no', 'Diogo Cão reached the river in the 1480s'],
  ['Cahokia', [1100], ALL, 'central-mexico maya-yucatan oaxaca-veracruz central-america greater-antilles', 'no', 'the former model let its merchants "probably" know Mexico'],
  ['Chaco Canyon', [1050], ALL, 'central-mexico maya-yucatan mississippi-valley', 'no', 'cacao came from the far south through other hands'],
  ['Tenochtitlan', [1450, 1500], ALL, 'central-andes mississippi-valley greater-antilles', 'no', 'no contact is known'],
  ['Cusco', [1500], ALL, 'central-america maya-yucatan central-mexico', 'no', 'coastal rafts brought no news of Mexico to Cusco'],
  ['Merida', [1000, 1490], ALL, 'greater-antilles southeast-woodlands', 'no', 'open sea, and no regular crossing is known'],
  ['Samoa', [-800, 600], ALL, 'hawaii new-zealand eastern-polynesia', 'no', 'the east was not settled yet'],
])

table('News that came with an office or an envoy stays with those who served', [
  ['Thebes', [-1350], 'o', 'mesopotamia anatolia levant', 'probable information', 'the letters found at Amarna'],
  ['Babylon', [-1350], 'o', 'nile-egypt', 'probable information', 'the other end of the same letters'],
  ['Thebes', [-1350], 'cmt', 'anatolia', 'no', 'letters between kings'],
  ['Babylon', [-1350], 'cmt', 'nile-egypt', 'no', 'letters between kings'],
  ['Thebes', [-1320], 'o', 'mesopotamia anatolia', 'probable memory', 'the last letters were not a generation old'],
  ['Athens', [-440], 'o', 'iran-plateau mesopotamia', 'probable information', 'embassies to Susa'],
  ['Luoyang', [-150], ALL, 'turan-afghanistan tarim-dzungaria', 'no', 'Zhang Qian had not come back yet'],
  ['Luoyang', [-100, 90], 'o', 'turan-afghanistan tarim-dzungaria', 'probable information', 'envoys and protectors general reported to the court'],
  ['Luoyang', [30, 120], 'o', 'turan-afghanistan', 'probable memory', 'the post had been given up, the men who held it were alive'],
  ['Rome', [-300], ALL, 'british-isles', 'no', 'Caesar landed in 55 BCE'],
  ['Rome', [-150], 'cmto', 'british-isles', 'no', 'Caesar landed in 55 BCE'],
  ['Rome', [98, 300], 'o', 'british-isles iberia gaul-france levant nile-egypt', 'probable information', 'governors were replaced every few years'],
  ['Rome', [420], 'o', 'british-isles', 'probable memory', 'the government of Britain had ended'],
  ['Baghdad', [790, 850], 'o', 'maghreb-libya', 'probable information', 'governors of the caliph'],
  ['Baghdad', [790, 850], 'c', 'maghreb-libya', 'no', 'the post brought its reports to the palace'],
  ['Baghdad', [930], 'o', 'maghreb-libya', 'probable memory', 'the Fatimids had ended the tribute in 909'],
])

table('No anachronisms', [
  ['Athens', [-590], ALL, 'iran-plateau indus-punjab', 'no', 'the Persians had not reached the Aegean yet'],
  ['Iceland', [950], ALL, 'greenland-coast', 'no', 'Erik the Red sailed in the 980s'],
  ['Seville', [1000, 1250, 1450, 1491], ALL, AMERICAS, 'no', 'Columbus came back in 1493'],
  ['Timbuktu', [1350, 1490], ALL, AMERICAS, 'no', 'no voyage across the Atlantic is documented'],
  ['Beijing', [1421, 1450], ALL, [...AMERICAS, ...OCEANIA], 'no', 'the Ming fleets reached East Africa, not America or Australia'],
  ['Kyoto', [1000, 1500], ALL, [...AMERICAS, ...OCEANIA], 'no', 'no contact'],
  ['Rome', [-300, 100, 800], ALL, [...AMERICAS, ...OCEANIA], 'no', 'no contact'],
  ['Tenochtitlan', [1200, 1500], ALL, OLD_WORLD, 'no', 'Cortés landed in 1519'],
  ['Cusco', [1000, 1500], ALL, OLD_WORLD, 'no', 'Pizarro came in 1532'],
  ['Philadelphia', [1000, 1500], ALL, OLD_WORLD, 'no', 'Lenape country, long before the first colony'],
  ['Salvador', [1000, 1480], ALL, OLD_WORLD, 'no', 'Cabral landed in 1500'],
  ['Hawaii', [1300, 1777], ALL, [...OLD_WORLD, ...AMERICAS], 'no', 'Cook arrived in January 1778'],
  ['Aotearoa', [1300, 1600], ALL, [...OLD_WORLD, ...AMERICAS], 'no', 'Tasman came in 1642'],
  ['Sydney', [1000, 1769], ALL, [...OLD_WORLD, ...AMERICAS], 'no', 'Cook landed in Botany Bay in 1770'],
  ['Tahiti', [1000, 1766], ALL, [...EUROPE, ...AFRICA, ...ASIA, ...AMERICAS], 'no', 'Wallis came in 1767'],
  ['Tasmania', [1000, 1640], ALL, [...OLD_WORLD, ...AMERICAS, 'new-zealand'], 'no', 'cut off by the sea'],
  ['Cape Town', [1000, 1480], ALL, [...EUROPE, ...ASIA, ...AMERICAS], 'no', 'Dias rounded the Cape in 1488'],
  ['London', [1700, 1772], ALL, 'horizon-antarctica', 'no', 'Cook first crossed the Antarctic Circle in 1773'],
  ['Moscow', [1600], ALL, 'horizon-north-america horizon-africa', 'no', 'Mercator’s atlas was translated there in 1637'],
  ['Seoul', [1401], ALL, [...AFRICA, ...EUROPE], 'no', 'the Kangnido map was drawn in 1402'],
  ['Cairo', [1832], ALL, 'horizon-north-america horizon-oceania', 'no', 'the first Arabic world atlas was printed in 1833'],
])

table('The end of a contact is not forgetting, and memory is not forever', [
  ['Hispaniola', [1492], ALL, 'iberia', 'no', 'nobody had come back from Spain yet'],
  ['Hispaniola', [1494], 'cmo', 'iberia', 'hypothetical information', 'the first Taíno returned with Columbus'],
  ['Hispaniola', [1501, 1550], 'cmo', 'iberia', 'hypothetical information', 'Spaniards and Taíno lived in the same households'],
  ['Calicut', [1300], 'm', 'south-china', 'probable network', 'Chinese ships came for pepper'],
  ['Calicut', [1400], 'c', 'south-china', 'hypothetical information', 'Ibn Battuta had seen Chinese junks in the harbour'],
  ['Calicut', [1440, 1463], 'c', 'south-china', 'hypothetical memory', 'the Ming voyages ended in 1433, those who had seen them lived on'],
  ['Calicut', [1464, 1490], 'c', 'south-china', 'no', 'a guess is not handed down to the next generation'],
  ['Calicut', [1440], 'm', 'south-china', 'probable memory', 'merchants had dealt with the Chinese themselves'],
  ['Constantinople', [1210], 'c', 'nile-egypt mesopotamia', 'hypothetical memory', 'the merchants of 1170 were gone after 1204, not the memory of them'],
  ['Constantinople', [1250], 'c', 'mesopotamia', 'no', 'nobody was left who had met them'],
  ['Malacca', [1515], 'c', 'arabia nile-egypt swahili-coast', 'hypothetical information', 'Tomé Pires lists the merchants in the port'],
  ['Malacca', [1540], 'c', 'arabia nile-egypt swahili-coast', 'hypothetical memory', 'Muslim merchants moved to other ports after the Portuguese conquest'],
  ['Malacca', [1600], 'c', 'nile-egypt swahili-coast', 'no', 'three generations later'],
  ['Tenochtitlan', [1530], 'm', 'maya-yucatan', 'probable memory', 'the atlas ends the trade of the pochteca with the conquest'],
  ['Tenochtitlan', [1540, 1560], 'o', 'iberia', 'probable memory', 'Nahua nobles had been at the Spanish court in 1528 and 1535'],
  ['Tenochtitlan', [1577], 'o', 'iberia', 'hypothetical memory', 'the next generation'],
  ['Baghdad', [1270], 'mos', 'china india', 'probable memory', 'the caliphate fell in 1258'],
  ['Baghdad', [1345], 'cmo', 'china', 'no', 'beyond living memory'],
  ['Tyre', [-500], 'm', 'iberia', 'hypothetical network', 'the colonies had declined and news came through Carthage'],
  ['Iceland', [1430], 'mt', 'greenland-coast', 'probable memory', 'the last ship had come back in 1410'],
  ['Iceland', [1500], 'c', 'greenland-coast', 'no', 'three generations later'],
  ['Greenland', [1380], 'mos', 'scandinavia iceland-faroe', 'probable memory', 'the last regular ship had sunk in 1369'],
  ['Greenland', [1420, 1440], 'cmos', 'scandinavia iceland-faroe', 'hypothetical memory', 'the last visitors left in 1410'],
  ['Kongo', [1500, 1641], 'o', 'iberia', 'probable information', 'letters and envoys'],
  ['Kongo', [1700], 'o', 'iberia', 'hypothetical memory', 'two generations later'],
  ['Philadelphia', [1790, 1800], 'c', 'british-isles', 'probable memory', 'emigrants from before the Revolution were still alive'],
])

table('Texts, maps and traditions outlast memory for those who could use them', [
  ['Athens', [-480], 's', 'indus-punjab arabia', 'hypothetical record', 'Hecataeus had described the coasts of Asia'],
  ['Athens', [-480], 'cm', 'indus-punjab arabia', 'no', 'his book was for the few'],
  ['Rome', [-300], 's', 'britain', 'no', 'Greek learning is documented in Rome from 240 BCE'],
  ['Rome', [-150], 's', 'britain', 'hypothetical record', 'Greek books on the tin islands and the voyage of Pytheas'],
  ['Rome', [1300], 's', 'thule', 'probable record', 'Isidore was one of the most copied books of the age'],
  ['Rome', [1300], 'c', 'thule', 'no', 'ordinary people did not read him'],
  ['Paris', [1200], 'o', 'thule', 'hypothetical record', 'officials might have had access to a library'],
  ['Paris', [1500, 1600], 's', 'khanbaliq hangzhou', 'hypothetical record', 'Marco Polo was copied and printed'],
  ['Paris', [1500, 1600], 'c', 'khanbaliq hangzhou', 'no', 'the book did not reach everybody'],
  ['Hangzhou', [1100], ALL, 'wussili-misr tsengpa-zanj', 'no', 'Zhao Rukuo wrote in 1225'],
  ['Hangzhou', [1230], 's', 'wussili-misr tsengpa-zanj', 'hypothetical record', 'his book names Egypt and the Zanj coast'],
  ['Hangzhou', [1230], 'c', 'wussili-misr tsengpa-zanj', 'no', 'a book for officials'],
  ['Kyoto', [1100], ALL, 'nalanda kucha', 'no', 'no dated copy of Xuanzang before the 12th century'],
  ['Kyoto', [1300, 1700], 's', 'nalanda kucha', 'hypothetical record', 'temples owned copies of Xuanzang'],
  ['Beijing', [1500, 1600], 'os', 'arabia swahili-coast', 'hypothetical record', 'sailing charts from the time of Zheng He'],
  ['Beijing', [1500, 1600], 'cm', 'arabia swahili-coast', 'no', 'the voyages had ended in 1433'],
  ['Beijing', [1601], ALL, 'horizon-north-america horizon-europe', 'no', 'Ricci’s map was printed in 1602'],
  ['Beijing', [1700], 's', 'horizon-north-america horizon-europe horizon-africa', 'hypothetical record', 'Jesuit maps and geographies'],
  ['Seoul', [1410, 1500, 1650], 'os', 'horizon-africa horizon-europe', 'hypothetical record', 'the Kangnido map, later the Jesuit ones'],
  ['Seoul', [1410, 1500, 1650], 'cmt', 'horizon-africa horizon-europe', 'no', 'the map stayed at court'],
  ['Moscow', [1650, 1750, 1850], 'os', 'horizon-north-america horizon-europe', 'hypothetical record', 'Mercator in 1637, printed geographies from 1710'],
  ['Moscow', [1650, 1750, 1850], 'cm', 'horizon-north-america horizon-europe', 'no', 'books of the court and the schools'],
  ['Constantinople', [1500], ALL, 'horizon-north-america', 'no', 'Piri Reis finished his map in 1513'],
  ['Constantinople', [1520, 1575], 'o', 'horizon-north-america', 'hypothetical record', 'world maps kept at the palace'],
  ['Constantinople', [1650, 1732, 1800], 's', 'horizon-north-america', 'hypothetical record', 'the History of the West Indies, then the press of Müteferrika'],
  ['Constantinople', [1520, 1650, 1800], 'cm', 'horizon-north-america', 'no', 'neither the palace nor the books were theirs'],
  ['Cairo', [1833, 1850], 's', 'horizon-north-america', 'hypothetical record', 'an atlas printed in Arabic'],
  ['Cairo', [1833, 1850], 'c', 'horizon-north-america', 'no', 'few could read it'],
  ['Iceland', [1700, 1800, 1950], 's', 'northeast-north-america', 'hypothetical record', 'the sagas were copied and printed'],
  ['Aotearoa', [1300, 1500, 1800, 1900], 's', 'eastern-polynesia', 'probable record', 'keepers of tradition knew Hawaiki'],
  ['Aotearoa', [1300, 1500, 1800, 1900], 'c', 'eastern-polynesia', 'hypothetical record', 'others heard the songs'],
  ['Arnhem Land', [1850, 1950], 's', 'wallacea', 'probable', 'Yolŋu songs still speak of the Makassan visitors'],
  ['Baghdad', [1000], 'c', 'mecca', 'hypothetical record', 'the direction of prayer'],
  ['Baghdad', [1500, 1700], 'cmos', 'mecca', 'probable record', 'the direction of prayer'],
  ['Timbuktu', [1300, 1500], 'cs', 'mecca', 'hypothetical record', 'part of the people were Muslims'],
  ['Kyiv', [980], ALL, 'jerusalem', 'no', 'Rus was baptised in 988'],
  ['Kyiv', [1000], 'cs', 'jerusalem', 'hypothetical record', 'a young church'],
  ['Kyiv', [1240], 'cs', 'jerusalem', 'probable record', 'the liturgy'],
])

table('Settlers remember where they came from, others do not inherit it', [
  ['Iceland', [900], 'cmos', 'scandinavia', 'probable origin', 'most settlers came from Norway'],
  ['Iceland', [900], 'c', 'british-isles', 'hypothetical origin', 'some came from Ireland and Scotland'],
  ['Greenland', [1000], 'c', 'iceland-faroe', 'probable origin', 'Erik the Red sailed from Iceland'],
  ['Greenland', [1460, 1700], ALL, 'iceland-faroe scandinavia northeast-north-america', 'no', 'the Inuit were not the heirs of the Norse'],
  ['Philadelphia', [1700, 1750], 'c', 'british-isles', 'probable origin', 'emigrants kept arriving'],
  ['Salvador', [1700], 'c', 'iberia west-african-coast angola-congo-south', 'hypothetical origin', 'settlers and enslaved people came from different places'],
  ['Salvador', [1700], 'mo', 'iberia', 'probable information', 'ships from Lisbon'],
  ['Cape Town', [1700], 'mo', 'central-europe', 'probable origin', 'the atlas counts the Netherlands to Central Europe'],
  ['Cape Town', [1700], 'c', 'central-europe madagascar', 'hypothetical origin', 'many inhabitants were enslaved people from elsewhere'],
  ['Sydney', [1789, 1800], 'cmos', 'british-isles', 'probable', 'the First Fleet'],
])

table('Documented losses and refusals', [
  ['Sendai', [1600], ALL, 'iberia italy central-mexico', 'no', 'the embassy sailed in 1613'],
  ['Sendai', [1621, 1625], 'o', 'iberia italy central-mexico', 'probable', 'Hasekura had come home in 1620'],
  ['Sendai', [1650], 's', 'iberia italy central-mexico', 'no', 'contacts with Catholic lands were forbidden and the embassy hushed up'],
  ['Sendai', [1700, 1880], 'o', 'iberia italy central-mexico', 'hypothetical record', 'the papers stayed in the domain’s archive'],
  ['Sendai', [1625, 1700, 1880], 'cm', 'iberia italy central-mexico', 'no', 'nobody told them'],
])

table('Contacts belong to those who had them', [
  ['Mandan', [1700], ALL, 'british-isles gaul-france iberia', 'no', 'no trader had come yet'],
  ['Mandan', [1791], 'm', 'british-isles gaul-france', 'hypothetical network_extended', 'fur traders in the villages, their homelands one step further'],
  ['Mandan', [1791], 'co', 'british-isles gaul-france', 'no', 'not everybody dealt with them'],
  ['Kongo', [1500, 1600], 'c', 'iberia', 'no', 'the documented letters were the king’s'],
  ['Kilwa', [1200], 'c', 'madagascar', 'no', 'the voyages were the merchants’'],
  ['Kyiv', [1000], 'c', 'scandinavia anatolia balkans-greece', 'no', 'the river road belonged to merchants and the prince’s men'],
])

// The figures are the shares of adults who had been to school, in Ethiopia before 2000 of those who could read (data/knowledge/modern-access.json).
table('After 1800 the region decides, not a fixed lead of one occupation over another', [
  ['London', [1819], 'c', 'horizon-asia', 'no', 'the model starts to rely on reading in 1820'],
  ['London', [1820, 1900], 'c', 'horizon-asia', 'hypothetical information', 'a fifth to a half could read or had been to school'],
  ['London', [1950, 2026], 'c', 'horizon-asia', 'probable information', 'nearly everybody had been to school'],
  ['Rome', [1900, 1930], 'c', 'horizon-asia', 'hypothetical information', '24 to 35% in the weaker country of the region'],
  ['Rome', [1950, 2026], 'c', 'horizon-asia', 'probable information', '52% and more'],
  ['Kyoto', [1870], 'c', 'horizon-africa', 'no', 'compulsory schooling came in 1872'],
  ['Kyoto', [1900, 1950], 'c', 'horizon-africa', 'probable information', '56% in 1900'],
  ['Moscow', [1900], 'c', 'horizon-africa', 'hypothetical information', 'between 13 and 32%'],
  ['Moscow', [1940], 'c', 'horizon-africa', 'probable information', '71% and more after the literacy campaign'],
  ['Sydney', [1850], 'c', 'horizon-africa', 'no', '49% in 1870 is not enough to assume the same a generation earlier'],
  ['Sydney', [1900], 'c', 'horizon-africa', 'probable information', '75%'],
  ['Cusco', [1900], 'cmt', 'horizon-asia', 'no', '5 to 6%'],
  ['Cusco', [1970], 'c', 'horizon-asia', 'probable information', '58% and more'],
  ['Delhi', [1900], 'cmt', 'horizon-africa', 'no', 'at most 3%'],
  ['Delhi', [1950, 2000], 'c', 'horizon-africa', 'hypothetical', '18 to 58%'],
  ['Timbuktu', [1900], 'cmt', 'horizon-asia', 'no', 'at most 6%'],
  ['Timbuktu', [1950, 2020], 'c', 'horizon-asia', 'hypothetical information', 'a third in the weakest country even today'],
  ['Kabul', [1900], 'cmt', 'horizon-africa', 'no', 'at most 8%'],
  ['Kabul', [2020], 'c', 'horizon-africa', 'hypothetical', '36% in the weakest country'],
  ['Addis Ababa', [1950], 'cm', 'horizon-asia', 'no', 'about 3% could read'],
  ['Addis Ababa', [1980], 'cm', 'horizon-asia', 'no', 'no newer figure, and the explanation says so'],
  ['Addis Ababa', [2000], 'c', 'horizon-asia', 'hypothetical information', '27%'],
  ['Kongo', [1900], ALL, 'horizon-asia', 'no', 'hardly any schools'],
  ['London', [1840], ALL, 'horizon-antarctica', 'no', 'long stretches of the coast were first followed in 1840–41'],
  ['London', [1850], 's', 'horizon-antarctica', 'hypothetical', 'readers of voyages'],
  ['London', [1914], 'c', 'horizon-antarctica', 'no', 'for general readers the model starts in 1915, after the expeditions of Amundsen and Scott'],
  ['London', [1915, 1960], 'c', 'horizon-antarctica', 'hypothetical', 'press reports, not yet the photograph of 1972'],
  ['London', [1980], 'c', 'horizon-antarctica', 'probable', 'the photograph of the whole Earth'],
])

describe('Distances are measured on the ground, by land or by sea', () => {
  const at = (lon: number, lat: number, year: number, role: RoleId) => observe({ lon, lat }, year, role)
  it('nobody in the far north knows the other side of the pole', () => {
    // The distance to a region whose outline crosses the date line used to be measured round the wrong side of the globe. People in Lapland then "lived near"
    // Arctic America, and even the documented mode gave merchants the records of Greenland.
    for (const [lon, lat] of [[26.4, 70.2], [20.4, 64.2], [10.4, 63.4]]) for (const year of [1000, 1200, 1400]) for (const role of ['commoner', 'merchant', 'traveller'] as const) {
      const o = at(lon, lat, year, role)!, strict = observe({ lon, lat }, year, role, 'attested')!
      for (const t of ['arctic-na', 'subarctic-canada', 'alaska-southwest', 'chukotka', 'pacific-northwest']) expect(answer(o, t), `${lon},${lat} ${year} ${role} ${t}`).toBe('no')
      for (const t of ['greenland', 'northeast-north-america']) expect(answer(strict, t), `${lon},${lat} ${year} ${role} ${t}`).toBe('no')
    }
  })
  it('the date line does not separate neighbours', () => {
    // 178°E belongs to north-eastern Siberia, 172°W to Chukotka, and they share a land border.
    expect(answer(at(178, 66.5, 1000, 'merchant'), 'chukotka')).toBe('probable adjacent')
    expect(answer(at(-172, 66, 1000, 'commoner'), 'chukotka')).toBe('hypothetical home')
    const next = neighboursOf(S, MODEL)
    expect(next.get('chukotka')).toContain('siberia-east')
    expect(next.get('western-polynesia')).toContain('melanesia')
    for (const [a, set] of next) for (const b of set) expect(next.get(b), `${a}–${b}`).toContain(a)
  })
  it('open sea is no neighbourhood, however close the outlines on the map are', () => {
    // New Caledonia and Australia, the Yucatan and Cuba, the Seram and Arnhem Land coasts
    for (const role of ['commoner', 'scholar', 'official'] as const) {
      expect(anythingAbout(at(165.5, -21.3, 1000, role), ['southeast-australia', 'northern-australia', 'new-zealand'])).toEqual([])
      expect(anythingAbout(at(-87.5, 21.2, 1000, role), ['greater-antilles', 'southeast-woodlands'])).toEqual([])
      expect(anythingAbout(at(136, -12.6, 1000, role), ['wallacea', 'maritime-southeast-asia', 'melanesia'])).toEqual([])
      expect(anythingAbout(at(146.6, -42, 1000, role), ['new-zealand', 'melanesia'])).toEqual([])
    }
  })
  it('a neighbour of a neighbour is not next door', () => {
    // Merchants went far, yet hearsay ends two everyday reaches beyond their own journeys.
    expect(anythingAbout(at(37.6, 55.75, 1200, 'merchant'), ['anatolia', 'iran-plateau', 'italy', 'iberia'])).toEqual([])
    expect(anythingAbout(at(-101.4, 47.3, 1200, 'merchant'), ['mid-atlantic', 'southwest', 'california-great-basin'])).toEqual([])
  })
})
