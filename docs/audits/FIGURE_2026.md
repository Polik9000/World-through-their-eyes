# Panáček v atlasu do roku 2026

Kontrola ze 16. a 17. prosince 2026 vychází z `main` po PR #17 (`2eec453`). [Metodika česky a anglicky](../LOCAL_PERSPECTIVE.md) popisuje výpočet. Tento report zachycuje konkrétní pozorování, rozhodnutí a mezery.

## 1. Přesun a kamera

V původním produkčním buildu při 1280 × 800 px se po přesunu z Madagaskaru nad oceán změnila horní hrana mapy z 213,94 na 268,94 px. Při dalším vodorovném pohybu se šířka vypočítaná z kurzoru změnila z 17,41° j. š. na 4,69° j. š. I první uchopení posouvalo souřadnice, protože kurzor zpravidla neleží v kotevním bodě.

- Equal Earth původně při každém pohybu měnil globální stav. Vložení dalšího panelu nad mapu měnilo geometrii SVG, z níž se vypočítal další bod. Na malé obrazovce se po změně perspektivy mohl spustit také automatický výřez. Detail po změně souřadnic dostával požadavek na přizpůsobení kamery.
- Přehled zachytí ukazatel, zachová odsazení úchopu a pohybuje jen značkou. Přesnou polohu zapíše při puštění. Zrušení gesta obnoví výchozí transformaci. Zpětná projekce odmítá body za okrajem mapy, které by se přetočily přes datovou hranici. Detail a glóbus používají nativní tažení MapLibre a zápis při jeho ukončení.
- Stav oceánu nebo místa bez osídlení využije stejnou hlavičku jako platná perspektiva. Uživatel může potvrdit přesun na blízké osídlené místo a vrátit ho zpět. Hledání zůstává přibližné, na stupňové mřížce doplněné středy ostrovů.
- Měření po puštění odhalilo ještě změnu výšky o 18,84 px při zmizení barevného klíče pod mapou. Klíč má nyní vlastní řádek. Při kontrole českého rozhraní na 360 px zasahovaly do značky také ovladače projekce. Na úzké obrazovce mají s aktivním panelem vlastní místo pod mapou.

## 2. Pobřeží a osídlení

Antananarivo se na původní masce vyhodnotilo jako pevnina. Zdánlivý oceán ve vnitrozemí šlo reprodukovat změnou souřadnic při tažení. Na pobřeží existoval druhý nezávislý problém. Linie po zjednodušení na 0,06° a zaokrouhlení na dvě desetinná místa odřízla například body 48,24° v. d., 21,596° j. š. a 43,316° v. d., 22,587° j. š.

Další chyba se projevovala až po otevření sdíleného odkazu. Bod 48,265° v. d., 21,596° j. š. patří podle nové masky na Madagaskar. Zaokrouhlení v adrese na 48,27° a −21,60° jej přesunulo na moře. Odkaz nyní uchová přesné hodnoty výpočtu. Vyšší přesnost zápisu nezvyšuje rozlišení podkladu. Detail a glóbus sjednocují délku na základní rozsah také při průchodu datovou hranicí.

[Generátor](../../scripts/refine_islands.py) vybírá celé odpovídající komponenty z [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson). Pro běžné velké ostrovy používá podrobnější zpracování podkladu 1 : 50 milionům. Pro Madagaskar, americkou pevninu a ostrov Montréal používá podklad 1 : 10 milionům. Referenční body vybírají polygon při sestavení. O výsledku kliknutí rozhodují jeho skutečné hrany a otvory. Stejná maska slouží mapě, ořezu oblastí i funkci `locate()`. Index hran podle zeměpisné šířky urychluje opakované dotazy.

Testy zahrnují západní i východní pobřeží, okolní oceán, Srí Lanku, Honšú, Borneo, Novou Guineu, Velkou Británii, Island, Severní ostrov Nového Zélandu, Kubu, Sumatru a čtyři americká města u vody. Zůstává měřítkové omezení u drobných ostrůvků, ústí řek a přístavních mol. Atlas používá dnešní pobřeží ve všech letech. Starší pomocné kruhy u 32 malých ostrovů zůstaly zachovány. Změny hladiny moře ani historické pobřežní linie se nepočítají.

