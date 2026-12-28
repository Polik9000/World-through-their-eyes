# Local perspective of the figure / Místní perspektiva panáčka

English first, česky níže. / Both versions describe the same model.

## English

**Scope of the experiment.** The default reconstruction has one current network leg. Turn on *Knowledge diffusion · experimental beta* in the figure details for relays, memory, retained sources and statistical education ranges. The following descriptions of those mechanisms refer to that option. Both settings use [the same group and site checks](KNOWLEDGE_DIFFUSION.md) in documentary mode.

### The idea

Place the figure anywhere in the world, pick a year, and the atlas shows the world as a **historically informed local inhabitant** of that place and time could have known it. It does not show the nearest famous traveller, and it never keeps the previous perspective when the place changes. The perspective is **derived** from place + year + role + evidence mode (`src/lib/figure.ts`); it is not stored and not patched by an effect, which is what caused the old bugs (see `docs/audits/LOCAL_PERSPECTIVE_REPORT.md`).

### Three separate layers

| Layer | Question | Data | Code |
|---|---|---|---|
| 1. Settlement and culture | Whose people lived here, in this year? | `data/settlement/{areas,zones,networks,islands,uninhabited}.json` | `src/lib/settlement.ts` (`locate`) |
| 2. Documented knowledge | What do surviving sources say this society knew? | existing `data/claims/*` | `src/lib/resolve.ts`, gated by role in `src/lib/local.ts` (`claimAccess`) |
| 3. Informed estimate | What would an ordinary local person *probably* have known, and what still outlived its source? | derived from layer 1 and the [knowledge model](KNOWLEDGE_DIFFUSION.md) in `data/knowledge/` | `src/lib/local.ts` (`buildObserver`), `src/lib/reach.ts`, `src/lib/knowledge/` |

Layer 1 knows nothing about knowledge; layer 2 is untouched by the model; layer 3 never writes into layer 2 and is marked as an estimate everywhere.

### Layer 1: settlement

* 95 **areas** (hand-drawn coarse polygons, clipped to the land mask at build time; modern borders are not used), each with phases of economy. Areas whose phases start after year -3000 (Hawaii 1000 CE, Aotearoa 1250 CE, Iceland 870 CE, Madagascar 400 CE, Eastern Polynesia 800 CE, ...) are "not yet settled" before that.
* 179 **named zones** (Mexica, Inca, Mississippian Cahokia, Athens, ...; certainty `core`, `probable`, `uncertain`; precedence; successor links such as Mexica → Nahua under New Spain) plus 248 **generic regional zones** generated per area and phase (`certainty: uncertain`, flagged *general regional model*). Zones overlap; when two named societies have equal standing the figure is `ambiguous` and the UI offers both. Near a transition the panel says so.
* 6 narrow **uninhabited** regions: Antarctica, the Greenland ice sheet, Arctic Svalbard, early Remote Melanesia, early Lesser Antilles and Bahamas. Deserts (the Sahara!) are inhabited. Open sea has no local perspective: the figure **stays where it was dropped**, a card says why, and offers a button to move it to a nearby modelled point (with Undo). Nothing moves automatically, so uninhabited places can be explored.
* 32 **island masks** (`data/settlement/islands.json`): the coarse land outline lacks many islands and atolls (Samoa, Chuuk, the Tuamotus, the Bahamas, ...). Each is an approximate disc (position and radius are rounded, `unreviewed`) around a real island; some carry a `settledFrom` of their own. Island regions (Polynesia, Micronesia, Melanesia, the Antilles) are **never** treated as land rectangles: open sea inside them has no inhabitants. The same masks build the map shapes of those regions, so a region never draws as its whole rectangle.
* Model range **-3000 … 2026**. Beyond it the app says "outside the model" instead of inventing a perspective.
* A sweep test (`tests/unit/settlement.test.ts`) checks every land point on a 2° grid in eight years: it resolves or is explicitly uninhabited.

### Layer 3: estimates, tiers, roles and position

The estimate depends on **where exactly the figure stands**, not only on its society (`buildObserver(..., pos)`).

