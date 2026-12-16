# Local perspective of the figure / Místní perspektiva panáčka

English first, česky níže. / Both versions describe the same model.

## English

### The idea

Place the figure anywhere in the world, pick a year, and the atlas shows the world as a **historically informed local inhabitant** of that place and time could have known it. It does not show the nearest famous traveller, and it never keeps the previous perspective when the place changes. The perspective is **derived** from place + year + role + evidence mode (`src/lib/figure.ts`); it is not stored and not patched by an effect, which is what caused the old bugs (see `docs/audits/LOCAL_PERSPECTIVE_REPORT.md`).

### Three separate layers

| Layer | Question | Data | Code |
|---|---|---|---|
| 1. Settlement and culture | Whose people lived here, in this year? | `data/settlement/{areas,zones,networks,islands,uninhabited}.json` | `src/lib/settlement.ts` (`locate`) |
| 2. Documented knowledge | What do surviving sources say this society knew? | existing `data/claims/*` | `src/lib/resolve.ts`, gated by role in `src/lib/local.ts` (`claimAccess`) |
| 3. Informed estimate | What would an ordinary local person *probably* have known? | derived from layer 1 (areas, adjacency, exchange networks) | `src/lib/local.ts` (`buildObserver`), `src/lib/reach.ts` |

Layer 1 knows nothing about knowledge; layer 2 is untouched by the model; layer 3 never writes into layer 2 and is marked as an estimate everywhere.

### Layer 1: settlement

* 95 **areas** (hand-drawn coarse polygons, clipped to the land mask at build time; modern borders are not used), each with phases of economy. Areas whose phases start after year -3000 (Hawaii 1000 CE, Aotearoa 1250 CE, Iceland 870 CE, Madagascar 400 CE, Eastern Polynesia 800 CE, ...) are "not yet settled" before that.
* 159 **named zones** (Mexica, Inca, Mississippian Cahokia, Athens, ...; certainty `core`, `probable`, `uncertain`; precedence; successor links such as Mexica → Nahua under New Spain) plus 153 **generic regional zones** generated per area and phase (`certainty: uncertain`, flagged *general regional model*). Zones overlap; when two named societies have equal standing the figure is `ambiguous` and the UI offers both. Near a transition the panel says so.
* 6 narrow **uninhabited** regions: Antarctica, the Greenland ice sheet, Arctic Svalbard, early Remote Melanesia, early Lesser Antilles and Bahamas. Deserts (the Sahara!) are inhabited. Open sea has no local perspective: the figure **stays where it was dropped**, a card says why, and offers a button to move it to the nearest inhabited place (with Undo). Nothing moves automatically, so uninhabited places can be explored.
* 32 **island masks** (`data/settlement/islands.json`): the coarse land outline lacks many islands and atolls (Samoa, Chuuk, the Tuamotus, the Bahamas, ...). Each is an approximate disc (position and radius are rounded, `unreviewed`) around a real island; some carry a `settledFrom` of their own. Island regions (Polynesia, Micronesia, Melanesia, the Antilles) are **never** treated as land rectangles: open sea inside them has no inhabitants. The same masks build the map shapes of those regions, so a region never draws as its whole rectangle.
* Model range **-3000 … 1800**. Beyond it the app says "outside the model" instead of inventing a perspective.
* A sweep test (`tests/unit/settlement.test.ts`) checks every land point on a 2° grid in eight years: it resolves or is explicitly uninhabited.

### Layer 3: estimates, tiers, roles and position

The estimate depends on **where exactly the figure stands**, not only on its society (`buildObserver(..., pos)`).

