# Co se po revizi PR #24 změnilo na mapě

27. prosince 2026 · [PR #24](https://github.com/Polik9000/World-through-their-eyes/pull/24) · [výchozí audit](PR24_INDEPENDENT_AUDIT.md) · [metodika](../KNOWLEDGE_DIFFUSION.md#česky) · [první uzavřené měření](knowledge-model/sealed-results.md)

**Doporučení MERGE AS EXPERIMENTAL BETA.** Zapnutí rozšířeného přenosu ponechat na uživateli. Na nových otázkách beta správně spojila místo, rok, roli, přípustnou sílu a druh přenosu v 7 ze 17 kladných případů. Stejně dopadlo PR před touto revizí. Všechny čtyři nové diplomatické otázky zůstaly bez zásahu. Přínos revize lze ukázat u konkrétních pramenů, příjemců a míst. Zlepšení schopnosti domýšlet další historické případy jsme neprokázali.

## Jak si změnu vyzkoušet

1. V nastavení zadejte Bangkok, 100,50° v. d., 13,75° s. š. Vyberte úředníka a rok 1833. U východního pobřeží USA najdete vysvětlení o pověřovací listině.
2. V detailu panáčka zapněte **Přenos znalostí · experimentální beta**. V roce 1834 teď zůstává hypotéza založená na paměti. Roku 1836 se objeví výměna ratifikačních listin. U běžného obyvatele se ze smlouvy mapa USA neodvodí.
3. Přepněte na **Pouze doložené**. Smlouva ani její možná paměť tímto filtrem neprojdou. Pro opačný příklad zkuste úředníka v Riu de Janeiru, 43,18° z. d., 22,90° j. š., roku 1895. Příslušné úřady vyjmenovaly zastávky poštovních tras přímo ve výnosu.
4. Výběr bety se přenese ve fragmentu odkazu jako `kd=1`. Bez něj se otevře běžný režim. Srovnávací strana B bez polohy nemůže vyhodnotit místní dostupnost zprávy.

| Co počítá aplikace | Bez zapnutí bety | Se zapnutou betou |
|---|---|---|
| Opravené přímé kontakty, nové místní zprávy a pravidla pro příjemce | Ano | Ano |
| Obchodní síť | Nejvýše jeden aktivní úsek | Nejvýše dva časově přípustné úseky |
| Vzpomínky a dochované záznamy jako dodatečný zdroj odhadů | Vypnuto | Zapnuto, s kontrolou rolí a kontinuity |
| Obecné povědomí po roce 1800 | Regionální kalendář z hlavní větve a místní zprávy | Místní zprávy a od roku 1950 také vzdělání |
| Pouze doložené | Stejný přísný filtr | Stejný přísný filtr |

**I vypnutá beta mění některé výsledky proti mainu.** Zejména méně často odvozuje přesvědčivou znalost ze samotné účasti v obchodní síti. V původních vývojových otázkách klesl počet překročení výslovného zákazu z 20 na 2, současně při skrytí databáze klesl počet nalezených kladných případů ze 108 na 104. V uzavřené sadě ubyly dva cíle. Tuto ztrátu pokrytí považuji za přijatelnou vzhledem k poklesu neopodstatněných odhadů v těchto případech. Přesná shoda se starým výchozím zobrazením zaručena není.

## Které vazby skutečně nesou vysvětlení

[Registr jednotlivých dvojic](knowledge-model/pairs.csv) má 200 řádků pro úseky 18 sítí a 107 pro přechody mezi společnostmi. U všech je určena orientace, časové meze z dat, použitelnost pro role, stav před a po revizi a četnost ve výchozím vzorku. U úseků vymezují sloupce `effective_start` a `effective_end` vnější meze průniků období sítě, členství, úseku a osídlení. Případná přerušení uvnitř obálky se počítají za běhu. U přechodů jsou to konec dřívější zóny a začátek následující zóny. Zóny se mohou překrývat. Záporný rozdíl není délka předání. U sítě jde směr od pozorovatele k oblasti, o níž mohl vědět. U přechodu jde od dřívějšího držitele k novému příjemci.

Tato kontrola všech 307 dvojic rozlišuje stav důkazů a příležitost k přenosu. Individuální historická rešerše se soustředila na nejčastěji používané vazby. U zbývajících dvojic chybí nové nezávislé ověření konkrétních pasáží. [Prameny modelu](../../data/knowledge/sources.json) mají 250 záznamů oproti 164, včetně katalogů, odborných výkladů, souhrnů a statistických zdrojů. Jejich citace nemění klasifikaci pramenů atlasu po PR #25.

| Původní dvojice | S vlastní citací předtím | Nyní | Nově s citací | Dosud bez ní |
|---|---:|---:|---:|---:|
| [Síťové úseky](../../data/knowledge/legs.json) | 22 | 81 | 59 | 119 |
| [Přechody mezi společnostmi](../../data/knowledge/lineages.json) | 3 | 15 | 12 | 92 |

**71 párů získalo zdroj přímo k dvojici.** Někdy dokládá předmět, jednu plavbu, jindy důvod předání omezit. Počet historicky prokázaných toků znalostí z toho určit nelze. Samostatnou dataci má jen 40 úseků, citaci i dataci 29. Obousměrnost předpokládá stále 190 z 200 úseků, dříve 194. Ze zdrojovaných úseků je 43 tras, 23 zpráv, 6 dokladů pohybu předmětů, 6 dalších výslovně nejistých kontaktů a 3 ostatní citované kontakty. Prvním třem kategoriím model připouští nejvýše hypotézu. Předměty samy neumožňují pokračovat přes prostředníka.

- **Priority podle dopadu.** V původním modelu bylo na 153 místech, ve 29 vybraných letech a pěti rolích 21 660 použitelných pohledů. Z 27 950 použití úseku ve vybraných vysvětleních měla dvojice původně vlastní citaci u 2 148 použití. Nové zdroje pokrývají 17 517 použití téhož starého vzorku. U 411 uložených spojení dřívějšího držitele s pozorovatelem je to 0 a 402. Zbývajících devět připadá na křesťanskou Núbii a Amazighy, kde je předání zablokováno. Mnohé výskyty opakují jednu událost.
- **Skutečně vybraná vysvětlení.** V druhém vzorku 95 bodů, 11 let do roku 1790 a pěti rolí mělo před revizí citaci na každém úseku 253 z 5 401 síťových vysvětlení (4,7 %). Po revizi 2 768 z 5 261 (52,6 %). Alespoň jedna chybí u 2 493, všechny u 2 291. Počet pravděpodobných síťových vysvětlení tu klesl z 24 na nulu. To varuje i před podhodnocením skutečných obchodních znalostí.
- **Nové místo nebo jen lepší vysvětlení.** K 39 kanálům v [hubs.json](../../data/knowledge/hubs.json) přibylo 27. Kilwa je starší opravený záznam. Oddělených 111 vazeb osídlení se do přírůstku nepočítá. Při [samostatném odebrání každé z 28 událostí](knowledge-model/event-impact.md) v jejím výchozím roce zmizelo v betě 29 ze 41 kombinací role a cíle, v běžném režimu 32. Ostatní cíle zůstaly i díky jiné cestě. Jde o výběr z nových dat, nikoli odhad účinku na náhodném místě. Vyloučené role nezískaly změnu cíle, stupně ani kategorie vysvětlení ani při rozšířeném přístupu. Panel je přesto může informovat o místním kontextu.

## Co pramen dovoluje přenést

| Situace | Závěr pro atlas |
|---|---|
| Řecký svět a jižní Galie, 824 použití úseku | [Strabón o Massalii](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/4A%2A.html) rozlišuje původ z maloasijské Fókaie. [Attické nádoby z vraku Lequin](https://archeologie.culture.gouv.fr/archeo-sous-marine/en/lequin-1-porquerolles-var) dokládají oběh zboží. Celé řecké oblasti z nich nelze připsat znalost Galie. |
| Múza, Adúlis, Rhapta | [Periplús, §§ 4–6, 16, 21](https://depts.washington.edu/silkroad/texts/periplus/periplus.html) opravňuje k jednostrannému odhadu pro některé plavce. Polohu Rhapty neznáme přesně. Čtvrtá opravená orientace vychází z [plánu plavby z Adenu na Cejlon](https://geniza.princeton.edu/en/people/bilal-b-jarir-al-awhadi/). [Kalambu](https://geniza.princeton.edu/en/places/colombo/) může být Kolombo. |
| Kilwa a Mogadišo | [Vyprávění Ibn Battúty](https://sourcebooks.web.fordham.edu/source/1354-ibnbattuta.asp) o tom, co slyšel od obchodníka, podporuje roku 1331 možnost povědomí o Sofale. [Nálezy v Kilwě](https://whc.unesco.org/en/list/144) nedokládají zpětně přesnou arabskou geografii místních lidí. [Východoafrické posádky v Adenu](https://research-information.bris.ac.uk/ws/portalfiles/portal/94157546/Fleisher_et_al_2015_American_Anthropologist.pdf#page=9) model vztahuje konkrétně k Mogadišu v přibližném období 1230–1299. |
| Sicílie a východní Středomoří | [Přistěhovalec v Týru](https://geniza.princeton.edu/en/documents/3223/) psal o poměrech na Sicílii. Rok 1050 zastupuje polovinu století. [Palermo](https://geniza.princeton.edu/en/documents/5926/) a [Alexandrie](https://geniza.princeton.edu/en/documents/2554/) mají vlastní dopisy a odlišné směry. U sporného roku 1056 či 1061 dostala konkrétní zpráva až pozdější datum. |
| Aden a jižní Indie | [PGP 4738](https://geniza.princeton.edu/en/documents/4738/) rozlišuje přijaté zboží a dopisy ztracené cestou. Známe adresáta, doručení každé zprávy nikdo nezaručil. |
| Ning-po, 1323 | [Vrak u Sinanu](https://www.museum.go.kr/ENG/contents/E0202030000.do?exhiSpThemId=4185&listType=list&menuId=past&schM=view) a [doklady o japonských návštěvnících](https://www.metmuseum.org/art/collection/search/44506?amp=&sortBy=Relevance) podporují konkrétní cíl plavby z Číny. Nález u Koreje nepřidává místnímu obyvatelstvu znalost trasy. |
| Tikal, 378 | [Nápisy a vykopávky](https://www.cambridge.org/core/journals/antiquity/article/teotihuacan-complex-at-the-classic-maya-city-of-tikal-guatemala/1ABD72745DB20D55493B1A47CF267E77) spolu s [oltářem](https://www.cambridge.org/core/journals/antiquity/article/teotihuacan-altar-at-tikal-guatemala-central-mexican-ritual-and-elite-interaction-in-the-maya-lowlands/78F1EE665FD51C6B41457872CDA20A80) dovolují hypotézu o kontaktu dvorských kruhů se středním Mexikem. Jméno centra, znalost cesty i přímá nadvláda zůstávají otevřené. |
| Oceánie | [Původ kamene z Talasiu](https://onlinelibrary.wiley.com/doi/full/10.1002/arco.5223) spojuje Tongu a Fidži. Nepočítáme z něj počet prostředníků. [Chronologie osídlení](https://pmc.ncbi.nlm.nih.gov/articles/PMC3033267/) a [původ kamene na Mangaie](https://pmc.ncbi.nlm.nih.gov/articles/PMC4961153/) mají jiný předmět zkoumání než konkrétní ústní tradice. |

### Sedm dříve přehlédnutých diplomatických případů

Původní výběr zpráv neměl právě tyto cesty od jednání k místnímu příjemci. Vzdálenost, obchodní sousedství nebo existence transoceánské dopravy k tomu nestačily. Všech sedm teď dostává místní hypotézu pro zúčastněné úředníky. Každý směr potřebuje vlastní oporu. Všechna tato pozorování už jsou vývojová.

| Případ a pozorovatel | Co se k němu mohlo dostat |
|---|---|
| D1 Versailles 1686 | [Poselstvo a Naraiův dopis](https://en.chateauversailles.fr/discover/history/key-dates/reception-ambassador-siam-1686) zmiňují Siam. Opačný směr má oddělené [jednání v Louvu roku 1685](https://image.mfa.go.th/mfa/0/4OJCTby7gE/From_Extraterritoraility_to_Equality_Owart_Suthiwartnarueput.pdf#page=28). |
| D2 Versailles 1715 | [Přijetí perského vyslance](https://en.chateauversailles.fr/discover/history/key-dates/reception-ambassadors-persia-1715) dokládá dvorský kontakt. Neznáme znalosti diváků průvodu. |
| D3 Marrákeš 1786 | [Smlouvu](https://history.state.gov/countries/morocco) doplňuje [rozbor Barclayovy zprávy o mapě a otázkách na přístavy](https://escholarship.org/content/qt9pf6v1wt/qt9pf6v1wt_noSplash_3a00642556f37310e751737785073a6b.pdf?t=prk17r#page=32). Středoatlantská oblast je nejistá zástupná volba pro partnera, konkrétní přístav nedokážeme určit. |
| D4 Bangkok 1833 a 1836 | [Preambule](https://www.govinfo.gov/content/pkg/STATUTE-8/pdf/STATUTE-8-Pg454.pdf) uvádí Washington v souvislosti s Robertsovým pověřením. [Výměna ratifikací](https://history.state.gov/countries/thailand) má vlastní datum. Znalost názvu neznamená přesnou polohu. |
| D5 Kanagawa 1854 | [List prezidenta Fillmora](https://afe.easia.columbia.edu/ps/japan/fillmore_perry_letters.pdf#page=3) jmenuje Washington. [Smlouva](https://history.state.gov/countries/japan) poskytuje místní kontext. Pacifická trasa sama by východní pobřeží neodůvodnila. |
| D6 Washington 1860 | [Sté výročí mise](https://www.govinfo.gov/content/pkg/STATUTE-74/pdf/STATUTE-74-PgC61.pdf#page=3) uvádí její přijetí. Připomínka R1 roku 1960 je druhý záznam ze stejného pramene. Mezilehlé století zůstává bez automatické kontinuity. |
| D7 Londýn 1824 | [Havajský královský pár](https://www.nlm.nih.gov/nativevoices/timeline/737.html) zemřel před plánovanou královskou audiencí. [Havajská perspektiva](https://manoa.hawaii.edu/nhss/2019/07/18/aloha-%CA%BBino-%CA%BBoukou-la-1-i-europa/) připomíná místa návštěvy. Odhad se týká lidí, kteří se na návštěvě podíleli. |

Ve [staré sadě](knowledge-model/REVISION_RESULTS.md) přibylo sedm diplomatických zásahů a R1. Součet stoupl ze 4/12 na 12/12, tři časové kontroly zůstaly bez předčasného zásahu. Starý test přijímal libovolný mechanismus. Ve Fustátu roku 1212 dříve stačila antická Galie. Nyní je k dispozici [konkrétní dopis o uprchlících](https://genizahfragments.lib.cam.ac.uk/2021/06/18/refugee-week-2021-french-refugees-flee-to-egypt/). Původní starší zmínka může v podkladech zůstat vedle něj.

### Co se stane při změně společnosti

U 107 přechodů rozlišuje registr 13 zákazů převzetí, 11 předání omezených na vybrané role, 5 příchodů bez dědění, 2 další citované vazby a 76 případů bez doloženého přenosu. Tyto kategorie odpovídají pravidlům modelu. Počet citací v první tabulce je samostatný údaj. Například [rozmanitý původ pohřbených osob](https://pmc.ncbi.nlm.nih.gov/articles/PMC12873284/) nedává právo přenést znalosti Džómonu do pozdějšího Japonska.

Ve 34 místech a pěti rolích při porovnání 18 582 změn roku zmizelo 4 340 položek oproti 4 329 dříve. [Ztráty položek, které byly rok předtím doložené nebo pravděpodobné](knowledge-model/strong-losses.csv), stouply z **12 na 87**. Počet zahrnuje opakování napříč rolemi. Nových 75 připadá přesně na tři přechody.

- **Bagdád 1259, 48 výskytů.** [Pozdější rukopisná výroba](https://www.metmuseum.org/toah/ht/07/wam.html) dovoluje uvažovat o vzdělancích. U dalších rolí se staré znalosti po dobytí města v modelu nepřebírají.
- **Cusco 1533, 23 výskytů.** [Správa kipu u domorodých autorit](https://tile.loc.gov/storage-services/master/gdc/gdcebookspublic/20/19/66/80/58/2019668058/2019668058.pdf#page=41) ponechává prostor pro hypotézu u úředníků.
- **Sevilla 1493, 4 výskyty.** [Překlady v Toledu](https://plato.stanford.edu/entries/aristotle-text/) podporují možnost čtení u učenců, ovšem nikoli obecné pokračování přístupu po [pádu Granady](https://www.metmuseum.org/essays/the-art-of-the-nasrid-period-1232-1492). Přenos mezi městy je zde slabý předpoklad.

Zbývá sedm grónských a pět kyjevských výskytů z předchozí verze. **Zmizení z mapy vyjadřuje ztrátu opory pro danou roli.** Žádný z těchto počtů není dokladem kolektivního zapomenutí. Prudké přechody jsou významná slabina časové osy. Ani dochování díla samo nedokládá okruh čtenářů. U 53 nositelů, 79 tradic či exemplářů a 250 stop má 52 posloupností mezeru delší než 100 let. [Citlivost](knowledge-model/sensitivity-revision.md) ukazuje, že prodloužení předpokládané platnosti stopy ze 100 na 200 let přidá po roce 1800 asi 8,9 % odhadů. Prodloužení nebylo použito.

## Co ze 682 tvrzení panáček využije

[Měření po jednotlivých tvrzeních](knowledge-model/placements.csv) používá 172 pevných poloh včetně míst nových příjemců, 224 různých let prvního doložení či pramene, pět rolí a oba režimy evidence. Pro každou verzi vzniklo 373 620 pohledů s pozorovatelem. Výběr společnosti je automatický. Počítá se nejlepší uplatnění v příslušném roce včetně vedlejšího tvrzení či citace v `contextClaim`. Jedno tvrzení spadá vždy do právě jednoho řádku. Tato účelově rozšířená síť měří dostupnost, nikoli četnost zobrazení u návštěvníků.

| Nejsilnější použití | main | Před revizí | Beta po revizi |
|---|---:|---:|---:|
| Pouze doložené | 183 | 183 | 194 |
| Skupinové nebo odvozené pouze v rekonstrukci | 67 | 67 | 67 |
| Pouze kontext pro odhad | 7 | 109 | 122 |
| V daném vzorku nenalezeno | 425 | 323 | 299 |
| **Uplatnilo se alespoň jako kontext** | **257** | **359** | **383** |

Všech **24 nově použitých tvrzení** bylo dříve mezi nenalezenými. Z 299 zbylých patří 228 individuálním perspektivám, 35 civilizacím, 23 komunitám a 13 společenským skupinám. Zkušenost cestovatele nelze plošně rozdat obyvatelům jeho vlasti. Při zkoušce bez konkrétní polohy má v roce pramene vazbu na společnost 261 tvrzení a přísným filtrem projde 167. Tento starší ukazatel nepostihuje místní výjimky.

Pro srovnání s minulým auditem proběhla i [původní užší zkouška](../../scripts/research/expansion-activation.mjs) se stejnými místy pouze v roce prvního doložení. Ze skupiny 99 našla 4 přísně doložené, 47 jen v rekonstrukci, 3 jen v kontextu (dříve 1), 41 bez vazby, 1 mimo časové okno a 3 další bez zásahu. U skupiny 14 zůstal výsledek ve stejném pořadí 0, 4, 5, 0, 0 a 5.

[Devět pravidel](../../data/knowledge/audiences.json) vyžaduje současně správný zdroj, identifikátor tvrzení, zónu, blízkost místa, rok a roli. Testy ověřují i primární vysvětlení přímo v těchto místech.

- **11 přímo doložených.** [Brazilský výnos z 25. července 1895](https://www2.camara.leg.br/legin/fed/decret/1824-1899/decreto-2054-25-julho-1895-518881-publicacaooriginal-1-pe.html) jmenuje přístavy. Znalost jejich názvů je oprávněná u autorů a příslušných úřadů. Neprokazuje doručení zásilky ani osobní návštěvu úředníka.
- **13 kontextových.** Pět obchodních zmínek k trasám přes Egypt a Irák kolem roku 885, čtyři zprávy z Malindi a Kalikatu roku 1498, dvě odlišné skupiny v Nome roku 1988 a dvě zmínky z výpovědi pamětnice Yolŋu zachycené roku 2008. V Nome oddělujeme školáky od organizátorů, v Kalikatu místní posádky od obchodníků. U ústního svědectví neznáme přesné místo ani rozsah sdílení. Datum záznamu nepřenášíme zpět na celé generace.
- **Zpřísnění PR #25 trvá.** Katalog má 658 tvrzení s AI kontrolou na úrovni pasáže a 24 s ověřeným umístěním, žádné s odbornou recenzí. U 56 ze 174 zdrojů není zaznamenána kontrola vydání. Z 24 slabších tvrzení se do přísného režimu nedostalo žádné, šest se objevilo jako kontext a jedno jen v rekonstrukci. Všech 194 přísně dostupných má přímý doklad s podporou pasáže. V obecném srovnání 12 240 přísných pohledů je proti `e247842` nula rozdílů a proti mainu čtyři pro severskou Skandinávii. Tato menší zkouška neobsahuje cílenou kombinaci z Ria.

## Moderní svět od roku 1800

[Podrobná tabulka pěti rolí a jednotlivých míst](knowledge-model/modern-grid.md) rozlišuje celkové povědomí o světadílu a informaci o konkrétním regionu. Pro běžného obyvatele jsme sledovali 95 pevných bodů bez populační váhy, nejvýše sedm světadílů na bod. První čtyři sloupce počítají body s alespoň jedním světadílem. Poslední dva počítají jednotlivé světadíly z maximálně 665 odhadů v betě.

| Rok | main | Před revizí | Beta | Bez bety | Pravděpodobné | Hypotézy |
|---|---:|---:|---:|---:|---:|---:|
| 1850 | 0 | 1 | 1 | 1 | 0 | 1 |
| 1900 | 17 | 1 | 1 | 17 | 0 | 1 |
| 1950 | 95 | 83 | 83 | 95 | 204 | 377 |
| 1975 | 95 | 89 | 89 | 95 | 350 | 273 |
| 2000 | 95 | 94 | 94 | 95 | 434 | 224 |
| 2026 | 95 | 94 | 94 | 95 | 511 | 147 |

**Hodnocení jednotlivých období.** U učenců v betě alespoň jeden světadíl dostalo postupně 26, 32, 93, 93, 95 a 95 bodů. Vývoj příležitostí k poznání světa má historickou oporu. Podíly znalých osob z těchto počtů vyčíst nelze.

- **1800–1850.** Existovaly tištěné mapy včetně [japonského vydání kolem roku 1850](https://oshermaps.org/exhibitions/map-commentaries/world-map-explanations-lands-and-oceans). [Mitchellova školní geografie](https://www.loc.gov/resource/gdcmassbookdig.mitchellsschoolg00mitc/?st=gallery) dává ve Filadelfii čtyři jasně přiřaditelné světadíly, Ameriku nedělíme podle pozdější konvence. V Honolulu dokládají [inzeráty ve vydání z 13. července](https://tile.loc.gov/storage-services/service/ndnp/hihouml/batch_hihouml_lilac_ver02/data/sn82015408/00237289687/1850071301/0037.pdf#page=1) evropské směnky v obchodním tisku. Mimo doložená publika je velmi řídký výsledek především mezerou zdrojů.
- **1900.** Pouhý jeden bod s obecným povědomím u běžného obyvatele je málo věrohodný. [Fukuzawova dětská geografie z roku 1869](https://www.ndl.go.jp/kaleido/e/entry/14/2.html) a [napojení telegrafu z Austrálie přes Jávu roku 1872](https://www.nma.gov.au/defining-moments/resources/overland-telegraph) dokládají odlišné cesty. Až [telegram otištěný v Dunedinu](https://paperspast.natlib.govt.nz/imageserver-periodicals/NZT19000816.pdf#page=20), [zprávy o Pekingu v San Francisku](https://www.loc.gov/resource/sn85066387/1900-10-09/ed-1/?st=text) a [o jižní Africe ve Washingtonu](https://tile.loc.gov/storage-services/service/ndnp/dlc/batch_dlc_japanesechin_ver01/data/sn83045462/00280655326/1900032701/0081.pdf#page=1) dávají místnímu čtenáři konkrétní geografický obsah. [Jízdní řád z Honolulu](https://tile.loc.gov/storage-services/service/ndnp/hihouml/batch_hihouml_brick_ver01/data/sn82015415/00237283892/1900080301/0647.pdf#page=1) vymezuje možnosti námořní přepravy. Prodej novin, jazyk ani skutečné uskutečnění spoje z těchto zmínek neznáme.
- **1950.** Skok z 1 na 83 bodů vysvětluje začátek statistické řady, nikoli náhlá změna znalostí. [Přenos rozhlasu a jeho rušení](https://2009-2017.state.gov/documents/organization/175499.pdf#page=12) ilustrují meze dosahu. [Zpráva ze Soulu](https://tile.loc.gov/storage-services/service/ndnp/dlc/batch_dlc_2lange_ver01/data/sn83045462/00280606194/1950102801/0520.pdf#page=1) doplňuje jmenovitý cíl v tisku. Technická možnost vysílat neříká, kdo poslouchal.
- **1975.** [Satelitní přenos z Tokia v roce 1964](https://www.olympics.com/ioc/news/technological-innovations-at-the-olympic-games-tokyo-1964) a [společný televizní příjem v indickém programu SITE](https://atom.archives.unesco.org/downloads/ag-12-audiovisual-archives.pdf#page=113) ukazují, proč počet přístrojů a počet diváků nelze zaměňovat. [Pokyny k evakuaci ze Saigonu přes Guam](https://www.fordlibrarymuseum.gov/sites/default/files/pdf_documents/library/document/0204/1511800.pdf#page=7) dávají úřednímu publiku ve Washingtonu dva konkrétní cíle. Přímý kvantitativní účinek rozhlasu a televize na obyvatele zůstává nezměřený.
- **2000.** [Digitální rekonstrukce Olympie v Sydney](https://files.eric.ed.gov/fulltext/ED482086.pdf#page=2) dokládá konkrétní příležitost setkat se s místem v Řecku. Samotné připojení k internetu nedokazuje návštěvu výstavy. V tomto roce má 93 z 95 bodů doplňující internetový údaj.
- **2026.** V betě je široké povědomí na 94 místech a stupně se liší. Pro Grónsko chybí použitelná školní řada. Běžný režim stejně jako main dává 665 pravděpodobných výsledků z 665, což je příliš jednotné. V betě má každý ze sledovaných běžných obyvatel od roku 1950 v měřených letech buď všech sedm světadílů, nebo žádný. I to je příliš hrubé. Místní zpráva o městě sama nezpůsobí vybarvení světadílu.

**Přínos proti předchozímu PR je lokální a vysvětlující.** V tabulce pro běžného obyvatele se počet obecných zásahů nezměnil. Školní prahy nebyly upraveny podle výsledků. Statistika od roku 1950 používá rekonstrukci školního vzdělání a dostupné údaje o gramotnosti osob ve věku 15+. Školní odhad pro rok 2026 je prodloužení řádku 2020. Podíl uživatelů internetu v celé populaci uvádíme zvlášť, bez zvýšení síly nebo doplnění mezery ve školství. Z [ITU prostřednictvím WDI](https://data.worldbank.org/indicator/IT.NET.USER.ZS) je v balíku 3 445 pozorování za 143 zemí a území z let 2000–2025. Bere se poslední známý rok nejvýše dva roky zpět, v roce 2026 má kontext 92 z 95 bodů. Národní podíl neudává znalosti žádného jednotlivce.

[Metodika](../MODERN.md#česky) a [licenční záznamy](../LICENSING.md#regional-statistics-in-the-release-tree) obsahují omezení, původ, změny, otisky a podmínky CC BY 4.0. Původní problematické statistické soubory se do stromu nevrátily. Dřívější commity je stále mohou obsahovat. Z archivů a publikací přebíráme bibliografické odkazy a vlastní shrnutí. Skany, překlady ani rozhlasové či televizní záznamy v balíku nejsou.

## Nová uzavřená validace

[Otázky s prameny](../../tests/validation/sealed.mjs) a [protokol](../../tests/validation/PROTOCOL.md) byly uloženy v [abe63cd](https://github.com/Polik9000/World-through-their-eyes/commit/abe63cd1e9f42c06bc94f9586f45a043e3fd4774) před změnou dat i pravidel. [Kandidát 46a278f](https://github.com/Polik9000/World-through-their-eyes/commit/46a278f60d47a3a37f7546eacdc1decdbd1dd349) byl uzavřen před prvním měřením. Protokol ani model se podle výsledků neměnily. Stejná základní data, osídlení a geometrie po PR #25, u každé verze vlastní doplňkové tabulky a algoritmus. Výsledek nelze připsat pouze algoritmu.

[První získané odpovědi](knowledge-model/sealed-first.json) · [hodnocení každé otázky](knowledge-model/sealed-results.md) · [čtení mechanismů v uložených odpovědích](../../scripts/knowledge/score-sealed.mjs)

| Kritérium | main `d7ff63e` | Před `e247842` | Beta `46a278f` | Bez bety |
|---|---:|---:|---:|---:|
| Cíl ve správném směru, roce a roli ze 17 | 10 | 11 | 11 | 8 |
| Zároveň přípustná síla ze 17 | 8 | 10 | 10 | 7 |
| Zároveň odpovídající druh přenosu ze 17 | 4 | 7 | 7 | 4 |
| Z toho nové diplomatické případy ze 4 | 0 | 0 | 0 | 0 |
| Časová omezení z 5 | 4 | 4 | 4 | 4 |
| Omezení podle role ze 2 | 1 | 1 | 1 | 1 |

Kladná kritéria jsou vnořená. U jedné otázky nelze vzít sílu z jednoho výsledku a mechanismus z jiného. Zakázána byla náhrada roku, role i polohy. Souřadnice u Čemulpcha v Koreji (D10 a R2) a u Jižního ostrova Nového Zélandu (X5) skončily v masce vody. Všechny tři otázky se počítají jako neúspěch, včetně záporných kontrol. U ostatních čtyř časových a jedné společenské kontroly nebyl zákaz překročen.

- **Sedm shod bety.** T4 používá zprostředkovaný obchod po Hedvábné stezce, B1 překlady a rukopisy kolem Süan-canga, T7 návštěvu Mansy Músy v Káhiře, P1 tisk Kolumbova dopisu a I1 incké posly. T4 nepotvrzuje doručení konkrétního sogdského dopisu a B1 četbu konkrétního díla. S1 a S2 prošly díky výslovně povolené národní školní statistice. Místní osnovy model nezná. Mimo tyto dvě školní otázky je výsledek 5/15. Kdyby se obecná prodleva map počítala jako školství, obě verze s kalendářem by získaly po dvou bodech navíc. Protokol ji nepřijímá.
- **Stejné místo nestačí.** U A1 se Egypt objevil díky paměti starší amarnské korespondence. Chetitská smlouva v odůvodnění chybí. T5 našla Arábii ze sousedství Fustátu. T6 v Adenu připsala obchodu příliš velkou jistotu. C3 vychází z tradice o Hawaiki místo konkrétního obnovení vazby spojené s Tupaiou. A2, C2 a všechny D8–D11 zůstaly bez použitelné odpovědi.
- **Diplomacie se nezobecnila.** Brazilský vyslanec ve Washingtonu roku 1824, Lima roku 1827 a Addis Abeba roku 1903 postrádají cílovou oblast. U korejské smlouvy roku 1882 selhala už volba pozorovatele. Při dalším vývoji je nutné oddělit chybu pobřežní geometrie od chybějících dat. Přidání těchto čtyř epizod po měření by nebylo novou validací.

Sada je oddělená od výběru dat a ladění. Autorství ani ruční posouzení názvů mechanismů nebylo zaslepené. Témata se místy překrývají s historickými podklady atlasu a některé otázky jsou párové. Jde o malý účelový soubor, ne o populační přesnost. Případy neověřují kalibraci pravděpodobnosti ani celý interval platnosti. Po zveřejnění jsou pro další vývoj známé.

## Další měření a technické kontroly

[Úplné srovnání](knowledge-model/REVISION_RESULTS.md) používá původních 190 vývojových očekávání. Při skrytí všech tvrzení v indexu ponechává pomocné tabulky a připouští nejlepší oprávněnou roli. Jde o měření pokrytí se známými závislostmi mezi podklady.

| Ukazatel | main | Před | Beta | Bez bety |
|---|---:|---:|---:|---:|
| Původní vývojové případy ze 190 | 94 | 160 | 157 | 114 |
| Kladné skryté případy z 221 | 108 | 132 | 132 | 104 |
| Z nich pravděpodobné | 69 | 35 | 34 | 34 |
| Překročení čtyř doložených záporů | 0 | 0 | 0 | 0 |
| Cizí oblasti u obchodníka před rokem 1500, medián / 90. percentil / maximum | 9 / 20 / 32 | 3 / 10 / 17 | 3 / 9 / 17 | 3 / 7 / 14 |
| Průměr výpočtu v ms | 0,285 | 0,528 | 0,537 | 0,291 |

Dva ztracené vývojové zásahy připadají na přímé kontakty a jeden na paměť. Síť se u obchodníků proti mainu výrazně zmenšila. U běžného obyvatele před rokem 1500 činí medián, 90. percentil a maximum v betě 1 / 3 / 6, stejně jako před revizí. Počet 95 geografických oblastí se nemění. [Měření výkonu](knowledge-model/timing.md) zahrnuje čtyři kola po 7 600 voláních po zahřátí v Node 24.24.0, s proměnným pořadím. Průměr čtyř 95. percentilů bety je 1,004 ms. Jde o výpočet pohledu bez kreslení.

- [Kontroly na GitHubu s novým českým scénářem](https://github.com/Polik9000/World-through-their-eyes/actions/runs/52179692540) prošly včetně dat, 866 testů ve 34 souborech, produkčního sestavení, osmi prohlížečových skriptů, automatické kontroly přístupnosti a reprodukce výzkumné fronty. Hlavní prohlížečová sada prošla 177/177. Lokálně prošlo `npm run check`. Hlavní soubor JS měl 875,91 kB, po gzip 278,16 kB, MapLibre je samostatný soubor.
- [Test českého rozhraní](../../tests/e2e/diffusion.mjs) kontroluje na 320 × 640, 320 × 660, 375 × 720 a 390 × 844 přepnutí, obnovu odkazu, historický popis, paměť, Pouze doložené, dostupnost vysvětlení posunem, přesah do šířky i výšku mapy. Při dodatečné vizuální kontrole po uzavření modelu se ukázalo, že rozbalený detail panáčka mapu příliš stlačuje. Změna stylů seskupila tři tlačítka s přístupnými názvy do řádku nad volbou role. S otevřeným detailem v Bangkoku roku 1834 se v českém rozhraní zvětšila výška mapy z 28 na 103 px při 320 × 640 a ze 42 na 123 px při 320 × 660. Na 390 × 844 zůstala 204 px. Na nejmenším displeji se vysvětlením stále musí posouvat. Další sady zkoušejí mimo jiné šířku 360 px, cesty a 73 směrů kontaktů. Místní běh širší sady s WebGL jednou vypršel při snímkování. Celá sada prošla v Chromium na GitHubu. Šlo o emulaci, skutečný telefon a čtečka obrazovky zůstávají neověřené.
- Validace má nula chyb a pět upozornění. Pět polygonů bez zdrojované kotvy zůstává obrysem, 29 útvarů používá přiznané moderní hranice, devět je schematických kruhů. Nevyužité jsou `azores-madeira` a `dyer-2002`. [Zpráva o ověření](VERIFICATION_REPORT.md) a pravidla z PR #25 zůstávají nedotčena.

## Reprodukce

Z kořene úplného klonu s dostupnými uvedenými commity, na stromu této revize. Soubory CSV a tabulky vycházejí na standardní výstup. V archivu je `working tree` přejmenováno na `46a278f`, časy jsou měřeny odděleně. U přechodů se při `WTTE_LOSSES=1` podrobnosti vypisují na chybový výstup vedle hlášení Gitu.

```sh
npm ci
npm run check
node scripts/knowledge/modern-access.mjs --check
node scripts/knowledge/review-usage.mjs | node scripts/knowledge/link-ledger.mjs
node scripts/knowledge/provenance.mjs
node scripts/research/expansion-activation.mjs
node scripts/knowledge/pins.mjs
node scripts/knowledge/event-impact.mjs
node scripts/knowledge/modern-grid.mjs
node scripts/knowledge/external.mjs d7ff63e e247842
node scripts/knowledge/compare.mjs d7ff63e
WTTE_LOSSES=1 node scripts/knowledge/compare.mjs e247842
node scripts/knowledge/compare.mjs d7ff63e default
node scripts/knowledge/sensitivity.mjs
node scripts/knowledge/performance.mjs d7ff63e e247842
node scripts/knowledge/sealed.mjs
node scripts/knowledge/score-sealed.mjs
npx playwright install --with-deps chromium
npm run e2e
```

`sealed.mjs` odmítne změněné vstupy, `score-sealed.mjs` čte uložené první odpovědi. Nové měření je nepřepisuje. Význam jednotlivých příčin a cíle otázek lze zkontrolovat proti výše uvedeným pramenům.

**Před případným zapnutím ve výchozím stavu** má největší hodnotu odlišit předání konkrétní zprávy od pouhého zachování instituce, doplnit chybějící mimoevropská místní média před rokem 1950, opravit pobřežní výběr pozorovatelů a nahradit společný školní práh podklady pro jednotlivé světadíly. Další srovnání potřebuje čerstvé otázky sestavené mimo autory modelu.