1. **Reach.** Through 1800 the scale is `R = way of life × role` (`src/lib/reach.ts`): foragers 120 km, farmers 60, chiefdoms 100, states 150, pastoralists 350, maritime 300, mixed 120; times 1 for an ordinary inhabitant, 1.5 scholar, 2 official, 3 merchant or traveller. These are order-of-magnitude scales (an annual round of a foraging band, the catchment of a market, seasonal herding, coastal sailing), **not historical boundaries and not probabilities**; the panel rounds them and says so. Within `R` of the figure, as far as one can get from neighbour to neighbour, lie the immediate surroundings (first-hand). Hearsay reaches two everyday reaches further, but only regions next door to those surroundings or belonging to the same society. A distance alone is not a way for news to travel, and neither is open sea, except for seafaring societies within `R` and for everybody since 1801. More distant estimates require an exchange network, a dated contact, living memory or a record.
2. **Distance, not just membership.** Each area settled in that year gets its distance from the figure (0 = the figure stands in it). Two people of the same society hundreds or thousands of km apart therefore get different regions. An area much larger than `R` (more than 4R across) is lowered one step, because only part of it is within reach; the dashed **reach circle** on the map shows the actual immediate surroundings.
3. **Tiers by role:**

| Role | within R | hearsay from next door | direct partner in a network | second hand or at the edge of a network |
|---|---|---|---|---|
| Ordinary inhabitant | probable | hypothetical | – | – |
| Merchant | probable | hypothetical | probable | hypothetical |
| Traveller | probable | hypothetical | – | – |
| Official | probable | hypothetical | hypothetical | – |
| Scholar or reader | probable | hypothetical | hypothetical | – |

The table gives the highest permitted tier. Without a source for the specific leg, even a direct partner remains hypothetical. A separate local estimate can be stronger. Merchants, travellers and officials know the nearer regions of their own society as *probable* also beyond `R`. Dated contacts, memory and records have tiers of their own.

4. **Exchange networks are time-aware.** A network member (an area) has its own dates and a **contact level**: `attested` (needs references), `probable` (core default) or `hypothetical` (extended default; it caps the tier). A member is active only if the network, the member and the area's own settlement all cover the year, so the Pacific network reaches western Polynesia only from about -900, eastern Polynesia from 800, Hawaii from 1000, Aotearoa from 1250, and the Indian Ocean network Madagascar from 400. The validator rejects any network that links an area before it was settled, in all 18 networks. The figure takes part in a network only if an active member lies within its reach. A trade route is **not** knowledge of the whole route: people know the partners with whom they had a declared [link](KNOWLEDGE_DIFFUSION.md#news-travels-along-paths-that-are-possible-in-time), and at most one region behind them. No member is marked `attested` yet. Each leg in `data/knowledge/legs.json` specifies the direction of possible awareness. Only some have individual dates and sources. Group claims need checked passage support or expert review for the local documented-only mode.
5. **Documented knowledge is attested for a group, not for the person.** The model lets each role consider a community-accessible claim. Actual exposure is uncertain. Profession-bound claims reach merchants, officials, scholars or people living near the place; collective traditions reach officials and scholars or people living near. A claim recorded as one named person's own experience or work (`personally_experienced`, `personally_documented`) is **never** treated as documented knowledge of a typical official or scholar: it is "recorded for one person only", offered at most as a hypothesis (reconstruction mode) and absent in "documented only" mode. Wherever the model passes society-level knowledge to this person, the panel says "attested for the society ... that it reached this person is a modelled step".

Estimates are synthetic claims with `isReconstruction: true`, `evidenceType: reasoned_inference`, status `reconstructed`, a tier, the distance and the contact level. They have **no first-attestation date and no citation** (nothing in a source states them); general surveys of the region are listed only as background reading. They are excluded from `coverageStats`, from the evidence lists and citations of the record view, and from "documented only" mode. Compare mode works between reconstructed perspectives (without a place, a society is shown as a general picture, and the panel says so); any entry that rests on an estimate is flagged, drawn lighter and dashed, and listed under a separate relation.

### Travel and access to information

The model keeps 1800 as the last common baseline. From 1801, a region with an active final settlement phase receives an uncertain population proxy. No premodern economy, population identity, empire, source claim or exchange network is carried forward by that rule. The technical economy value `mixed` is a placeholder for these proxies. Travel uses the period scale below times the existing role factor. An area can still be inhabited without a named state. Conflicting histories and changes within the region remain unresolved.