1. **Reach.** A scale `R = way of life × role` (`src/lib/reach.ts`): foragers 120 km, farmers 60, chiefdoms 100, states 150, pastoralists 350, maritime 300, mixed 120; times 1 for an ordinary inhabitant, 1.5 scholar, 2 official, 3 merchant. These are order-of-magnitude scales (an annual round of a foraging band, the catchment of a market, seasonal herding, coastal sailing), **not historical boundaries and not probabilities**; the panel rounds them and says so. Within `R` of the figure: immediate surroundings (first-hand); within `3R`: wider region (hearsay, kin, exchange); beyond: nothing, unless an exchange network applies.
2. **Distance, not just membership.** Each area settled in that year gets its distance from the figure (0 = the figure stands in it). Two people of the same society hundreds or thousands of km apart therefore get different regions. An area much larger than `R` (more than 4R across) is lowered one step, because only part of it is within reach; the dashed **reach circle** on the map shows the actual immediate surroundings.
3. **Tiers by role:**

| Role | within R | within 3R | network core | network extended |
|---|---|---|---|---|
| Ordinary inhabitant | probable | hypothetical | – | – |
| Merchant or traveller | probable | probable | probable | hypothetical |
| Official | probable | probable | hypothetical | – |
| Scholar or reader | probable | hypothetical | hypothetical | – |

4. **Exchange networks are time-aware.** A network member (an area) has its own dates and a **contact level**: `attested` (needs references), `probable` (core default) or `hypothetical` (extended default; it caps the tier). A member is active only if the network, the member and the area's own settlement all cover the year, so the Pacific network reaches western Polynesia only from about -900, eastern Polynesia from 800, Hawaii from 1000, Aotearoa from 1250, and the Indian Ocean network Madagascar from 400. The validator rejects any network that links an area before it was settled, in all 18 networks. The figure takes part in a network only if an active member lies within its reach. A trade route is **not** knowledge of the whole route. No link is marked `attested` yet: link-level sources have not been collected.
5. **Documented knowledge is attested for a group, not for the person.** A claim that was community-accessible reaches everyone; profession-bound claims reach non-commoners or people living near the place; collective traditions reach officials and scholars or people living near. A claim recorded as one named person's own experience or work (`personally_experienced`, `personally_documented`) is **never** treated as documented knowledge of a typical official or scholar: it is "recorded for one person only", offered at most as a hypothesis (reconstruction mode) and absent in "documented only" mode. Wherever the model passes society-level knowledge to this person, the panel says "attested for the society ... that it reached this person is a modelled step".

Estimates are synthetic claims with `isReconstruction: true`, `evidenceType: reasoned_inference`, status `reconstructed`, a tier, the distance and the contact level. They have **no first-attestation date and no citation** (nothing in a source states them); general surveys of the region are listed only as background reading. They are excluded from `coverageStats`, from the evidence lists and citations of the record view, and from "documented only" mode. Compare mode works between reconstructed perspectives (without a place, a society is shown as a general picture, and the panel says so); any entry that rests on an estimate is flagged, drawn lighter and dashed, and listed under a separate relation.

### Modes and reliability

* **Probable reconstruction** (default): documented + probable + hypothetical, visually separated (documented solid colours; estimates purple and dashed, hypothetical lighter and patterned).
* **Documented only**: only claims that have a source. The persona stays; the map shows the documented part (possibly nothing), and the panel explains that grey is not ignorance.
* Reliability (low / medium / higher, never "certain") rises with a core zone that has documented records and falls for generic regional models.

### Sources