## 3. Co skutečně vykreslil PR #17

Při otevření živých GitHub Pages v Chromiu odpovídal soubor `index-DK1olhFS.js` původnímu buildu. V roce 1800 při roli obchodníka měly vykreslené SVG oblasti nenulovou šířku.

| Poloha v pořadí délka, šířka | Živá verze po #17 | Výklad |
|---|---|---|
| −100, 47 | Britské ostrovy a Francie | Hypotéza severního obchodu s kožešinami |
| −100, 34 | Pyrenejský poloostrov | Hypotéza přes kontakt s Novým Španělskem |
| −75,16, 39,95 | Britské ostrovy a Francie přes síť severních planin | Nepřiměřené rozšíření přes vzdáleného člena sítě |

Opakovaná kontrola 17. prosince na živých Pages potvrdila všechny tři případy. Pro Britské ostrovy na severu a ve Filadelfii byla šířka cesty SVG 25,65 px, pro Iberii na jihu 31,07 px. Všechny tři výplně měly krytí 0,166. V nové verzi má cestovatel vlastní roli. Ve Filadelfii v roce 1800 může získat zprávu o Británii, na severních planinách v roce 1791 ji samotné cestování nezpřístupní.

Soubor `public/data/settlement.json` uložený v původním commitu neobsahoval poslední dvě sítě. Pages při sestavení data obnovuje, takže tento rozdíl sám nevysvětluje chování živého webu. Obě sítě nyní vyžadují příslušnou domovskou oblast. Pro učence tabulka `ROLE_REACH` nadále sama neotvírá vzdálený konec každé obchodní sítě.

Nová vrstva používá jednosměrné vazby pro vybranou společnost nebo oblast. Ve Filadelfii roku 1700 lze porovnat britské osadníky a Lenapy, v Mexiku španělskou správu a nahuaské prostředníky. V roce 1791 má učenec ve Filadelfii možnost znát Británii a Francii z korespondence a tisku. Podbarvení celého obrysu lokalizuje protějšek. Rozsah znalostí uvnitř země zůstává neznámý. Orientační hranice kolonií a portů nedokážou určit původ jednotlivce. Předvolenou společnost lze změnit tam, kde existuje druhý kandidát.

## 4. Novověk a současnost

Výchozí rok 1800 zachovává původní osídlení. Pro dalších pět období se mění měřítko možného pohybu i dostupné zprávy. Model obsahuje 95 regionálních pokračování, 38 časově vymezených informačních vazeb a 43 odkazů na kontext. Počty zahrnují i starší transatlantické vazby. Nová vrstva nepřidává žádný údaj do 570 historických tvrzení.

| Roky | Příklady modelovaných změn |
|---|---|
| 1801–1849 | Korespondence přes Atlantik, nezávislost Mexika a Brazílie, přistěhovalectví z německy mluvící Evropy |
| 1850–1899 | Migrace do Kalifornie, spojení Japonska s USA, Suez, telegraf v Austrálii |
| 1900–1949 | Školství a správa na Madagaskaru, zahraniční rozhlas BBC od 1932, rozdělení Indie |
| 1950–1989 | Vysílání OSN, dekolonizace, televizní přenosy z Tokia v roce 1964 |
| 1990–2026 | Rozpad SSSR, summit v Riu, digitální knihovny, Pařížská dohoda, vícejazyčné internetové vysílání |

Měřítko cesty je hypotéza o potenciální osobní zkušenosti. Zpráva o vzdáleném místě může vést k nepřímé znalosti. Kontext se může zobrazit v kartě i tehdy, když model žádnou znalost nepřisoudí. Přepínač přístupu mění jen informační vazby. Pravděpodobnostní kategorie nemají empiricky změřená procenta. Režim „Pouze doložené“ vyloučí odhady i časově odvozené položky bez tehdejšího dokladu.

### Stejná místa v sedmi letech

Role učence, přístup podle role, rekonstrukce. Každá buňka uvádí počet **doložených / pravděpodobných / hypotetických** položek. Jde o výstup modelu na zvolených souřadnicích. Názvy měst slouží k dnešní orientaci.

