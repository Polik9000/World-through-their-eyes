// Historical cases on the real data: what people of a place could know about the world and, above all, what they could not.
// Every row gives a historical reason. A "no" never claims that the information was impossible. It says that the atlas has no mechanism for it and must not
// pretend to have one, neither as an estimate for the region nor as a record about any place inside it. knowledge-history.test.ts checks every row, and
// scripts/knowledge/ asks the same questions of the former engine and of other parameters.
import type { RoleId } from '../../src/lib/roles'
import { AMERICAS, AFRICA, ASIA, EUROPE, OCEANIA, OLD_WORLD, type Place } from './atlas-world'

export const ROLE: Record<string, RoleId> = { c: 'commoner', m: 'merchant', t: 'traveller', o: 'official', s: 'scholar' }
const ALL = 'cmtos'
/** Place, years, occupations, regions, expected answer (the beginning of it), reason. */
export type Row = [place: Place, years: number[], roles: string, targets: string | string[], expected: string, why: string]

export const CASES: [title: string, rows: Row[]][] = [
  ['People who dealt with each other knew of each other', [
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
  ]],
  ['A chain of partners does not carry knowledge from end to end', [
    ['London', [-790, -300], ALL, 'italy nile-egypt levant anatolia mesopotamia balkans-greece maghreb-libya', 'no', 'tin passed through many hands. The former model gave a merchant all of these'],
    ['Rome', [100], ALL, 'west-african-coast korea japan new-guinea', 'no', 'nobody on the way told of them'],
    ['Luoyang', [100], 'cm', 'italy iberia gaul-france arabia nile-egypt', 'no', 'silk changed hands in Parthia and India'],
    ['Luoyang', [200], 'm', 'central-asia-steppe mongolian-plateau', 'hypothetical network', 'one middleman away, so never more than possible'],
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
  ]],
  ['News that came with an office or an envoy stays with those who served', [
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
  ]],
  ['No anachronisms', [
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
  ]],
  ['The end of a contact is not forgetting, and memory is not forever', [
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
  ]],
  ['Texts, maps and traditions outlast memory for those who could use them', [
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
  ]],
  ['Settlers remember where they came from, others do not inherit it', [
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
  ]],
  ['Documented losses and refusals', [
    ['Sendai', [1600], ALL, 'iberia italy central-mexico', 'no', 'the embassy sailed in 1613'],
    ['Sendai', [1621, 1625], 'o', 'iberia italy central-mexico', 'probable', 'Hasekura had come home in 1620'],
    ['Sendai', [1650], 's', 'iberia italy central-mexico', 'no', 'contacts with Catholic lands were forbidden and the embassy hushed up'],
    ['Sendai', [1700, 1880], 'o', 'iberia italy central-mexico', 'hypothetical record', 'the papers stayed in the domain’s archive'],
    ['Sendai', [1625, 1700, 1880], 'cm', 'iberia italy central-mexico', 'no', 'nobody told them'],
  ]],
  ['Contacts belong to those who had them', [
    ['Mandan', [1700], ALL, 'british-isles gaul-france iberia', 'no', 'no trader had come yet'],
    ['Mandan', [1791], 'm', 'british-isles gaul-france', 'hypothetical network_extended', 'fur traders in the villages, their homelands one step further'],
    ['Mandan', [1791], 'co', 'british-isles gaul-france', 'no', 'not everybody dealt with them'],
    ['Kongo', [1500, 1600], 'c', 'iberia', 'no', 'the documented letters were the king’s'],
    ['Kilwa', [1200], 'c', 'madagascar', 'no', 'the voyages were the merchants’'],
    ['Kyiv', [1000], 'c', 'scandinavia anatolia balkans-greece', 'no', 'the river road belonged to merchants and the prince’s men'],
  ]],
  // Frozen labels for comparisons only. Historical numerical extracts are excluded from this release.
  ['After 1800 the region decides, not a fixed lead of one occupation over another', [
    ['London', [1819], 'c', 'horizon-asia', 'no', 'legacy calibration at a410e3c'],
    ['London', [1820, 1900], 'c', 'horizon-asia', 'hypothetical information', 'legacy calibration at a410e3c'],
    ['London', [1950, 2026], 'c', 'horizon-asia', 'probable information', 'legacy calibration at a410e3c'],
    ['Rome', [1900, 1930], 'c', 'horizon-asia', 'hypothetical information', 'legacy calibration at a410e3c'],
    ['Rome', [1950, 2026], 'c', 'horizon-asia', 'probable information', 'legacy calibration at a410e3c'],
    ['Kyoto', [1870], 'c', 'horizon-africa', 'no', 'legacy calibration at a410e3c'],
    ['Kyoto', [1900, 1950], 'c', 'horizon-africa', 'probable information', 'legacy calibration at a410e3c'],
    ['Moscow', [1900], 'c', 'horizon-africa', 'hypothetical information', 'legacy calibration at a410e3c'],
    ['Moscow', [1940], 'c', 'horizon-africa', 'probable information', 'legacy calibration at a410e3c'],
    ['Sydney', [1850], 'c', 'horizon-africa', 'no', 'legacy calibration at a410e3c'],
    ['Sydney', [1900], 'c', 'horizon-africa', 'probable information', 'legacy calibration at a410e3c'],
    ['Cusco', [1900], 'cmt', 'horizon-asia', 'no', 'legacy calibration at a410e3c'],
    ['Cusco', [1970], 'c', 'horizon-asia', 'probable information', 'legacy calibration at a410e3c'],
    ['Delhi', [1900], 'cmt', 'horizon-africa', 'no', 'legacy calibration at a410e3c'],
    ['Delhi', [1950, 2000], 'c', 'horizon-africa', 'hypothetical', 'legacy calibration at a410e3c'],
    ['Timbuktu', [1900], 'cmt', 'horizon-asia', 'no', 'legacy calibration at a410e3c'],
    ['Timbuktu', [1950, 2020], 'c', 'horizon-asia', 'hypothetical information', 'legacy calibration at a410e3c'],
    ['Kabul', [1900], 'cmt', 'horizon-africa', 'no', 'legacy calibration at a410e3c'],
    ['Kabul', [2020], 'c', 'horizon-africa', 'hypothetical', 'legacy calibration at a410e3c'],
    ['Addis Ababa', [1950], 'cm', 'horizon-asia', 'no', 'legacy calibration at a410e3c'],
    ['Addis Ababa', [1980], 'c', 'horizon-asia', 'no', 'ETH 12.3943% below 20%. Do not use SOM 26.1404%.'],
    ['Addis Ababa', [1980], 'm', 'horizon-asia', 'hypothetical information', 'ETH above merchant threshold of 10%'],
    ['Addis Ababa', [2000], 'c', 'horizon-asia', 'hypothetical information', 'legacy calibration at a410e3c'],
    ['Kongo', [1900], ALL, 'horizon-asia', 'no', 'legacy calibration at a410e3c'],
    ['London', [1840], ALL, 'horizon-antarctica', 'no', 'legacy calibration at a410e3c'],
    ['London', [1850], 's', 'horizon-antarctica', 'hypothetical', 'legacy calibration at a410e3c'],
    ['London', [1914], 'c', 'horizon-antarctica', 'no', 'legacy calibration at a410e3c'],
    ['London', [1915, 1960], 'c', 'horizon-antarctica', 'hypothetical', 'legacy calibration at a410e3c'],
    ['London', [1980], 'c', 'horizon-antarctica', 'probable', 'legacy calibration at a410e3c'],
  ]],
]