| Inclusive years | Illustrative base km | Communication context |
|---|---:|---|
| 1801–1849 | 80 | Letters, migration, printed geography, uneven literacy |
| 1850–1899 | 110 | Steam transport, colonial administration, cable routes |
| 1900–1949 | 130 | Schooling, newspapers and later international radio |
| 1950–1989 | 160 | Decolonisation, broadcast news, television |
| 1990–2026 | 180 | International reporting, digital collections and unequal connectivity |

All five numbers are heuristic scenarios. They represent potential mobility. They do not measure actual journeys or the historical mean for a country. The same role may learn about a distant place without travelling. Each entry in `channels.json` has dates, one origin scope, targets, role tiers, bilingual context and bibliography keys. Named communities use zone IDs. Regional channels use the selected zone's areas. International examples are conditional and capped at hypothetical. There is no recursive diffusion. Contact with London cannot unlock a second route via Britain. When a contact ends, living memory keeps it for [one to three generations](KNOWLEDGE_DIFFUSION.md#the-end-of-a-contact-is-not-forgetting).

A traveller has the same mobility scale as a merchant. Travel alone gives no trade network membership. In Philadelphia in 1800 and 1806, letters support a hypothesis about Britain for a traveller. Political succession alone cannot strengthen that inference. Existing links with `rl=merchant` retain the merchant assumptions. Use `rl=traveller` for the separate travel scenario.

**Comparison.** A and B each use the same local calculation at the figure's coordinates, with their own year, role, access, evidence and diffusion. Each side can instead use a named source or a region without coordinates. Regional views omit site-specific reports. Documentary views bypass the local model. A missing observer leaves the side empty. The [comparison report](audits/COMPARE_2.md) describes the coast mask and examples.

With baseline access, an absent role means context only. Restricted access suppresses the information layer while preserving local distance, exchange and documentary evidence. Connected access can add hypotheses for general channels. The role list of a specific event or named audience stays closed. These are deliberately contrasting scenarios. They cannot establish reception, personal experience, literacy or comprehension. Only a source claim can count as documented. A date on a channel bounds a scenario and need not be the first or last year of a real connection. The [report](audits/FIGURE_2026.md) gives examples, caveats and comparisons.

### Modes and reliability

* **Probable reconstruction** combines direct records for eligible groups, indirect conclusions, probable estimates and hypotheses. An entry can attest a vague description with high confidence. Cyan conveys only broad awareness of a continent. The [regional model](MODERN.md) and [bounded contacts](CONTACTS.md) give the parameters and examples.
* **Documented only** applies group and role filters before ranking competing claims. It keeps only active, directly supported records. A scholarly generalisation, possible date, lapsed claim, personal report, synthetic estimate or communication channel cannot qualify on its own. This is separate from editorial passage review.
* **Placement** keeps full coordinates in the share link. When a point misses the land mask, the suggestion checks dated island centres and 24 bearings at distances of 1, 2, 4, 8, 16, 32 and 64 km before falling back to a one-degree grid within 2,000 km. A suggested position is a sample. It cannot certify the nearest historic settlement.
* Reliability (low / medium / higher, never "certain") rises with a core zone that has documented records and falls for generic regional models.

### Sources