| Místo (délka, šířka) | 500 | 1500 | 1800 | 1900 | 1950 | 2000 | 2026 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Filadelfie (-75.16, 39.95) | 0/0/5 | 0/0/5 | 0/3/4 | 0/3/5 | 0/3/5 | 0/3/7 | 0/3/9 |
| Salvador, Brazílie (-38.43, -12.9) | 0/0/4 | 0/0/4 | 0/0/3 | 0/0/2 | 0/0/3 | 0/0/3 | 0/0/7 |
| Řím (12.5, 41.9) | 0/0/18 | 38/0/18 | 0/0/9 | 0/0/5 | 0/0/6 | 0/1/6 | 0/1/8 |
| Antananarivo (47.51, -18.88) | 0/0/9 | 0/0/9 | 0/0/9 | 0/1/1 | 0/1/1 | 0/0/4 | 0/0/7 |
| Tokio (139.7, 35.7) | 0/0/5 | 0/0/6 | 0/0/6 | 0/0/3 | 0/0/2 | 0/0/4 | 0/0/7 |
| Sydney (151.1, -33.9) | 0/0/1 | 0/0/1 | 0/0/1 | 0/1/1 | 0/1/1 | 0/1/2 | 0/1/6 |
| Káhira (31.23, 30.04) | 0/0/27 | 0/0/27 | 0/0/22 | 0/0/6 | 0/0/8 | 0/1/8 | 0/1/11 |

Dne 17. prosince jsem všech 49 trojic porovnal s počty v kartě panáčka v Chromiu na lokální produkční sestavě. Všechny souhlasily. Kontrola ověřuje přenos výsledků z modelu do rozhraní. Historickou platnost jednotlivých odhadů je třeba hodnotit zvlášť.

Počty měří hustotu záznamů a scénářů. **Pokles počtu po roce 1800 nevypovídá o úbytku skutečných znalostí.** Končí tehdejší sítě a dokumentované perspektivy, zatímco novější vrstva pracuje s menším výběrem konkrétních příkladů. Velké oblasti se navíc při malé dosažitelné vzdálenosti snižují na hypotézu. V roce 2026 se proto mohou zobrazit převážně hypotézy i člověku s dostupným internetem. Šedá znamená mezeru v modelu.

## 5. Zdroje a jejich meze

Úplné přiřazení je v [kanálech](../../data/settlement/channels.json), [obdobích](../../data/settlement/epochs.json) a [bibliografii](../../data/settlement/information-sources.json). Vybrané podklady lze otevřít i v podrobnostech panáčka.