// Regression expectations for the open data build. Keep all original inputs and
// compare engines against CASES above, including the superseded expectations.
export const releaseCases: typeof CASES = CASES.map(([title, rows]) => [title, rows.flatMap((row): Row[] => {
  const [place, years, roles, targets, expected] = row
  if (place === 'Athens' && targets === 'gaul-france') return [[place, years, roles, targets, 'hypothetical network', 'Attic pottery is not evidence for the knowledge of all Athenian merchants']]
  if (place === 'Tahiti' && years[0] === 900) return [[place, years, roles, targets, 'no', 'before the shorter settlement chronology used for this route']]
  if (place === 'Calicut' && years[0] === 1300 && targets === 'south-china') return [[place, years, roles, targets, 'hypothetical network', 'before the local port witness of 1342']]
  // The earlier labels stay in CASES for comparison. These replacements test
  // explicit evidence constraints, not the historical truth of any estimate.
  // Keep the original questions. A network without pair-level support can
  // explain a hypothesis. A separate local route can still be stronger.
  if (title.startsWith('People who dealt') && roles === 'm' && expected.startsWith('probable') &&
      ['London','Carthage','Luoyang','Constantinople','Timbuktu','Kilwa','Great Zimbabwe',
        'Cahokia','Chaco Canyon','Tenochtitlan','Cusco','Merida'].includes(place)) {
    const near = ['Carthage/italy', 'Carthage/balkans-greece', 'Kilwa/zambezi-southeast-africa',
      'Merida/oaxaca-veracruz', 'Tenochtitlan/oaxaca-veracruz']
    return years.flatMap(y => (typeof targets === 'string' ? targets.split(' ') : targets).map((t): Row => {
      const local = near.includes(place + '/' + t) || (place === 'London' && y === -300)
      if (local) return [place,[y],roles,t,'probable adjacent','separate estimate from nearby land']
      if (place === 'Kilwa' && t === 'arabia') return [place,[y],roles,t,'no regional link','Muza crews are not evidence of the reverse view from Kilwa, prayer still supplies Mecca']
      if (place === 'Luoyang') return [place,[y],roles,t,'hypothetical information','dated channel takes priority at equal strength']
      return [place,[y],roles,t,'hypothetical network','the route lacks specific evidence for a stronger claim']
    }))
  }
  if (place === 'Philadelphia' && expected === 'probable memory' && targets === 'british-isles') return [
    [place,years,roles,targets,'hypothetical information','the succession link does not establish probable local retention'],
  ]
  if (place === 'Adulis' && targets === 'nile-egypt') return [
    [place, years, roles, targets, 'hypothetical network_extended', 'the Punt leg no longer spans four millennia. Only the weaker Indian Ocean path remains'],
  ]
  if (place === 'Tenochtitlan' && years[0] === 1530 && targets === 'maya-yucatan') return [
    [place, years, roles, targets, 'hypothetical adjacent', 'a successor label alone cannot establish continued professional knowledge'],
  ]
  if (place === 'Paris' && roles === 's' && targets === 'khanbaliq hangzhou') return [
    [place, years, roles, 'khanbaliq', expected, row[5]],
    [place, years, roles, 'hangzhou', 'no', 'PR #25 reopened the passage for Hangzhou'],
  ]
  if (expected === 'probable record' && ((place === 'Rome' && targets === 'thule') ||
      (place === 'Aotearoa' && targets === 'eastern-polynesia') || (place === 'Baghdad' && targets === 'mecca'))) {
    return years.map((y): Row => {
      const gap = place === 'Rome' || (place === 'Aotearoa' ? y === 1500 || y === 1900 : y === 1700)
      return [place, [y], roles, targets, gap ? 'hypothetical record' : expected, gap ? 'over a century since a trace' : row[5]]
    })
  }
  if (place === 'Baghdad' && years[0] === 1270) return [
    [place, years, 'mo', targets, 'no', 'PR #25 limits the reports to 851. Ending the caliphate cannot renew them.'],
    [place, years, 's', targets, 'hypothetical record', 'only a separate reading tradition may supply this estimate'],
  ]
  if (row[5] !== 'legacy calibration at a410e3c') return [row]
  return years.map((y): Row => {
    if ((y === 1950 && ['London','Rome','Kyoto'].includes(place)) || (place === 'Cusco' && y === 1970))
      return [place,[y],roles,targets,'hypothetical information','schooling alone precedes the stronger regional window']
    if ((place === 'Rome' && y === 1930) || (place === 'London' && y === 1900) || (place === 'Moscow' && y === 1940)) return [place,[y],roles,targets,'hypothetical information','Lee & Lee name exposure, independently of WIC']
    if (y < 1950) return [place,[y],roles,targets,'no','no statistical backdating before the open series']
    if (place === 'Timbuktu' && y === 1950) return [place,[y],roles,targets,'no','schooling below the threshold']
    return [place,[y],roles,targets,expected,'open series, current decade']
  })
})])
