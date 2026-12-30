# How knowledge arises, travels, lasts and ends / Jak znalost vzniká, putuje, trvá a končí

[Globalization 2.0](GLOBALIZATION.md) adds indirect name exposure from paired 1870–1945 schooling estimates. Both possible and probable regional dates also constrain the statistics from 1950 onwards. The older eight-country scenario still takes priority when available. [Measurements and limitations](audits/GLOBAL_RESULTS.md) include increased discontinuities at regional borders.

[Globalizace 2.0](GLOBALIZATION.md) přidává možnost nepřímého šíření názvů podle dvojic odhadů vzdělání z let 1870–1945. Od roku 1950 omezují statistické odhady oba regionální termíny. Původní scénář pro osm zemí má nadále přednost, pokud je dostupný. [Měření](audits/GLOBAL_RESULTS.md) ukazuje i větší rozdíly na hranicích oblastí.

English first, [česky níže](#česky). See the [current evaluation](audits/PR24_HISTORICAL_REVISION.md), [prior independent audit](audits/PR24_INDEPENDENT_AUDIT.md) and [initial development report](audits/KNOWLEDGE_MODEL_REPORT.md).

## English

**Opt in at the figure.** This chapter describes the experimental reconstruction (`kd=1` in the URL fragment). Without that flag the interface uses one current leg, [limited local recollection at a change of period](LOCAL_CONTINUITY.md), and the calendar in `classicHorizon.ts`. The extra layer of preserved records is exclusive to the experiment. Both versions share the corrected direct graph, labelled events, place and role filters, and the same strict documentary mode. The default therefore differs from the earlier main branch. Research scripts request the full model unless they set `LocalCtx.classic`. See [measurements and limitations](audits/PR24_HISTORICAL_REVISION.md).

### What the model answers

For an estimate the atlas used to ask one question: is there a modelled contact in this year? When the contact ended, the place vanished. The model now follows a piece of knowledge through its whole life and says at each step what the step rests on.

| Step | Question | Rule in short | Data in `data/knowledge/` | Code in `src/lib/knowledge/` |
|---|---|---|---|---|
| Origin | How did anybody here learn of the place? | own surroundings, a neighbour, trade, an office or an envoy, a former homeland, a text | `hubs`, `legs`, `lineages`, and the claims of the atlas | `../local.ts` |
| Transfer | Could the news get here in time? | a path of dated legs with one intermediary at most | `legs`, `apart` | `graph.ts`, `neighbours.ts` |
| Access | Which people at the place shared it? | a tier for each occupation, and for records a community that could use them | `hubs`, `communities` | `records.ts` |
| Memory | Who could still tell after the source had ended? | eyewitnesses for 30 years, their listeners up to 80 | `parameters`, `lineages` | `memory.ts`, `lineage.ts` |
| Record | Was it written down, drawn or kept as a tradition? | the dated traces of each copy, and 100 years after the last one | `carriers` | `records.ts` |
| Loss | Is there evidence that it was lost? | only a dated event ends a memory or a record early | `losses`, `end` of a copy | `memory.ts`, `records.ts` |
| Uncertainty | How do we know that it survived? | every sentence of the explanation carries one of three labels | – | `explain.ts` |

```mermaid
flowchart LR
  A[Origin: surroundings, trade, envoy, homeland] --> B{Does the source still exist?}
  B -- yes --> C[known, strength by occupation]
  B -- ended --> D[living memory: eyewitnesses, 30 years]
  D -- firm knowledge --> E[handed down, to 80 years]
  D -- only a guess --> G[no longer assumed]
  E --> G
  A --> F[text, map, archive or kept tradition]
  F -- between dated traces --> H[inferred access]
  H -- after the last trace --> I[assumed for 100 years]
  I --> G
  F -- dated destruction, ban or language change --> L[end of access]
```

### Three labels

* **Documented.** A dated witness supports a particular event. Extending it across a period, inferring the readership or linking two places through a network is a model assumption.
* **Model assumption.** The step follows from a rule of this page, for example living memory.
* **Not enough evidence.** The atlas has no figure or no mechanism. A place that is missing from the map never means that people did not know it.

None of these estimates is a probability. The atlas has two strengths, *probable* and *possible*, and states the reason for each.

### News travels along paths that are possible in time

An exchange network is a graph. Its nodes are regions and its edges are **legs**: pairs of regions for which direct contact is assumed. If A knew B and B knew C, A does not automatically know C. Research on temporal networks calls such paths *time-respecting* and shows that they are not transitive ([Holme and Saramäki, §IV](https://arxiv.org/pdf/1108.1780)). The search in `graph.ts` therefore asks for all of the following:

1. The observer's own region belongs to the network in that year, or a merchant can reach the edge of a member region.
2. The first leg is active in the observed year.
3. An intermediary received the report before passing it on, at least one year and at most one generation earlier. Somebody who met the third party 60 years ago does not count.
4. Every intermediary lowers the strength by one step, and so does a doubtful contact. After one intermediary a merchant's knowledge is *possible*, after two there is nothing left. Longer chains could not show anything even if they were allowed.

A leg requires a direction. `a-knows-b` permits an observer at A to hear about B, `b-knows-a` permits the reverse, and `both` explicitly assumes reciprocity. An origin list also limits entry. Intersect the network, both memberships, the leg and each uninterrupted settlement phase. A gap prevents relaying an older report. Without individual dates, the whole intersection is used. Network references alone do not establish all pairs or their dates. The explanation follows the chosen legs, including older links used by an intermediary.

For merchants, a probable network estimate requires a source for the specific direct leg. Otherwise the route supports at most a hypothesis, including entry by proximity. A separate estimate such as local proximity can be stronger. Officials and scholars may have heard of them. Being a traveller or an ordinary inhabitant gives no share in a network. The provenance ledger distinguishes a route, a report and movement of objects. All three are capped at hypothetical. A material link also loses the strength needed for a second leg. A pair reference can concern only one episode within the interval. Read the note for its period and direction. One example of an object that cannot establish a full route from Mexico to Cahokia is [one obsidian scraper](https://cambridge.org/core/journals/american-antiquity/article/abs/mesoamerican-origin-for-an-obsidian-scraper-from-the-precolumbian-southeastern-united-states/37C219AA6EF9025FAC4B3C116BC3EB57), so the atlas abstains for a merchant in Cahokia asked about Mexico.

The mechanisms do not feed each other. What somebody has from a contact, from memory or from a book never opens a further leg.

### Hearsay needs a neighbour

Around the figure people know what lies within their [everyday reach](LOCAL_PERSPECTIVE.md). Beyond it they hear of a region only if somebody next door to them lives there. Neighbours border on each other by land or across a narrow strait. Where the coarse outlines of two regions touch although open sea lies between them, `apart.json` separates them. Seafaring societies may cross water within their reach. Distance is measured to the land of a region, not to its outline.

### Centres, offices and envoys

Each `event` has a site, a bounded window, sources and an explicit hypothetical audience. Enhanced access cannot add a role. A regional target does not create continental awareness. An event can name a continent explicitly. A story may show an event alongside a stronger local estimate. The event cannot certify that estimate.

`audiences.json` binds existing claim IDs to one source, zone, site, role and year. The group behind the Brazilian decree qualifies for direct group evidence only on its own published terms. Context and named testimony stay hypothetical, never available in strict mode or for automatic retelling. Dates must respect both the evidence date and the first documented year. A positionless regional comparison cannot see the site. No group gains an entire social perspective by association.

`hubs.json` lists dated links that belong to a place or to a whole society: the harbours of Alexandria, Calicut and Malacca, the governors of the Roman provinces, the Amarna letters, Han envoys to the Western Regions, the king of Kongo and Lisbon. Each has a source, first and last year, regions it concerned and a strength for each occupation. For general channels without an event tag an occupation that is not listed learns nothing from it, unless the reader switches on wider access to news, and then only as *possible*. The [contacts of the atlas](CONTACTS.md) work the same way.

### The end of a contact is not forgetting

For 24 explicit transitions `lineages.limits` either blocks inheritance (empty role list) or requires a listed audience and caps the result at hypothetical. This applies to nested groups too. Every missing pair source weakens the chain. Archaeological affinity, a new government or continuing occupation alone cannot identify readers of an earlier document.

When a contact, a trade leg, an office or a society ends, the model keeps what people knew:

* For **30 years** eyewitnesses can still tell. Firm knowledge stays *probable*, a guess stays *possible*.
* Up to **80 years** only firm knowledge continues as a hypothesis. [Assmann, pp. 112–113](https://usosapps.uw.edu.pl/apps/f/sbd8Dtsp/Assmann_Communicative_and_cultural_memory_2008.pdf) discusses an intergenerational horizon. The atlas chooses exact thresholds. A [papal letter](https://www.gutenberg.org/ebooks/18571) concerns institutional knowledge. The [1499 letter from Sernigi](https://www.gutenberg.org/ebooks/46440) leaves the visitors to Calicut unidentified. Neither measures how long a particular population remembered a place.
* After that the model stops assuming memory. The explanation says so and does not call it forgetting.

Stronger inheritance across communities requires a specific source for every `part_of` or `new_rule` transition in `lineages.json`. Readership borrowed from a larger community remains hypothetical. A generic region, political succession alone or a mixed transition only permits a hypothesis. A declared link may bridge up to 60 years between atlas periods if no other named society intervenes. Co-location and relative area alone cannot transfer memories or reading communities. A newcomer or an unknown transition between named societies stops the chain. The model can separately represent a homeland. This says nothing about displacement of every previous inhabitant. Private accounts and leads withheld from the role cannot start a second chain of retelling.

A corrected belief does not return as a memory, and neither does what a documented loss took away.

### Texts, maps, archives and traditions

A **carrier** is a named work or a practice: Herodotus, the Kangnido map, the archive of the Date family in Sendai, the songs of Māori keepers of tradition, the direction of prayer. It has one or more **copies**. Each copy belongs to one **community** that could use it, defined by language, office or congregation. A text crosses into another community only through a dated translation, print or reading. That is how the model treats language barriers: Zhao Rukuo's book on foreign lands was no use to a reader of Latin.

The model interpolates access between dated traces of a copy. More than 100 years since the preceding trace reduces the result to *possible* at most, until another trace. After the final trace access stays *possible* for up to 100 years and then expires without becoming a new memory. A dated closure can end access earlier. A later recovery, translation or transfer after a closure needs its own reference. The 100 years are an editorial assumption for very different media.

Texts reach scholars, sometimes officials or merchants. Ordinary people share only what was sung, told or practised in public.

The atlas takes positive direct claims from the cited work with passage support or expert review, dated no later than the copy. Separate lists of places in the model remain editorial and are not included in the audited claim count.

### After 1800

The [regional model](MODERN.md) estimates an opportunity for broad awareness from 1950. It uses schooling and adult literacy within bounded decades. The estimate can fall or expire and does not create memories. From 1870 to 1949, [selected benchmarks](audits/HISTORICAL_COVERAGE_V2.md) can provide a hypothetical nonpolar horizon without creating a memory. Dated sources and contacts remain separate. Receiver counts are excluded. [Data credits and reproducibility](LICENSING.md#regional-statistics-in-the-release-tree).

### Parameters

All of them are assumptions. The ranges are used in the sensitivity analysis.

| Parameter | Value | Range | Basis |
|---|---:|---|---|
| Living witnesses | 30 years | 20–40 | one generation |
| Living memory | 80 years | 60–120 | editorial interpretation of Assmann |
| Record since the preceding trace | 100 years | 50–200 | editorial choice, no survival rate |
| Delay of a relayed report | 1 year | 0–20 | resolution of the model |
| Legs of a trade network | 2 | 1–3 | direct partner or one intermediary |
| Radio (synthetic tests only) | 20 per 100 people | 10–30 | about one receiver per household |
| Share of people with schooling at which an estimate is possible/probable | commoner 20/50%, merchant and traveller 10/35%, official and scholar 2/20% | see `parameters.json` | assumed position of the occupation in society |

### "Documented only"

For a local observer this mode requires an active direct claim for the group, with passage support or expert review. It excludes the graph, contacts, modern estimates, records derived by the model and memory. A locator alone cannot qualify. The historical claim catalogue keeps its own verification labels.

### What the atlas shows

Select a place that is only estimated. The panel says where the knowledge came from, along which way, what keeps it alive, who else at the place had it, and from when to when it appears here. Select a place that is missing and the panel gives the reason: what ended and when, which chain was too long, which book existed but for other readers, or which figures are missing. If the place is on the map in another year, the panel names the nearest one.

### Limits

* Individual events may be documented. The audience and continuity are usually assumptions. A source on a voyage cannot establish what an average merchant knew.
* The legs of networks describe periods of centuries. Only a part of them has dates and references of its own.
* Memory has the same length everywhere. Societies with schools of memory would deserve more, broken ones less. The atlas has no data to tell them apart, except for the named traditions.
* The lists of texts, centres and losses are far from complete. A gap in them shows as missing knowledge.
* No historian has reviewed the model. Open problems are listed in the [report](audits/PR24_INDEPENDENT_AUDIT.md).

### Adding data

All texts need English and Czech. Every reference is an id from `sources.json`, from the bibliography of the atlas or from its sources. `npm run data:validate` checks ids, years, languages, unknown regions and societies, overlapping dates and missing sources.

* **A text, map or tradition** goes to `carriers.json`: what it is, what it names (`sources` for works that claims already quote, `places` for others) and for each copy a community, occupations and dated events. Add an `end` only with a source.
* **A centre, an office or an embassy** goes to `hubs.json`: societies or regions, first and last year, targets, a strength for each occupation, source and one or two sentences of context. Use a local `event` for a narrowly attributed report with fixed roles and a place. Contacts with a separate reader and directions belong to [`contacts.json`](CONTACTS.md#adding-and-testing-a-direction).
* **A trade link** goes to `legs.json` under its network. Say from when and why. Both regions must be members of the network in `data/settlement/networks.json`.
* **A new society** needs one line in `lineages.json` for the society that lived there before it.
* **A documented loss** goes to `losses.json`.
* Add a case that must hold and one that must not to `tests/fixtures/history-cases.ts`, with the reason.

Use `npm test` for regression tests, `npm run knowledge:compare -- origin/main` for development cases and hidden claims, `npm run knowledge:sensitivity` for assumptions, and `npm run knowledge:external -- d7ff63e e247842` for the old probes now used in development. Run `node scripts/knowledge/score-sealed.mjs` to score the archived first evaluation of the new set. Fetch the comparison refs and run `npm run data:build` first.

## Česky

**Zapnutí v detailu panáčka.** Tato kapitola popisuje experimentální rekonstrukci (`kd=1` ve fragmentu odkazu). Výchozí režim pracuje s jedním právě aktivním úsekem a regionálním kalendářem v `classicHorizon.ts`. Při změně období připouští [omezenou místní vzpomínku](LOCAL_CONTINUITY.md). Dodatečná vrstva uchovaných záznamů zůstává součástí experimentu. Zpřesněné přímé vazby, místní události, kontrolu rolí a režim Pouze doložené mají obě verze společné. Výchozí stav proto není totožný s dřívějším mainem. [Měření a meze](audits/PR24_HISTORICAL_REVISION.md).

### Na co model odpovídá

Dřív si atlas u odhadu kladl jedinou otázku: existuje v tomto roce modelovaný kontakt? Když kontakt skončil, místo zmizelo. Nový model sleduje znalost po celou dobu jejího života a u každého kroku říká, o co se opírá.

| Krok | Otázka | Pravidlo ve zkratce | Data v `data/knowledge/` | Kód v `src/lib/knowledge/` |
|---|---|---|---|---|
| Vznik | Jak se tu někdo o místě dozvěděl? | vlastní okolí, soused, obchod, úřad nebo posel, dřívější domov, text | `hubs`, `legs`, `lineages` a tvrzení atlasu | `../local.ts` |
| Přenos | Mohla sem zpráva včas dorazit? | cesta z datovaných úseků, nejvýš jeden prostředník | `legs`, `apart` | `graph.ts`, `neighbours.ts` |
| Dostupnost | Kteří lidé na místě ji sdíleli? | stupeň pro každou roli, u záznamů společenství, které je umělo použít | `hubs`, `communities` | `records.ts` |
| Paměť | Kdo mohl vyprávět, když zdroj skončil? | pamětníci 30 let, jejich posluchači do 80 let | `parameters`, `lineages` | `memory.ts`, `lineage.ts` |
| Záznam | Byla zapsaná, nakreslená nebo udržovaná jako tradice? | datované stopy každého opisu a 100 let po poslední z nich | `carriers` | `records.ts` |
| Ztráta | Je doloženo, že se ztratila? | paměť nebo záznam ukončí předčasně jen datovaná událost | `losses`, `end` u opisu | `memory.ts`, `records.ts` |
| Nejistota | Odkud víme, že přetrvala? | každá věta vysvětlení nese jedno ze tří označení | – | `explain.ts` |

### Tři označení

* **Doloženo.** Datovaný doklad se týká konkrétní události. Rozšíření na celé období, okruh čtenářů nebo propojení dvou míst přes síť je předpoklad modelu.
* **Předpoklad modelu.** Krok plyne z pravidla na této stránce, například z živé paměti.
* **Chybí podklady.** Atlas nemá údaj nebo nezná cestu přenosu. Místo, které na mapě není, nikdy neznamená, že ho lidé neznali.

Žádný z odhadů není pravděpodobnost v číslech. Atlas rozlišuje dva stupně, *pravděpodobné* a *možné*, a ke každému uvádí důvod.

### Zprávy putují jen cestami, které jsou možné v čase

Výměnná síť je graf. Uzly jsou oblasti, hrany jsou **úseky**: dvojice oblastí, u kterých předpokládáme přímý kontakt. Když A znal B a B znal C, neznamená to, že A znal C. Výzkum sítí proměnlivých v čase ukazuje, že cesty respektující čas nejsou tranzitivní ([Holme a Saramäki, §IV](https://arxiv.org/pdf/1108.1780)). Hledání v `graph.ts` proto vyžaduje všechno z následujícího:

1. Oblast pozorovatele v daném roce patří do sítě, nebo obchodník dosáhne na okraj členské oblasti.
2. První úsek je v pozorovaném roce aktivní.
3. Prostředník zprávu dostal dřív, než ji předal, nejméně o rok a nejvýš o jednu generaci. Kdo se s třetí stranou setkal před 60 lety, se nepočítá.
4. Každý prostředník snižuje jistotu o stupeň, sporný kontakt také. Po jednom prostředníkovi je znalost obchodníka *možná*, po dvou už nezbývá nic. Delší řetězy by neukázaly nic, ani kdyby byly povolené.

Každý úsek má povinný směr. `a-knows-b` dovoluje pozorovateli v A dozvědět se o B, `b-knows-a` připouští opak a `both` výslovně předpokládá oba směry. Vstup může dále omezit seznam výchozích oblastí. Platí průnik období sítě, obou členství, úseku a souvislého osídlení. Mezera v osídlení přenos přeruší. Úsek bez vlastních dat pokrývá celý průnik. Pramen o síti sám nedokládá každou dvojici ani její dataci. Vysvětlení sleduje skutečně zvolenou cestu včetně starších vazeb prostředníka.

Pravděpodobný síťový odhad u obchodníka vyžaduje vlastní pramen pro přímé spojení. Jinak dovolí trasa nejvýše hypotézu, a to i při vstupu do sítě ze sousedství. Jiný mechanismus, třeba místní blízkost, může dát silnější odhad. Úředníci a učenci o nich mohli slyšet. Cestovatel ani běžný obyvatel podíl v síti nemá. Zboží dokazuje méně než lidé: po 150 letech hledání je první středoamerickou věcí z mississippského naleziště [jediné obsidiánové škrabadlo](https://cambridge.org/core/journals/american-antiquity/article/abs/mesoamerican-origin-for-an-obsidian-scraper-from-the-precolumbian-southeastern-united-states/37C219AA6EF9025FAC4B3C116BC3EB57). U obchodníka v Cahokii proto atlas povědomí o Mexiku neodhaduje.

Mechanismy se navzájem neživí. Co má někdo z kontaktu, z paměti nebo z knihy, neotevírá další úsek.

### Z doslechu jen od souseda

Kolem panáčka znají lidé to, co leží v jejich [běžném dosahu](LOCAL_PERSPECTIVE.md#česky). O vzdálenější oblasti se doslechnou, jen když v ní žije někdo hned vedle nich. Sousedé spolu hraničí po souši nebo přes úzký průliv. Kde se hrubé obrysy dvou oblastí dotýkají, ačkoli mezi nimi leží širé moře, odděluje je `apart.json`. Námořní společnosti mohou ve svém dosahu přeplout i vodu. Vzdálenost se měří k pevnině oblasti, ne k jejímu obrysu.

### Střediska, úřady a poslové

Událost označená `event` má místo, období, prameny a vyjmenované příjemce. Podporuje nanejvýš hypotézu. Ani rozšířený přístup nepřidá další roli. Povědomí o světadílu musí mít vlastní cíl. Vedle události může atlas uvést silnější odhad z jiného důvodu.

V `audiences.json` je každé tvrzení omezené identifikátorem, zdrojem, zónou, místem, rolí a rokem. Příslušným brazilským úřadům lze přiznat znalost zveřejněných zastávek. Kontext i konkrétní osobní svědectví zůstávají hypotézami mimo přísný režim a automatické předávání. Rozhoduje pozdější z dat prvního doložení a pramene. Regionální porovnání bez bodu místní podmínku nesplní.

U síťových vazeb může pramen dokládat trasu, zprávu nebo přesun předmětu. Všechny tři případy dovolují nanejvýš hypotézu. Pouhý přesun předmětu neumožní druhý krok. Jedna citovaná událost často pokrývá jen část časového rozmezí. Směr a dobu je proto třeba číst s poznámkou u vazby.

`hubs.json` obsahuje datované vazby místa nebo celé společnosti: přístavy Alexandrie, Kalikat a Malakka, místodržící římských provincií, amarnské dopisy, posly Chanů do Západních krajů, konžského krále a Lisabon. Každá má pramen, první a poslední rok, oblasti, kterých se týkala, a stupeň pro každou roli. U obecných vazeb bez označení `event` získá role mimo seznam nejvýše hypotézu, a to jen při rozšířeném přístupu ke zprávám. Stejně fungují [kontakty atlasu](CONTACTS.md).

### Konec kontaktu není zapomenutí

U 24 přechodů mezi společnostmi `lineages.limits` předání buď zastavuje, nebo je připouští jen u vyjmenovaných rolí a nejvýše jako hypotézu. Omezení platí i pro skupiny uvnitř větší společnosti. Chybějící pramen k jedinému přechodu oslabuje celý řetězec. Příbuznost ani trvání osídlení neurčují, kdo uměl číst starší dokument.

Když skončí kontakt, obchodní úsek, úřad nebo společnost, model si nechá to, co lidé věděli:

* **30 let** mohou vyprávět pamětníci. Pevná znalost zůstává *pravděpodobná*, domněnka *možná*.
* Do **80 let** přetrvává jen pevná znalost, a to jako hypotéza. [Assmann, s. 112–113](https://usosapps.uw.edu.pl/apps/f/sbd8Dtsp/Assmann_Communicative_and_cultural_memory_2008.pdf) rozebírá mezigenerační horizont. Přesné hranice volí atlas. [Papežský list](https://www.gutenberg.org/ebooks/18571) vypovídá o instituci. [Sernigiho dopis z roku 1499](https://www.gutenberg.org/ebooks/46440) neurčuje původ návštěvníků Kalikatu. Ani jeden pramen neměří, jak dlouho si místní obyvatelé pamatovali konkrétní místo.
* Potom už model paměť nepředpokládá. Vysvětlení to říká a nenazývá to zapomenutím.

Pravděpodobné předání mezi komunitami vyžaduje vlastní pramen pro každý přechod `part_of` či `new_rule` v `lineages.json`. Převzetí okruhu čtenářů z širší společnosti zůstává hypotézou. Obecná oblast, samotné politické nástupnictví nebo smíšený přechod dovolí nejvýše hypotézu. Zadaná vazba může překlenout mezeru mezi obdobími do 60 let, pokud do ní nevstupuje jiná pojmenovaná společnost. Samotný překryv a velikost území nestačí k převzetí paměti ani okruhu čtenářů. Přistěhovalci a neznámý přechod mezi pojmenovanými společnostmi řetězec zastaví. Původ přistěhovalců se modeluje zvlášť. Zastavení přenosu nedokládá vysídlení všech původních obyvatel. Osobní zpráva ani tvrzení mimo přístup dané role nezaloží další řetězec vyprávění.

Opravený omyl se jako vzpomínka nevrací. Nevrací se ani to, co vzala doložená ztráta.

### Texty, mapy, archivy a tradice

**Nositel** je pojmenované dílo nebo zvyk: Hérodotos, mapa Kangnido, archiv rodu Date v Sendai, písně maorských znalců tradice, směr modlitby. Má jeden nebo více **opisů**. Každý opis patří jednomu **společenství**, které ho umělo použít, vymezenému jazykem, úřadem nebo obcí věřících. Do jiného společenství text přejde jen datovaným překladem, tiskem nebo četbou. Tak model zachází s jazykovými bariérami: kniha Čao Žu-kua o cizích zemích nebyla čtenáři latiny k ničemu.

Mezi datovanými stopami opisu model předpokládá dostupnost. Uplyne-li od předchozí stopy více než 100 let, připouští ji do další stopy nejvýše jako *možnou*. Po poslední stopě zůstane dostupnost možná nejvýš 100 let a poté skončí bez založení nové vzpomínky. Datované ukončení přístupu může nastat dříve. Pozdější znovuobjevení, překlad nebo přenos po přerušení vyžaduje vlastní odkaz. Sto let je redakční předpoklad použitý pro velmi různá média.

Texty se dostávají k učencům, někdy k úředníkům nebo obchodníkům. Běžní lidé sdílejí jen to, co se zpívalo, vyprávělo nebo veřejně dělalo.

Z citovaného díla atlas přebírá kladná přímá tvrzení s oporou v pasáži nebo odbornou kontrolou, doložená nejpozději při vzniku opisu. Samostatné seznamy míst v modelu jsou redakční a nezapočítávají se do počtu kontrolovaných tvrzení.

### Po roce 1800

[Regionální model](MODERN.md) od roku 1950 odhaduje možnost obecného povědomí podle vzdělání a gramotnosti dospělých pro jednotlivá desetiletí. Odhad může klesnout i skončit a nevytváří vzpomínky. Pro léta 1870–1949 existuje [omezený scénář školních map](audits/HISTORICAL_COVERAGE_V2.md). Poskytuje pouze hypotézu mimo Antarktidu a nevytváří vzpomínku. Datované prameny a kontakty zůstávají oddělené. Počty rozhlasových přijímačů byly vyřazeny. [Licence a reprodukce](LICENSING.md#regional-statistics-in-the-release-tree).

### Parametry

Všechny jsou předpoklady. Rozpětí používá analýza citlivosti.

| Parametr | Hodnota | Rozpětí | Opora |
|---|---:|---|---|
| Žijící pamětníci | 30 let | 20–40 | jedna generace |
| Živá paměť | 80 let | 60–120 | redakční interpretace Assmanna |
| Záznam od předchozí stopy | 100 let | 50–200 | redakční volba, ne míra dochování |
| Zpoždění zprávy přes prostředníka | 1 rok | 0–20 | rozlišení modelu |
| Úseky obchodní sítě | 2 | 1–3 | přímý partner, nebo jeden prostředník |
| Rozhlas (jen simulace) | 20 na 100 obyvatel | 10–30 | asi jeden přijímač na domácnost |
| Podíl lidí se školou, od kterého je odhad možný/pravděpodobný | běžný obyvatel 20/50 %, obchodník a cestovatel 10/35 %, úředník a učenec 2/20 % | viz `parameters.json` | předpokládané postavení role ve společnosti |

### „Pouze doložené“

U místní perspektivy režim vyžaduje aktivní přímé tvrzení pro danou skupinu s oporou v pasáži nebo odbornou kontrolou. Vypíná graf, kontakty, moderní odhady, prameny odvozené modelem a paměť. Samotné dohledání pasáže nestačí. Historický katalog tvrzení si ponechává vlastní označení úrovně kontroly.

### Co atlas ukáže

Vyberte místo, které je jen odhadem. Panel řekne, odkud znalost pochází, kudy přišla, co ji udržuje, kdo další na místě ji měl a od kdy do kdy se tu objevuje. Vyberte místo, které chybí, a panel uvede důvod: co a kdy skončilo, který řetěz byl příliš dlouhý, která kniha existovala jen pro jiné čtenáře nebo které údaje chybí. Pokud se místo na mapě objeví v jiném roce, panel uvede ten nejbližší.

### Omezení

* Pramen může doložit konkrétní událost. Okruh příjemců a kontinuita jsou většinou předpoklady. Zpráva o plavbě nedokládá znalost průměrného obchodníka.
* Úseky sítí popisují staletí. Vlastní letopočty a odkazy má jen část z nich.
* Paměť trvá všude stejně dlouho. Společnosti se školami paměti by si zasloužily víc, rozvrácené méně. Atlas nemá data, která by je rozlišila, kromě pojmenovaných tradic.
* Seznamy textů, středisek a ztrát nejsou zdaleka úplné. Mezera v nich se projeví jako chybějící znalost.
* Model neposuzoval žádný historik. Otevřené otázky shrnuje [zpráva](audits/PR24_INDEPENDENT_AUDIT.md).

### Jak přidat data

Všechny texty musí být anglicky i česky. Odkazy jsou identifikátory ze `sources.json`, z bibliografie atlasu nebo z jeho pramenů. `npm run data:validate` kontroluje identifikátory, roky, oba jazyky, neznámé oblasti a společnosti, překryvy dat a chybějící prameny.

* **Text, mapa nebo tradice** patří do `carriers.json`: co to je, co zmiňuje (`sources` u děl, která už tvrzení citují, `places` u ostatních) a u každého opisu společenství, role a datované události. Konec (`end`) jen s pramenem.
* **Středisko, úřad nebo poselstvo** patří do `hubs.json`: společnosti nebo oblasti, první a poslední rok, cíle, stupeň pro každou roli, pramen a jedna až dvě věty souvislostí. U místní zprávy s pevně vymezenými příjemci použijte `event`. Kontakty s vlastním přehledem a směry patří do [`contacts.json`](CONTACTS.md#adding-and-testing-a-direction).
* **Obchodní vazba** patří do `legs.json` ke své síti. Uveďte odkdy a proč. Obě oblasti musí být členy sítě v `data/settlement/networks.json`.
* **Nová společnost** potřebuje v `lineages.json` řádek ke společnosti, která na místě žila před ní.
* **Doložená ztráta** patří do `losses.json`.
* Do `tests/fixtures/history-cases.ts` přidejte případ, který musí platit, a případ, který platit nesmí, s důvodem.

Regrese spustí `npm test`, vývojové případy a skrytá tvrzení porovná `npm run knowledge:compare -- origin/main`, citlivost změří `npm run knowledge:sensitivity`. Původní sondy už patří k vývojovým případům. Spustí je `npm run knowledge:external -- d7ff63e e247842`. První uložené výsledky nové sady vyhodnotí `node scripts/knowledge/score-sealed.mjs`. Nejprve načtěte porovnávané revize a spusťte `npm run data:build`.