Most sources named for areas, zones and networks are general surveys (`data/sources.json`, verification `unreviewed`); they show where a reader can start, not what an individual knew. The two late Great Plains exchange networks have specifically located historical background: [Hanson (1987)](https://digitalcommons.unl.edu/greatplainsquarterly/333/), [Parks Canada](https://www.parks.canada.ca/lhn-nhs/mb/forks/culture/histoire-history/contact) and [Hämäläinen](https://plainshumanities.unl.edu/encyclopedia/doc/egp.ha.042.html). The northern network begins conservatively in 1738, the southern one in 1786 (Comanche–New Mexican trade agreements). Britain/France and Iberia are **hypothetical distant contacts only**, respectively; the sources support contact and commerce, not knowledge of European geography. Earlier contacts existed; these start dates describe the conservative model, not first contact. The figure's role and evidence-mode gates remain unchanged.

### Known gaps (honest list)

* Island masks are hand-entered approximations (disc position and radius, no survey); islands in the coarse land outline (for example Hawai'i, Tahiti, Madagascar) rely on that outline and the area's settlement phase. Per-island settlement dates exist only for the Bahamas.
* The reach scales are heuristics without a source; they were chosen to be conservative. No link in any exchange network is marked `attested` yet.
* Positions are used with area polygons that are themselves coarse (95 hand-drawn polygons); the reach circle is not clipped to land.
* Polygons are coarse; borders inside overlapping societies are approximate; many zones are `probable` with a single general survey.
* The Sahara, Amazon, Siberia, central Africa and much of Australia use generic or continent-scale zones with high uncertainty; Aboriginal Australia is modelled in five very large regional zones.
* Colonial transitions are staged for the Americas (Mexico 1521, Peru 1532, New France/British colonies, the United States 1776+), Cape, Sydney; elsewhere (West Africa 1800 range, South Asia, Southeast Asia) the transition is simplified.
* Tiers are a model, not a measurement. No expert has reviewed zones or ring assumptions.
* The model ends in 1800; 1800–present is not modelled.

### Adding a place

Edit the generators' output files under `data/settlement/` (`areas.json`, `zones.json`, ...), run `npm run data:build` (validation checks bilingual names, years ≠ 0, ring closure, source ids, no individuals as documented perspectives) and `npm test` (the sweep catches gaps).

## Česky

### Myšlenka

Umístěte panáčka kamkoli na světě, zvolte rok a atlas ukáže svět tak, jak ho mohl znát **historicky informovaný místní obyvatel** toho místa a doby. Neukazuje nejbližšího slavného cestovatele a při změně místa si nikdy neponechá předchozí perspektivu. Perspektiva se **odvozuje** z místa + roku + role + režimu dokladů; neukládá se a nepřepisuje ji žádný efekt (příčinu starých chyb popisuje `docs/audits/LOCAL_PERSPECTIVE_REPORT.md`).

### Tři oddělené vrstvy

1. **Osídlení a kultura**: čí lidé zde v daném roce žili (`data/settlement/*`, `src/lib/settlement.ts`).
2. **Doložené znalosti**: co o znalostech této společnosti říkají dochované prameny (stávající `claims`, filtrované rolí).
3. **Informovaný odhad**: co by obyčejný místní člověk *pravděpodobně* znal (domovská oblast, sousedé, výměnné sítě).

### Úrovně, role a poloha

Odhad závisí na tom, **kde přesně panáček stojí**, nikoli jen na společnosti (`buildObserver(..., pos)`).

1. **Dosah.** Míra `R = způsob života × role` (`src/lib/reach.ts`): lovci-sběrači 120 km, zemědělci 60, náčelnictví 100, státy 150, pastevci 350, námořníci 300, smíšené 120; krát 1 běžný obyvatel, 1,5 učenec, 2 úředník, 3 obchodník. Jde o řády (roční okruh tlupy, spádovost trhu, sezónní pastva, pobřežní plavba), **ne o historické hranice ani pravděpodobnosti**; panel čísla zaokrouhluje a říká to. Do vzdálenosti `R`: bezprostřední okolí (z první ruky); do `3R`: širší region (zprávy, příbuzní, výměna); dál nic, pokud neplatí výměnná síť.
2. **Vzdálenost, ne jen příslušnost.** Každá v daném roce osídlená oblast má vzdálenost od panáčka (0 = panáček v ní stojí). Dva lidé téže společnosti vzdálení stovky či tisíce km proto dostanou různé oblasti. Oblast mnohem větší než `R` (přes 4R) se snižuje o stupeň, protože v dosahu je jen její část; čárkovaný **kruh dosahu** na mapě ukazuje skutečné bezprostřední okolí.
3. **Úrovně dle role** (tabulka výše v anglické části: obyčejný obyvatel – okolí pravděpodobné, širší region hypotetický; obchodník – oboje pravděpodobné, jádro sítě pravděpodobné, rozšíření sítě hypotetické; úředník – sítě hypotetické jen v jádru; učenec – širší region i jádro sítě hypoteticky).
4. **Výměnné sítě respektují čas.** Člen sítě (oblast) má vlastní data a **úroveň kontaktu**: `attested` (vyžaduje reference), `probable` (výchozí pro jádro) nebo `hypothetical` (výchozí pro rozšíření; omezuje úroveň odhadu). Člen je aktivní jen tehdy, když rok pokrývá síť, člen i osídlení oblasti: tichomořská síť tak sahá do západní Polynésie až od asi -900, východní od 800, na Havaj od 1000, na Nový Zéland od 1250; síť Indického oceánu na Madagaskar od 400. Validátor odmítne každou síť (kontrolováno všech 18), která oblast propojí dřív, než byla osídlena. Panáček je v síti jen tehdy, leží-li aktivní člen v jeho dosahu. Obchodní cesta **neznamená** znalost celé trasy. Žádné spojení zatím není označeno `attested`: prameny na úrovni spojení nebyly sebrány.
5. **Doložené znalosti jsou doložené pro skupinu, ne pro člověka.** Tvrzení dostupné celé komunitě se týká všech; profesní tvrzení neobyčejných obyvatel a lidí žijících poblíž; kolektivní tradice úředníků, učenců nebo lidí poblíž. Tvrzení zaznamenané jako zkušenost či dílo **jednoho jmenovaného člověka** (`personally_experienced`, `personally_documented`) se **nikdy** nepovažuje za doloženou znalost typického úředníka nebo učence: je „zaznamenáno jen pro jednoho člověka“, v rekonstrukci nejvýše hypotéza, v režimu „Pouze doložené“ chybí. Kde model předává znalost společnosti tomuto člověku, panel říká „doloženo pro společnost … že se dostala k tomuto člověku, je modelovaný krok“.

Odhady jsou syntetická tvrzení (`isReconstruction`), mají úroveň, vzdálenost a úroveň kontaktu, **nemají datum prvního doložení ani citaci**; obecné přehledy oblasti jsou uvedeny jen jako literatura k pozadí. Do `coverageStats`, citací ani režimu „Pouze doložené“ nevstupují. V porovnání bez zvoleného místa se společnost ukazuje jako obecný obraz (panel to uvádí).

### Režimy

* **Pravděpodobná historická rekonstrukce** (výchozí): doložené + pravděpodobné + hypotetické, vizuálně oddělené (odhady fialově a čárkovaně).
* **Pouze doložené**: jen znalosti s pramenem; persona zůstává, šedá neznamená nevědomost.

### Pokrytí a mezery

95 oblastí, 159 pojmenovaných společností, 153 obecných regionálních modelů, 18 výměnných sítí, 6 úzce vymezených neobydlených oblastí (Sahara je obydlená), 32 ostrovních masek (Samoa, Chuuk, Tuamotu, Bahamy, …): moře uvnitř ostrovních regionů není pevnina a panáček tam zůstává na místě s nabídkou přesunu (s Zpět). Model pokrývá roky -3000 … 1800; za nimi atlas hlásí, že je mimo model. Polygony jsou hrubé; většina zdrojů u odhadů jsou obecné přehledy; pro výměnné sítě Velkých planin po roce 1738 (sever) a 1786 (jih) jsou doplněny konkrétní historické zdroje, které dokládají obchodní kontakt, nikoli geografické znalosti Evropy; Britské ostrovy, Francie a Pyrenejský poloostrov se proto zobrazují podle sítě pouze jako vzdálené hypotézy; Austrálie, Amazonie, Sibiř a střední Afrika jsou modelovány velmi hrubě; žádný odborník zóny ani předpoklady neposuzoval.
