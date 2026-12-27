// Fixed before changing data or code. No imports from the atlas. Do not use for tuning.
// [id, longitude, latitude, year, role, acceptable keys, grades, mechanism, evidence, locator]
// h = hypothetical, p = probable. d (direct) only for matching local group, never for a proxy.
// "none" = chronology control (no positive signal), "ceiling" = no strong signal for this audience.
// Observation coordinates represent nearby land, not archaeological precision.
const US = ['mid-atlantic','northeast-woodlands','southeast-woodlands']
const korea = 'https://history.state.gov/countries/korea'
const ethiopia = 'https://history.state.gov/historicaldocuments/frus1904/ch64'
const cook = 'https://www.nps.gov/places/cook-landing-site.htm'
const print = 'https://www.loc.gov/item/18018461/'
const receipt = 'https://geniza.princeton.edu/en/documents/9058/'
const pacific = 'https://www.teaonews.co.nz/2019/07/09/uawa-nui-to-tahiti-nui-tracing-ancestral-ties-to-tupaia/'
export const sealed = [
 ['A1',34.62,40.02,-1269,'official',['nile-egypt','egypt'],'hp','court','Hattusa. Royal treaty, using the UN object date. Disputed absolute chronology.','https://www.un.org/ungifts/en/replica-peace-treaty-between-hattusilis-and-ramses-ii'],
 ['A2',43.15,36.36,-663,'official',['nile-egypt','egypt'],'hp','government','Nineveh. Assyrian campaign in Egypt, palace relief. Date approximate.','https://www.britishmuseum.org/sites/default/files/2024-05/Middle_East_Newsletter_Issue_7.pdf#page=8'],
 ['T4',103.83,36.06,313,'merchant',['oxus-region','turan-afghanistan'],'h','trade','Gansu, Sogdian letter II. Sender in the Lanzhou region, not proof of receipt in Samarkand. Approximate date.','https://depts.washington.edu/silkroad/texts/sogdlet.html'],
 ['B1',108.94,34.26,646,'scholar',['india','ganges','indus-punjab'],'hp','record','Chang’an. Xuanzang’s account following his return. Learned readers are a proxy.','https://www.bdkamerica.org/product/the-great-tang-dynasty-record-of-the-western-regions/'],
 ['T5',31.23,30.01,1134,'merchant',['arabia'],'hp','trade','Fustat. Traders from Aden bring news, later incorporated into a letter, PGP 9058. No assumption of the reverse.',receipt],
 ['T6',45,12.82,1510,'merchant',['nile-egypt','egypt'],'h','trade','Aden. Business letter to Egypt, early 16th c. Representative year, not an exact date.','https://geniza.princeton.edu/en/documents/6411/'],
 ['T7',31.24,30.04,1324,'merchant',['sahel-west','west-africa-sudan'],'h','encounter','Cairo. Musa’s stop and gold distribution. Traders are a proxy, not witnesses to a map of Mali.','https://82nd-and-fifth.metmuseum.org/toah/ht/07/afu.html'],
 ['P1',2.15,41.41,1493,'scholar',['hispaniola','cuba','greater-antilles'],'hp','record','Barcelona, printed return letter about the islands. Bibliographic proxy for readers.',print],
 ['I1',-71.97,-13.52,1525,'official',['quito','northern-andes'],'hpd','government','Cusco. Administrative route to Quito via Huanuco Pampa, pre-conquest sample.','https://www.metmuseum.org/es/toah/ht/08/sanc.html'],
 ['D8',-77.04,38.9,1824,'official',['atlantic-brazil','brazil-rio-bay'],'hp','court','Washington, credentials of Brazilian envoy.','https://history.state.gov/countries/brazil'],
 ['D9',-77.04,-12.05,1827,'official',US,'hp','court','Lima. Cooley presents credentials.','https://history.state.gov/countries/peru'],
 ['D10',126.66,37.48,1882,'official',US,'hp','court','Chemulpo, treaty. Korean delegates, not every official.',korea],
 ['D11',38.75,9.02,1903,'official',US,'hp','court','Addis Ababa, signature of commercial treaty.',ethiopia],
 ['C2',-77.04,38.9,1982,'official',['korea'],'hp','continuity','Washington, proclamation recalling 1882. Related to D10, not proof of a century of uninterrupted transmission.','https://www.govinfo.gov/content/pkg/STATUTE-96/pdf/STATUTE-96-Pg2740.pdf#page=4'],
 ['C3',178.24,-38.37,2019,'traveller',['matavai-bay-tahiti','eastern-polynesia'],'hp','continuity','Inland proxy near Uawa. Te Aitanga-a-Hauiti delegation renews links with Tahiti via memory of Tupaia. No inference about the intervening years.',pacific],
 ['S1',-1.89,52.48,2018,'commoner',['horizon-oceania'],'hp','school','Birmingham. English KS1 programme, seven continents, proxy for school exposure, not recall.','https://assets.publishing.service.gov.uk/media/5a7c1ecae5274a1f5cc75e97/PRIMARY_national_curriculum_-_Geography.pdf#page=2'],
 ['S2',152.99,-27.5,2014,'commoner',['horizon-south-america'],'hp','school','Brisbane. Queensland Year 4 sample, map of South America. Opportunity only.','https://www.qcaa.qld.edu.au/downloads/p_10/ac_sa_geog_yr4_sustaining_environ.pdf#page=16'],
 ['X1',2.15,41.41,1485,'scholar',['hispaniola','cuba','greater-antilles'],'','none','Before Iberian reports of the Greater Antilles. Paired with P1.',print],
 ['X2',-3.7,40.42,1750,'official',['hawaii','hawaiian-islands'],'','none','Madrid before recorded European contact with Hawaiʻi.',cook],
 ['X3',-159.44,22.07,1700,'traveller',['britain','british-isles'],'','none','Kauaʻi before recorded British contact. Reverse direction.',cook],
 ['X4',12.5,41.9,800,'merchant',['lanse-aux-meadows','northeast-north-america','northeast-woodlands'],'','none','Rome before securely attested Norse settlement in America.','https://whc.unesco.org/en/list/4/'],
 ['X5',173.1,-41.15,1600,'commoner',['central-europe','british-isles','britain'],'','none','South Island before recorded European encounter.','https://nzhistory.govt.nz/page/first-contact-between-maori-and-europeans'],
 ['R2',126.66,37.48,1882,'commoner',US,'h','ceiling','D10 does not license a strong public estimate of the US region.',korea],
 ['R3',38.75,9.02,1903,'commoner',US,'h','ceiling','D11 does not license a strong public estimate of the US region.',ethiopia],
]