- [Canada Post a Library and Archives Canada](https://www.canada.ca/en/news/archive/2010/04/historic-portraits-first-nations-ambassadors-visit-queen-anne-commemorated-new-stamps.html) popisují cestu vyslanců ke královně Anně roku 1710. [Parks Canada](https://parks.canada.ca/culture/spm-whs/indicative-tentative/heartscontent) dokládá propojení Valentie a Newfoundlandu kabelem roku 1866. V obou případech se model ptá pouze na možné zprávy o události v jejím roce. Neurčuje, kdo se o ní dozvěděl, ani jak dlouho si ji pamatoval.
- [Canadian Museum of History](https://www.historymuseum.ca/virtual-museum-of-new-france/economic-activities/fur-trade/) popisuje zapojení Francouzů do původních směnných sítí. [NPS](https://www.nps.gov/articles/000/piecing-together-the-atlantic-empire-of-peter-faneuil.htm) popisuje bostonské obchodníky. [Franklinovy písemnosti](https://www.loc.gov/collections/benjamin-franklin-papers/about-this-collection/) dokládají konkrétní diplomatické vztahy. Přenos informací k jiným lidem je odhad.
- [Mapa Choluly](https://www.loc.gov/item/2021668312/) dokládá předávání údajů španělské koruně. Opačný směr znalostí z ní přímo určit nelze. [Daniel Strum](https://doi.org/10.1093/acrefore/9780199366439.013.645) poskytuje kontext brazilského obchodu s cukrem. K dispozici byl abstrakt. Tvary přístavních oblastí jsou pracovní odhady.
- [Přehled dějin Madagaskaru](https://history.state.gov/countries/madagascar) a [studie Library of Congress](https://tile.loc.gov/storage-services/master/frd/frdcstdy/in/indianoceanfivei00metz_0/indianoceanfivei00metz_0.pdf) pomáhají rozlišit koloniální správu, výuku a nezávislost. [Australské národní muzeum](https://www.nma.gov.au/defining-moments/resources/overland-telegraph) dokládá telegrafní spojení. Rok infrastruktury neurčuje okamžik všeobecné dostupnosti.
- [BBC](https://wspartners.bbc.com/episode/w3ct4lzh), [UNESCO](https://www.unesco.org/en/articles/why-we-mark-world-radio-day-0), [OSN](https://www.un.org/en/node/205121), [Světová digitální knihovna](https://www.loc.gov/loc/lcib/0905/wdl.html) a [ITU](https://www.itu.int/dms_pub/itu-d/opb/ind/d-ind-ict_mdd-2025-3-pdf-e.pdf) dokládají příklady programů a rozdíly v přístupu. Rok 2026 je scénář vycházející z dostupných podkladů. Model nemá individuální údaje o připojení, gramotnosti, jazyce či cenzuře.

Po roce 1800 názvy regionů zůstávají orientační. Změny států se promítají do vybraných kontaktů, například u Brazílie, Indie a rozpadu SSSR. Chybí úplná časová řada státních hranic, lokálních dějin i hustoty osídlení. Regionální přiřazení může minout konkrétní neobydlené místo. Na dvoustupňové mřížce od −180° a −84° leželo 4 874 bodů na pevnině. V roce 1800 žádnému nechybělo přiřazení, v letech 1801, 1850, 1900, 1950, 1990, 2000 a 2026 chybělo vždy devíti arktickým bodům, například 16° v. d., 78° s. š. Výsledek `no_model` ponechává osídlení otevřené. Počet zahrnuje i pevninu označenou jako neobydlenou. Historické odhady dosud neprošly nezávislou odbornou revizí.

## 6. Ověření

| Kontrola | Výsledek |
|---|---|
| `npm run data:validate` | 0 chyb, 3 původní varování. Dvě oblasti bez kotvy, 31 moderních referenčních obrysů a 10 schematických kruhů. |
| `npm test` | 354 testů ve 22 souborech. Srovnávací řádky se vypíší při `VITE_REPORT=1 npm test`. |
| `npm run build` | Prošla sestava dat, TypeScript i Vite. |
| `tests/e2e/run.mjs` | 175/175 v Chromiu. Galerie využívá testovací odpovědi pro soubory Wikimedia. |
| `tests/e2e/figure.mjs` | Cesta z pevniny na moře a zpět v šesti kombinacích vstupu a projekce, sedm kontrol vykreslených transatlantických kontaktů včetně přepnutí režimu, změna dostupnosti zpráv a dva audity axe. |
| Přístupnost | U původních scénářů žádné závažné ani kritické nálezy. Doplněné kontroly otevřených podrobností a mobilního oceánu po opravách bez nálezu. Automatické kontroly nenahrazují uživatelský test se čtečkou. |

Prohlížečové testy běžely proti lokální produkční sestavě. Ověření živého webu se vztahuje pouze k výchozímu PR #17. Pro testy byl použit Chromium z balíčku `@sparticuz/chromium` přes `CHROMIUM_PATH`. Mobil je simulovaný dotyk v Chromiu. Chování na fyzickém iPhonu nebo Androidu zůstává neověřené. Příkaz `npm run e2e` spouští obě sady za sebou. Výsledek 175/175 v tabulce pochází z původní kontroly PR #18. Při opakování 17. prosince místní Chromium 158 i 138 se softwarovým vykreslováním překročily limit 30 sekund při přepínání vrstev. Pro aktuální výsledek celé sady je rozhodující [běh CI u PR #18](https://github.com/Polik9000/World-through-their-eyes/pull/18/checks). Samostatná kontrola panáčka vyhodnocuje i polohu značky a neměnnost kamery po návratu z oceánu.