Most sources named for areas, zones and networks are general surveys (`data/sources.json`, verification `unreviewed`); they show where a reader can start, not what an individual knew. The two late Great Plains exchange networks have specifically located historical background: [Hanson (1987)](https://digitalcommons.unl.edu/greatplainsquarterly/333/), [Parks Canada](https://www.parks.canada.ca/lhn-nhs/mb/forks/culture/histoire-history/contact) and [Hämäläinen](https://plainshumanities.unl.edu/encyclopedia/doc/egp.ha.042.html). The northern network begins conservatively in 1738, the southern one in 1786 (Comanche–New Mexican trade agreements). Britain/France and Iberia are **hypothetical distant contacts only**, respectively; the sources support contact and commerce, not knowledge of European geography. Earlier contacts existed; these start dates describe the conservative model, not first contact. Only the relevant Plains home area activates each of these two networks.

### Known gaps (honest list)

* Island masks are hand-entered approximations (disc position and radius, no survey); islands in the coarse land outline (for example Hawai'i, Tahiti, Madagascar) rely on that outline and the area's settlement phase. Per-island settlement dates exist only for the Bahamas.
* The reach scales are heuristics without a source; they were chosen to be conservative. No link in any exchange network is marked `attested` yet.
* Positions are used with area polygons that are themselves coarse (95 hand-drawn polygons); the reach circle is not clipped to land.
* Polygons are coarse; borders inside overlapping societies are approximate; many zones are `probable` with a single general survey.
* The Sahara, Amazon, Siberia, central Africa and much of Australia use generic or continent-scale zones with high uncertainty; Aboriginal Australia is modelled in five very large regional zones.
* Colonial transitions are staged for the Americas (Mexico 1521, Peru 1532, New France/British colonies, the United States 1776+), Cape, Sydney; elsewhere (West Africa 1800 range, South Asia, Southeast Asia) the transition is simplified.
* Tiers are a model, not a measurement. No expert has reviewed zones or ring assumptions.
* The model after 1800 is a regional approximation. Many places lack a locally researched communication link.

### Adding a place

Edit the generators' output files under `data/settlement/` (`areas.json`, `zones.json`, ...), run `npm run data:build` (validation checks bilingual names, years ≠ 0, ring closure, source ids, no individuals as documented perspectives) and `npm test` (the sweep catches gaps).

## Česky

**Rozsah experimentu.** Ve výchozí rekonstrukci je přístupný jeden aktuální síťový úsek. V detailu panáčka lze zapnout *Přenos znalostí · experimentální beta*. Následující popis zprostředkování, paměti, uchovaných záznamů a statistik vzdělávání platí pro tuto volbu. V režimu Pouze doložené se v obou případech uplatní [stejná kontrola skupiny a místa](KNOWLEDGE_DIFFUSION.md#česky).

### Myšlenka

Umístěte panáčka kamkoli na světě, zvolte rok a atlas ukáže svět tak, jak ho mohl znát **historicky informovaný místní obyvatel** toho místa a doby. Neukazuje nejbližšího slavného cestovatele a při změně místa si nikdy neponechá předchozí perspektivu. Perspektiva se **odvozuje** z místa + roku + role + režimu dokladů; neukládá se a nepřepisuje ji žádný efekt (příčinu starých chyb popisuje `docs/audits/LOCAL_PERSPECTIVE_REPORT.md`).

### Tři oddělené vrstvy

1. **Osídlení a kultura**: čí lidé zde v daném roce žili (`data/settlement/*`, `src/lib/settlement.ts`).
2. **Doložené znalosti**: co o znalostech této společnosti říkají dochované prameny (stávající `claims`, filtrované rolí).
3. **Informovaný odhad**: co by obyčejný místní člověk *pravděpodobně* znal (domovská oblast, sousedé, výměnné sítě) a co přežilo svůj zdroj v paměti, textech a tradicích ([model šíření a uchovávání znalostí](KNOWLEDGE_DIFFUSION.md#česky)).

### Úrovně, role a poloha

Odhad závisí na tom, **kde přesně panáček stojí**, nikoli jen na společnosti (`buildObserver(..., pos)`).

1. **Dosah.** Do roku 1800 platí `R = způsob života × role` (`src/lib/reach.ts`): lovci-sběrači 120 km, zemědělci 60, náčelnictví 100, státy 150, pastevci 350, námořníci 300, smíšené 120; krát 1 běžný obyvatel, 1,5 učenec, 2 úředník, 3 obchodník nebo cestovatel. Jde o řády (roční okruh tlupy, spádovost trhu, sezónní pastva, pobřežní plavba), **ne o historické hranice ani pravděpodobnosti**; panel čísla zaokrouhluje a říká to. Do vzdálenosti `R` leží bezprostřední okolí (z první ruky), pokud se tam dá dojít od souseda k sousedovi. Doslech sahá o dva běžné dosahy dál, ale jen do oblastí, které s tímto okolím sousedí nebo patří téže společnosti. Samotná vzdálenost zprávu nepřenese a širé moře také ne, s výjimkou námořních společností v rámci `R` a všech lidí od roku 1801. Pro vzdálenější místa je třeba výměnná síť, datovaný kontakt, živá paměť nebo záznam.
2. **Vzdálenost, ne jen příslušnost.** Každá v daném roce osídlená oblast má vzdálenost od panáčka (0 = panáček v ní stojí). Dva lidé téže společnosti vzdálení stovky či tisíce km proto dostanou různé oblasti. Oblast mnohem větší než `R` (přes 4R) se snižuje o stupeň, protože v dosahu je jen její část; čárkovaný **kruh dosahu** na mapě ukazuje skutečné bezprostřední okolí.
3. **Úrovně dle role** (tabulka výše v anglické části): okolí je pravděpodobné u všech, doslech hypotetický. U obchodníka vyžaduje pravděpodobný odhad vlastní pramen pro přímé spojení. Bez něj i při zapojení prostředníka připouští síť pouze hypotézu. Úředník a učenec znají přímé partnery hypoteticky, běžný obyvatel a cestovatel ze sítě nic. Lidé, které práce vodila po vlastní zemi (obchodník, cestovatel, úředník), znají její bližší oblasti pravděpodobně i za hranicí `R`. Datované kontakty, paměť a záznamy mají vlastní stupně.
4. **Výměnné sítě respektují čas.** Člen sítě (oblast) má vlastní data a **úroveň kontaktu**: `attested` (vyžaduje reference), `probable` (výchozí pro jádro) nebo `hypothetical` (výchozí pro rozšíření; omezuje úroveň odhadu). Člen je aktivní jen tehdy, když rok pokrývá síť, člen i osídlení oblasti: tichomořská síť tak sahá do západní Polynésie až od asi -900, východní od 800, na Havaj od 1000, na Nový Zéland od 1250; síť Indického oceánu na Madagaskar od 400. Validátor odmítne každou síť (kontrolováno všech 18), která oblast propojí dřív, než byla osídlena. Panáček je v síti jen tehdy, leží-li aktivní člen v jeho dosahu. Obchodní cesta **neznamená** znalost celé trasy: lidé znají partnery, se kterými měli uvedenou [vazbu](KNOWLEDGE_DIFFUSION.md#zprávy-putují-jen-cestami-které-jsou-možné-v-čase), a nejvýš jednu oblast za nimi. Žádný člen zatím není označen `attested`. Každá vazba v `data/knowledge/legs.json` udává směr možného povědomí. Jen část má vlastní dataci a prameny. Místní režim Pouze doložené vyžaduje u skupinového tvrzení ověřenou oporu v pasáži nebo odbornou kontrolu.
5. **Doložené znalosti jsou doložené pro skupinu, ne pro člověka.** Komunitní tvrzení může do odhadu vstoupit u každé role. Skutečné přijetí zůstává nejisté. Profesní tvrzení obchodníků, úředníků, učenců a lidí žijících poblíž; kolektivní tradice úředníků, učenců nebo lidí poblíž. Tvrzení zaznamenané jako zkušenost či dílo **jednoho jmenovaného člověka** (`personally_experienced`, `personally_documented`) se **nikdy** nepovažuje za doloženou znalost typického úředníka nebo učence: je „zaznamenáno jen pro jednoho člověka“, v rekonstrukci nejvýše hypotéza, v režimu „Pouze doložené“ chybí. Kde model předává znalost společnosti tomuto člověku, panel říká „doloženo pro společnost … že se dostala k tomuto člověku, je modelovaný krok“.

Odhady jsou syntetická tvrzení (`isReconstruction`), mají úroveň, vzdálenost a úroveň kontaktu, **nemají datum prvního doložení ani citaci**; obecné přehledy oblasti jsou uvedeny jen jako literatura k pozadí. Do `coverageStats`, citací ani režimu „Pouze doložené“ nevstupují. V porovnání bez zvoleného místa se společnost ukazuje jako obecný obraz (panel to uvádí).

### Cesty a přístup ke zprávám

Rok 1800 zůstává posledním rokem původního modelu. Od roku 1801 má každá z 95 oblastí obecnou regionální perspektivu s nízkou jistotou. Starší politické útvary, způsob obživy ani obchodní sítě se automaticky nepřenášejí. Odhad osobního pohybu používá násobek podle role a orientační základ 80, 110, 130, 160 a 180 km pro období začínající roky 1801, 1850, 1900, 1950 a 1990. Čísla jsou předpoklady scénářů. Přímou zkušenost konkrétního člověka z nich určit nelze.

Cestovatel má stejný dosah cest jako obchodník. Jeho účast v obchodní síti však vyžaduje další podklad. Ve Filadelfii v letech 1800 a 1806 podporují dopisy u cestovatele hypotézu o povědomí o Británii. Politické nástupnictví samo tuto jistotu nezvýší. Starší odkazy s `rl=merchant` zachovávají obchodníka. Samostatnou roli cestovatele určuje `rl=traveller`. Nastavení přístupu ke zprávám platí při porovnání pro obě místní perspektivy.

Přístup k dopisům, mapám, tisku, výuce, vysílání a internetu se počítá zvlášť. Vazba platí pro zvolené společenství, oblast nebo mezinárodní příklad v určitém období. Zpráva z jednoho přístavu neotevírá všechny jeho další kontakty. V betě může po konci vazby zprávu ještě [jednu až tři generace](KNOWLEDGE_DIFFUSION.md#konec-kontaktu-není-zapomenutí) držet živá paměť. Při volbě „Podle role“ rozhoduje tabulka u konkrétní vazby. „Bez přístupu“ vypne tuto vrstvu zpráv. Místní pohyb a výměnné sítě zůstanou. „Rozšířený přístup“ může doplnit hypotézy u obecných vazeb. U zvlášť vymezených událostí a skupin seznam rolí nerozšiřuje. Záznam o dostupnosti média nedokládá, kdo zprávu přijal nebo jí rozuměl. [Příklady, srovnání a limity](audits/FIGURE_2026.md).

**Porovnání.** Pro A i B se počítá stejná místní perspektiva podle souřadnic, roku, role, přístupu k informacím, režimu dokladů a přenosu. Každá strana může místo panáčka ukázat region bez místních vazeb vyžadujících konkrétní polohu nebo samostatnou perspektivu z pramenů. Když v daném místě model žádného člověka neurčí, zůstane jeho mapa bez znalostí. V porovnání je nabídka ručního přesunu omezená na 8 km. [Pobřeží a příklady](audits/COMPARE_2.md).

### Režimy

* **Pravděpodobná historická rekonstrukce** spojuje přímé doklady pro příslušnou skupinu, nepřímé závěry, pravděpodobné odhady a hypotézy. Tyrkysová označuje obecné povědomí o světadílu. [Vývoj po roce 1800](MODERN.md) a [přenos zpráv](CONTACTS.md) mají samostatné předpoklady.
* **Pouze doložené** vybírá před seřazením tvrzení jen přímé a časově aktivní doklady pro danou skupinu a roli. Odborná zobecnění, osobní zkušenosti jednotlivce a modelové odhady se tím vyloučí. Jde o jinou otázku než ověření pasáže.
* **Pobřeží** může být zjednodušené. Poblíž vybraného bodu se kontrolují také ostrovy a 24 směrů do vzdálenosti 64 km. Teprve poté se použije hrubší síť. Navržený přesun lze odmítnout nebo vrátit.

### Pokrytí a mezery

95 oblastí, 179 pojmenovaných zón, 248 obecných regionálních modelů, 18 výměnných sítí, 6 úzce vymezených neobydlených oblastí (Sahara je obydlená), 32 ostrovních masek (Samoa, Chuuk, Tuamotu, Bahamy, …): moře uvnitř ostrovních regionů není pevnina a panáček tam zůstává na místě s nabídkou přesunu (s Zpět). Model pokrývá roky -3000 … 2026; za nimi atlas hlásí, že je mimo model. Polygony jsou hrubé; většina zdrojů u odhadů jsou obecné přehledy; pro výměnné sítě Velkých planin po roce 1738 (sever) a 1786 (jih) jsou doplněny konkrétní historické zdroje, které dokládají obchodní kontakt, nikoli geografické znalosti Evropy; Britské ostrovy, Francie a Pyrenejský poloostrov se proto zobrazují podle sítě pouze jako vzdálené hypotézy; Austrálie, Amazonie, Sibiř a střední Afrika jsou modelovány velmi hrubě; žádný odborník zóny ani předpoklady neposuzoval.
