// Fixed before scoring. No engine imports, generated claims, school thresholds or exact tier labels.
// Each tuple asks for at least one regional signal, never for a specific level of confidence.
// A national reference is represented by the named feature or any of the listed core regions.
const US = ['mid-atlantic','northeast-woodlands','southeast-woodlands']
const japan = ['japan']
const versailles = 'https://en.chateauversailles.fr/discover/history/key-dates/'
const state = 'https://history.state.gov/countries/'
const proclamation = 'https://www.govinfo.gov/content/pkg/STATUTE-74/pdf/STATUTE-74-PgC61.pdf#page=3'
export const evidence = [
  // id, longitude, latitude, candidate years (all must match), audience, targets, observation, source
  ['T1',29.9,31.2,[1056,1061],'merchant',['italy','sicily'],'Alexandria, Avraham b. Farāḥ reports Sicilian shipping. Two possible dates for one letter.','https://geniza.princeton.edu/en/documents/2554/'],
  ['T2',45.0,12.82,[1147],'merchant',['deccan-south-india','india'],'Aden, Khalaf writes to Jurbattan about an exchange of goods.','https://geniza.princeton.edu/en/documents/4738/'],
  ['T3',13.36,38.11,[1050],'merchant',['nile-egypt','egypt'],'Palermo, goods from Egypt. Approximate midpoint, not a precisely dated letter.','https://geniza.princeton.edu/en/documents/5926/'],
  ['C1',31.23,30.01,[1212],'scholar',['gaul-france','gaul'],'Fustat, letter addressed to a cantor about French refugees. Learned recipient is a proxy.','https://genizahfragments.lib.cam.ac.uk/2021/06/18/refugee-week-2021-french-refugees-flee-to-egypt/'],
  ['D1',2.12,48.8,[1686],'official',['mainland-southeast-asia'],'Versailles receives the Siamese embassy.',versailles+'reception-ambassador-siam-1686'],
  ['D2',2.12,48.8,[1715],'official',['iran-plateau','persia'],'Versailles receives the Persian embassy.',versailles+'reception-ambassadors-persia-1715'],
  ['D3',-7.99,31.63,[1786],'official',US,'Marrakech, Moroccan treaty with the US.',state+'morocco'],
  ['D4',100.5,13.75,[1833,1836],'official',US,'Bangkok, treaty with the US and later exchange of ratifications. One paired case.',state+'thailand'],
  ['D5',139.63,35.47,[1854],'official',US,'Kanagawa, Japan signs with the US.',state+'japan'],
  ['D6',-77.04,38.9,[1860],'official',japan,'Washington, Japanese mission received at the White House.',proclamation],
  ['D7',-0.13,51.51,[1824],'official',['hawaii'],'London, visit by Liholiho and Kamāmalu. Court audience is a proxy for the local administration.','https://manoa.hawaii.edu/nhss/2019/07/18/aloha-%CA%BBino-%CA%BBoukou-la-1-i-europa/'],
  ['R1',-77.04,38.9,[1960],'official',japan,'US proclamation explicitly recalls the 1860 mission. Correlated with D6, no inference of continuous oral transmission.',proclamation],
]
export const controls = [
  ['N1',5.0,52.36,[1641],'merchant',['new-zealand'],'Near Amsterdam (~7 km east) before the first recorded Dutch encounter in New Zealand.','https://nzhistory.govt.nz/page/first-contact-between-maori-and-europeans'],
  ['N2',5.0,51.92,[1605],'merchant',['northern-australia'],'East of Rotterdam (~36 km) before the first recorded European contact with Australia.','https://www.nma.gov.au/defining-moments/resources/janszoon-maps-northern-australian-coast'],
  ['N3',-75.16,39.95,[1807],'scholar',['horizon-antarctica'],'Philadelphia before nineteenth-century sightings. Excludes conjectural southern lands.','https://www.antarctica.gov.au/about-antarctica/history/exploration-and-expeditions/australasian-antarctic-expedition/home-of-the-blizzard-book/appendix3/'],
]
