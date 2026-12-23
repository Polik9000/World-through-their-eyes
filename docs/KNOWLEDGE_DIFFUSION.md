# How knowledge arises, travels, lasts and ends / Jak znalost vzniká, putuje, trvá a končí

English first, [česky níže](#česky). Both versions describe the same model. The audit of the former model, the comparison and the sensitivity analysis are in the [report](audits/KNOWLEDGE_MODEL_REPORT.md).

## English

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
  F -- between dated traces --> H[documented survival]
  H -- after the last trace --> I[assumed for 100 years]
  I --> G
  F -- dated destruction, ban or language change --> L[documented loss]
```

### Three labels

* **Documented.** A source gives the contact, the copy or the loss. A year that lies between two dated traces of the same text counts as documented survival of the text. Who read it is still an assumption.
* **Model assumption.** The step follows from a rule of this page, for example living memory.
* **Not enough evidence.** The atlas has no figure or no mechanism. A place that is missing from the map never means that people did not know it.

None of these estimates is a probability. The atlas has two strengths, *probable* and *possible*, and states the reason for each.

### News travels along paths that are possible in time

An exchange network is a graph. Its nodes are regions and its edges are **legs**: pairs of regions whose people dealt with each other directly, with their own dates. If A knew B and B knew C, A does not automatically know C. Research on temporal networks calls such paths *time-respecting* and shows that they are not transitive ([Holme and Saramäki, §IV](https://arxiv.org/pdf/1108.1780)). The search in `graph.ts` therefore asks for all of the following:

1. The observer's own region belongs to the network in that year, or a merchant can reach the edge of a member region.
2. The first leg is active in the observed year.
3. An intermediary received the report before passing it on, at least one year and at most one generation earlier. Somebody who met the third party 60 years ago does not count.
4. Every intermediary lowers the strength by one step, and so does a doubtful contact. After one intermediary a merchant's knowledge is *possible*, after two there is nothing left. Longer chains could not show anything even if they were allowed.

Merchants know their direct partners. Officials and scholars may have heard of them. Being a traveller or an ordinary inhabitant gives no share in a network. Goods prove less than people: in spite of 150 years of search the first Mesoamerican object from a Mississippian site is [one obsidian scraper](https://cambridge.org/core/journals/american-antiquity/article/abs/mesoamerican-origin-for-an-obsidian-scraper-from-the-precolumbian-southeastern-united-states/37C219AA6EF9025FAC4B3C116BC3EB57), so a merchant in Cahokia no longer knows Mexico.

The mechanisms do not feed each other. What somebody has from a contact, from memory or from a book never opens a further leg.

### Hearsay needs a neighbour

Around the figure people know what lies within their [everyday reach](LOCAL_PERSPECTIVE.md). Beyond it they hear of a region only if somebody next door to them lives there. Neighbours border on each other by land or across a narrow strait. Where the coarse outlines of two regions touch although open sea lies between them, `apart.json` separates them. Seafaring societies may cross water within their reach. Distance is measured to the land of a region, not to its outline.

### Centres, offices and envoys

`hubs.json` lists dated links that belong to a place or to a whole society: the harbours of Alexandria, Calicut and Malacca, the governors of the Roman provinces, the Amarna letters, Han envoys to the Western Regions, the king of Kongo and Lisbon. Each has a source, first and last year, regions it concerned and a strength for each occupation. An occupation that is not listed learns nothing from it, unless the reader switches on wider access to news, and then only as *possible*. The [contacts of the atlas](CONTACTS.md) work the same way.

### The end of a contact is not forgetting

When a contact, a trade leg, an office or a society ends, the model keeps what people knew:

* For **30 years** eyewitnesses can still tell. Firm knowledge stays *probable*, a guess stays *possible*.
* Up to **80 years** their listeners can tell. Only firm knowledge is handed down, and only as *possible*. Jan Assmann puts everyday memory at [about 80 years or three generations](https://core.ac.uk/download/153401495.pdf). Two dated cases of the atlas fit: a papal letter of [1492/93](https://www.gutenberg.org/ebooks/18571) recalled Greenland 80 years after the last ship, and people in Calicut in [1499](https://www.gutenberg.org/ebooks/46440) recalled foreign ships of some 80 years earlier, though no longer whose they were.
* After that the model stops assuming memory. The explanation says so and does not call it forgetting.

A memory belongs to people, not to a point on the map. `lineages.json` says for each pair of societies in the same place whether the people stayed, whether only the rule changed, whether the language or elite changed (then memory is *possible* at most) or whether others came. Newcomers do not inherit the memory of those before them. They bring their own: settlers know their old homeland as long as people born there kept arriving, and one lifetime longer.

A corrected belief does not return as a memory, and neither does what a documented loss took away.

### Texts, maps, archives and traditions

A **carrier** is a named work or a practice: Herodotus, the Kangnido map, the archive of the Date family in Sendai, the songs of Māori keepers of tradition, the direction of prayer. It has one or more **copies**. Each copy belongs to one **community** that could use it, defined by language, office or congregation. A text crosses into another community only through a dated translation, print or reading. That is how the model treats language barriers: Zhao Rukuo's book on foreign lands was no use to a reader of Latin.

A copy has dated traces (written, copied, read, printed). Between the first and the last trace its survival is documented. For 100 years after the last trace the model assumes that it could still be read, never as more than *possible*. Then it stops. A copy can end earlier for a documented reason: it was lost, removed or refused, nobody could read the script any more, or contact with its readers broke off.

Texts reach scholars, sometimes officials or merchants. Ordinary people share only what was sung, told or practised in public.

What a carrier contains is limited to places for which the atlas has a claim quoting it, and to places listed with a passage. A text never shows anything that was recorded after the copy was made.

### After 1800

There is no fixed lead of one occupation over another and no speed at which news of continents travels. The [regional model](MODERN.md) asks how many adults had been to school or could read in the region and decade, and how many radio receivers there were.

### Parameters

All of them are assumptions. The ranges are used in the sensitivity analysis.

| Parameter | Value | Range | Basis |
|---|---:|---|---|
| Living witnesses | 30 years | 20–40 | one generation |
| Living memory | 80 years | 60–120 | Assmann, the cases of Greenland and Calicut |
| Record after its last dated trace | 100 years | 50–200 | editorial choice, no survival rate |
| Delay of a relayed report | 1 year | 0–20 | resolution of the model |
| Legs of a trade network | 2 | 1–3 | direct partner or one intermediary |
| Schooling before the first statistics | 30 years | 0–40 | adults of 1870 went to school from about 1811 |
| Literacy counts from | 1820 | 1800–1870 | first dated school maps in the atlas |
| Radio within reach | 20 per 100 people | 10–30 | about one receiver per household |
| Share of people with schooling at which an estimate is possible/probable | commoner 20/50%, merchant and traveller 10/35%, official and scholar 2/20% | see `parameters.json` | assumed position of the occupation in society |

### "Documented only"

This mode does not use the model at all. It shows records that are attested for a group to which the person belongs, as before.

### What the atlas shows

Select a place that is only estimated. The panel says where the knowledge came from, along which way, what keeps it alive, who else at the place had it, and from when to when it appears here. Select a place that is missing and the panel gives the reason: what ended and when, which chain was too long, which book existed but for other readers, or which figures are missing. If the place is on the map in another year, the panel names the nearest one.

### Limits

* The reasons are documented one by one, the audience is assumed. No source says what an average merchant knew.
* The legs of networks describe periods of centuries. Only a part of them has dates and references of its own.
* Memory has the same length everywhere. Societies with schools of memory would deserve more, broken ones less. The atlas has no data to tell them apart, except for the named traditions.
* The lists of texts, centres and losses are far from complete. A gap in them shows as missing knowledge.
* No historian has reviewed the model. Open problems are listed in the [report](audits/KNOWLEDGE_MODEL_REPORT.md#otevřená-omezení).

### Adding data

All texts need English and Czech. Every reference is an id from `sources.json`, from the bibliography of the atlas or from its sources. `npm run data:validate` checks ids, years, languages, unknown regions and societies, overlapping dates and missing sources.

* **A text, map or tradition** goes to `carriers.json`: what it is, what it names (`sources` for works that claims already quote, `places` for others) and for each copy a community, occupations and dated events. Add an `end` only with a source.
* **A centre, an office or an embassy** goes to `hubs.json`: societies or regions, first and last year, targets, a strength for each occupation, source and one or two sentences of context. A contact with a single dated event at a place belongs to [`contacts.json`](CONTACTS.md#adding-and-testing-a-direction).
* **A trade link** goes to `legs.json` under its network. Say from when and why. Both regions must be members of the network in `data/settlement/networks.json`.
* **A new society** needs one line in `lineages.json` for the society that lived there before it.
* **A documented loss** goes to `losses.json`.
* Add a case that must hold and one that must not to `tests/fixtures/history-cases.ts`, with the reason.

`npm test` checks the rules on an invented world, the historical cases and general properties in all 95 regions. `npm run knowledge:compare` compares two versions of the engine and `npm run knowledge:sensitivity` varies the parameters.

## Česky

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

* **Doloženo.** Kontakt, opis nebo ztrátu dokládá pramen. Leží-li rok mezi dvěma datovanými stopami téhož textu, je dochování textu doložené. Kdo ho četl, zůstává předpokladem.
* **Předpoklad modelu.** Krok plyne z pravidla na této stránce, například z živé paměti.
* **Chybí podklady.** Atlas nemá údaj nebo nezná cestu přenosu. Místo, které na mapě není, nikdy neznamená, že ho lidé neznali.

Žádný z odhadů není pravděpodobnost v číslech. Atlas rozlišuje dva stupně, *pravděpodobné* a *možné*, a ke každému uvádí důvod.

### Zprávy putují jen cestami, které jsou možné v čase

Výměnná síť je graf. Uzly jsou oblasti, hrany jsou **úseky**: dvojice oblastí, jejichž lidé spolu jednali přímo, s vlastní dobou trvání. Když A znal B a B znal C, neznamená to, že A znal C. Výzkum sítí proměnlivých v čase ukazuje, že cesty respektující čas nejsou tranzitivní ([Holme a Saramäki, §IV](https://arxiv.org/pdf/1108.1780)). Hledání v `graph.ts` proto vyžaduje všechno z následujícího:

1. Oblast pozorovatele v daném roce patří do sítě, nebo obchodník dosáhne na okraj členské oblasti.
2. První úsek je v pozorovaném roce aktivní.
3. Prostředník zprávu dostal dřív, než ji předal, nejméně o rok a nejvýš o jednu generaci. Kdo se s třetí stranou setkal před 60 lety, se nepočítá.
4. Každý prostředník snižuje jistotu o stupeň, sporný kontakt také. Po jednom prostředníkovi je znalost obchodníka *možná*, po dvou už nezbývá nic. Delší řetězy by neukázaly nic, ani kdyby byly povolené.

Obchodníci znají své přímé partnery. Úředníci a učenci o nich mohli slyšet. Cestovatel ani běžný obyvatel podíl v síti nemá. Zboží dokazuje méně než lidé: po 150 letech hledání je první středoamerickou věcí z mississippského naleziště [jediné obsidiánové škrabadlo](https://cambridge.org/core/journals/american-antiquity/article/abs/mesoamerican-origin-for-an-obsidian-scraper-from-the-precolumbian-southeastern-united-states/37C219AA6EF9025FAC4B3C116BC3EB57). Obchodník v Cahokii proto už Mexiko nezná.

Mechanismy se navzájem neživí. Co má někdo z kontaktu, z paměti nebo z knihy, neotevírá další úsek.

### Z doslechu jen od souseda

Kolem panáčka znají lidé to, co leží v jejich [běžném dosahu](LOCAL_PERSPECTIVE.md#česky). O vzdálenější oblasti se doslechnou, jen když v ní žije někdo hned vedle nich. Sousedé spolu hraničí po souši nebo přes úzký průliv. Kde se hrubé obrysy dvou oblastí dotýkají, ačkoli mezi nimi leží širé moře, odděluje je `apart.json`. Námořní společnosti mohou ve svém dosahu přeplout i vodu. Vzdálenost se měří k pevnině oblasti, ne k jejímu obrysu.

### Střediska, úřady a poslové

`hubs.json` obsahuje datované vazby místa nebo celé společnosti: přístavy Alexandrie, Kalikat a Malakka, místodržící římských provincií, amarnské dopisy, posly Chanů do Západních krajů, konžského krále a Lisabon. Každá má pramen, první a poslední rok, oblasti, kterých se týkala, a stupeň pro každou roli. Role, která v seznamu není, z ní nic nemá. Jen při volbě rozšířeného přístupu ke zprávám k ní může patřit jako *možná*. Stejně fungují [kontakty atlasu](CONTACTS.md).

### Konec kontaktu není zapomenutí

Když skončí kontakt, obchodní úsek, úřad nebo společnost, model si nechá to, co lidé věděli:

* **30 let** mohou vyprávět pamětníci. Pevná znalost zůstává *pravděpodobná*, domněnka *možná*.
* Do **80 let** mohou vyprávět jejich posluchači. Předává se jen pevná znalost, a to jako *možná*. Jan Assmann klade běžnou paměť [zhruba na 80 let, tedy na tři generace](https://core.ac.uk/download/153401495.pdf). Odpovídají tomu dva datované případy atlasu: papežský list z let [1492/93](https://www.gutenberg.org/ebooks/18571) si pamatoval Grónsko 80 let po poslední lodi a lidé v Kalikatu vzpomínali roku [1499](https://www.gutenberg.org/ebooks/46440) na cizí lodě staré asi 80 let, už ale nevěděli čí.
* Potom už model paměť nepředpokládá. Vysvětlení to říká a nenazývá to zapomenutím.

Paměť patří lidem, ne bodu na mapě. `lineages.json` u každé dvojice společností na stejném místě říká, zda lidé zůstali, zda se změnila jen vláda, zda se změnil jazyk nebo elita (pak je paměť nejvýš *možná*), nebo zda přišli jiní. Přistěhovalci paměť předchozích obyvatel nedědí. Přinášejí si vlastní: osadníci znají starý domov, dokud odtamtud přicházejí další lidé, a ještě jeden lidský život potom.

Opravený omyl se jako vzpomínka nevrací. Nevrací se ani to, co vzala doložená ztráta.

### Texty, mapy, archivy a tradice

**Nositel** je pojmenované dílo nebo zvyk: Hérodotos, mapa Kangnido, archiv rodu Date v Sendai, písně maorských znalců tradice, směr modlitby. Má jeden nebo více **opisů**. Každý opis patří jednomu **společenství**, které ho umělo použít, vymezenému jazykem, úřadem nebo obcí věřících. Do jiného společenství text přejde jen datovaným překladem, tiskem nebo četbou. Tak model zachází s jazykovými bariérami: kniha Čao Žu-kua o cizích zemích nebyla čtenáři latiny k ničemu.

Opis má datované stopy (napsán, opsán, čten, vytištěn). Mezi první a poslední stopou je jeho dochování doložené. Dalších 100 let model předpokládá, že se dal číst, ale jen jako *možné*. Potom přestane. Dřív skončí jen z doloženého důvodu: ztratil se, odstranili ho nebo odmítli, písmo už nikdo neuměl číst, nebo se přerušil styk s jeho čtenáři.

Texty se dostávají k učencům, někdy k úředníkům nebo obchodníkům. Běžní lidé sdílejí jen to, co se zpívalo, vyprávělo nebo veřejně dělalo.

Obsah nositele se omezuje na místa, ke kterým má atlas tvrzení s citací z něj, a na místa vypsaná s odkazem na pasáž. Text nikdy neukáže nic, co bylo zaznamenáno až po vzniku opisu.

### Po roce 1800

Žádná role nemá pevný časový náskok a zprávy o světadílech nemají pevnou rychlost. [Regionální model](MODERN.md) se ptá, kolik dospělých v dané oblasti a desetiletí prošlo školou nebo umělo číst a kolik tu bylo rozhlasových přijímačů.

### Parametry

Všechny jsou předpoklady. Rozpětí používá analýza citlivosti.

| Parametr | Hodnota | Rozpětí | Opora |
|---|---:|---|---|
| Žijící pamětníci | 30 let | 20–40 | jedna generace |
| Živá paměť | 80 let | 60–120 | Assmann, případy Grónska a Kalikatu |
| Záznam po poslední datované stopě | 100 let | 50–200 | redakční volba, ne míra dochování |
| Zpoždění zprávy přes prostředníka | 1 rok | 0–20 | rozlišení modelu |
| Úseky obchodní sítě | 2 | 1–3 | přímý partner, nebo jeden prostředník |
| Školství před první statistikou | 30 let | 0–40 | dospělí z roku 1870 chodili do školy asi od roku 1811 |
| Gramotnost se počítá od roku | 1820 | 1800–1870 | první datované školní mapy v atlasu |
| Rozhlas na dosah | 20 na 100 obyvatel | 10–30 | asi jeden přijímač na domácnost |
| Podíl lidí se školou, od kterého je odhad možný/pravděpodobný | běžný obyvatel 20/50 %, obchodník a cestovatel 10/35 %, úředník a učenec 2/20 % | viz `parameters.json` | předpokládané postavení role ve společnosti |

### „Pouze doložené“

Tento režim model vůbec nepoužívá. Ukazuje záznamy doložené pro skupinu, do které člověk patří, stejně jako dřív.

### Co atlas ukáže

Vyberte místo, které je jen odhadem. Panel řekne, odkud znalost pochází, kudy přišla, co ji udržuje, kdo další na místě ji měl a od kdy do kdy se tu objevuje. Vyberte místo, které chybí, a panel uvede důvod: co a kdy skončilo, který řetěz byl příliš dlouhý, která kniha existovala jen pro jiné čtenáře nebo které údaje chybí. Pokud se místo na mapě objeví v jiném roce, panel uvede ten nejbližší.

### Omezení

* Důvody jsou doložené jednotlivě, publikum je předpoklad. Žádný pramen neříká, co znal průměrný obchodník.
* Úseky sítí popisují staletí. Vlastní letopočty a odkazy má jen část z nich.
* Paměť trvá všude stejně dlouho. Společnosti se školami paměti by si zasloužily víc, rozvrácené méně. Atlas nemá data, která by je rozlišila, kromě pojmenovaných tradic.
* Seznamy textů, středisek a ztrát nejsou zdaleka úplné. Mezera v nich se projeví jako chybějící znalost.
* Model neposuzoval žádný historik. Otevřené otázky shrnuje [zpráva](audits/KNOWLEDGE_MODEL_REPORT.md#otevřená-omezení).

### Jak přidat data

Všechny texty musí být anglicky i česky. Odkazy jsou identifikátory ze `sources.json`, z bibliografie atlasu nebo z jeho pramenů. `npm run data:validate` kontroluje identifikátory, roky, oba jazyky, neznámé oblasti a společnosti, překryvy dat a chybějící prameny.

* **Text, mapa nebo tradice** patří do `carriers.json`: co to je, co zmiňuje (`sources` u děl, která už tvrzení citují, `places` u ostatních) a u každého opisu společenství, role a datované události. Konec (`end`) jen s pramenem.
* **Středisko, úřad nebo poselstvo** patří do `hubs.json`: společnosti nebo oblasti, první a poslední rok, cíle, stupeň pro každou roli, pramen a jedna až dvě věty souvislostí. Kontakt s jedinou datovanou událostí na jednom místě patří do [`contacts.json`](CONTACTS.md#adding-and-testing-a-direction).
* **Obchodní vazba** patří do `legs.json` ke své síti. Uveďte odkdy a proč. Obě oblasti musí být členy sítě v `data/settlement/networks.json`.
* **Nová společnost** potřebuje v `lineages.json` řádek ke společnosti, která na místě žila před ní.
* **Doložená ztráta** patří do `losses.json`.
* Do `tests/fixtures/history-cases.ts` přidejte případ, který musí platit, a případ, který platit nesmí, s důvodem.

`npm test` ověřuje pravidla na vymyšleném světě, historické případy a obecné vlastnosti ve všech 95 oblastech. `npm run knowledge:compare` porovná dvě verze enginu a `npm run knowledge:sensitivity` obměňuje parametry.
