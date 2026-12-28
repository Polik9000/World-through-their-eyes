# Historická představa světa 2.0

**Závěrečná zpráva k experimentální verzi · 28. prosince 2026**

Větev `feat/historical-worldview-v2` vychází z hlavní větve po sloučení [PR #24](https://github.com/Polik9000/World-through-their-eyes/pull/24), revize `9f6f716`. **Po úspěšném CI doporučuji sloučit jako volitelnou betu.** Kresby mají sloužit k rozboru jednotlivých pramenů. Pro zobecnění na všechny obyvatele určitého místa a období chybějí důkazy.

## Jak vyzkoušet oba glóby

V nabídce **Zobrazení mapy** zvolte **Historická představa světa 2.0 · Beta → Behaim · Norimberk → Porovnat**. Zkuste na obou glóbech sledovat cestu na západ od Kanárských ostrovů. V historické kresbě leží za oceánem ostrovy a výrazně protažená Asie. Na druhé straně vidíte dnešní Zemi. Každý glóbus má vlastní pevniny.

![České rozhraní na desktopu. Behaimův glóbus a současná Země se společným ovladačem.](worldview-2/globe.jpg)

Zapněte **Země, či voda?** a posuňte jezdec o devět malých kroků doprava pomocí šipky na klávesnici. Na začátku leží levé mířidlo ve vodě a pravé na pevnině. Po posunu je to obráceně. Zkuste pak vybrat **Cipangu** a najít dnešní Japonsko. Když se bod otočí za obzor, tlačítko ho přivede zpět do záběru.

![Anglické rozhraní. Dvě mířidla ukazují odlišné výsledky při stejném otočení kresby.](worldview-2/probe.jpg)

**Co pokus ukazuje.** [Muzejní záznam WI1826](https://objektkatalog.gnm.de/wisski/navigate/4516/view) dokládá, že na norimberském glóbu z let 1492–1494 chybějí Amerika i Austrálie. Vlastní [kresba pevnin](../../data/behaim.ts) vychází také z [pozdějších vyobrazení](https://www.myoldmaps.com/late-medieval-maps-1300/258-martin-behaims-globe/258-behaim.pdf#page=32) a [faksimile](https://www.davidrumsey.com/luna/servlet/detail/RUMSEY~8~1~291872~90063412). Velikost Cipangu, rozestupy a tvary břehů jsou přibližné. Volbu společného natočení a rovnoběžky 25° jsme doplnili pro pokus. Výsledek se týká dvou kreseb. Nelze z něj určit místo přistání ani rekonstruovat konkrétní plavbu.

## Co se změnilo

| Vlastnost | Původní beta | Verze 2.0 |
|---|---|---|
| Katalog | 5 děl, 15 detailů | 10 děl, 30 detailů, 24 položek pramenů u jednotlivých děl, 23 odlišných URL |
| Porovnání | Přepnutí kresby a dnešní mapy | Předloha, obě mapy současně nebo dnešní geografie. Každý výřez má samostatné zvětšení až 6× |
| Geometrie | Výběrová schémata | Samostatný otáčivý glóbus, přepočet šesti úseků zeměpisné délky a osm diagramů včetně prostorového čtení textu |
| Čas | Volba jednotlivého díla | Deset zastavení, na mobilu posuvník, na desktopu také přímá volba data. Bez vymyšlených přechodných tvarů |
| Kontext | Návrat do atlasu | Vyhledání časové a místní shody, tři vazby na autory, pět rolí panáčka a výslovný přesun na šest míst |
| Kontrola výkladu | Popis a zdroje | Zvlášť povaha dokladu a způsob kresby, klikatelné odkazy na číslované prameny, přepínatelné hypotézy |
| Sdílení | Dílo a přepnutí na dnešek | Také konkrétní detail, porovnání, vybraný úsek nebo prstenec a varianta kresby |

Ovládání funguje myší, dotykem i klávesnicí. Všechny nové výklady jsou česky a anglicky. Tlačítko **Body** uvolní kresbu pro podrobné prohlížení. Detaily zůstanou přístupné i jako samostatná textová tlačítka. Vlastní kresby se načítají až při otevření režimu. WebGL ani vzdálené reprodukce k nim nejsou potřeba.

## Deset pohledů a jejich hranice

| Předloha | Co vyzkoušet | Jak ji číst |
|---|---|---|
| Babylónská tabulka, 6. století př. n. l. | Skrýt přerušované cípy za slaným mořem | Dochovaly se jen části okraje. Osm pravidelných výběžků je návrh doplnění. |
| Ptolemaiův text, kolem roku 150 | Porovnat šest úseků Středomoří | Úhlové rozestupy pocházejí z vydání textu. Tvar pobřeží je dnešní. |
| Višnupurána, snad 4.–5. století | Projít sedm zemí a moří, přepnout zdvojnásobování šířek | Text popisuje pořadí a poměry. Kruhové zobrazení a práce s poloměrem jsou naše volby. Datování je nejisté. |
| Al-Idrísí, 1154 | Otočit jih nahoře o 180° a sledovat průchod oceánem | Vycházíme z kruhové mapy pařížského rukopisu z počátku 14. století. |
| Kangnido, 1402 | Porovnat Koreu, polohu Japonska a velikost Afriky | Originál se nedochoval. Vodítkem je pozdější kopie Rjúkoku. |
| Ptolemaiovský tisk, Ulm 1482 | Porovnat uzavřený Indický oceán s Al-Idrísím | Tisk obsahuje i pozdější doplňky. V katalogu je oddělený od antického textu. |
| Behaimův glóbus, 1492–1494 | Otočit oba glóby, najít Cipangu a ostrov sv. Brendana | Mezi Evropou a Asií je vlastní oceán. Legendu o ostrově nespojujeme s reálnou souřadnicí. |
| Mendozův kodex, asi 1541–1542 | Izolovat vodní rám a kříž v obrazu Tenochtitlanu | Domorodí tvůrci za koloniální vlády líčí založení města v roce 1325. Výklad linií jako kanálů je sporný. |
| Tupaia a posádka Endeavour, 1769–1770 | Zapnout a skrýt návrh směrových čar kolem Avatey | Jde o jeden výklad navigačního schématu. Přiřazení Oahourou k Oahu má otazník. |
| Korejské Čchŏnhado, kolem 1874 | Izolovat střed a přejít na starší Kangnido | Tradice je starší než vybraný list. Vnější pás kombinuje geografii a literární motivy. |

[Prameny, konkrétní stránky, čísla veršů, instituce, kopie a omezení každého díla](../WORLDVIEW.md#source-register-and-limits) jsou popsány samostatně. Katalog přebírá původních pět děl a doplňuje pět nových. Nevznikla tím odborná recenze celé původní bety.

### Kdy má smysl deformovat mapu

V [McCrindlově vydání Ptolemaiova textu z roku 1885, s. 21, § 11](https://apnaorg.com/books/english/ancient-india-as-described/ancient-india-as-described.pdf#page=33) je mezi průlivem u Gibraltaru a oblastí Issu šest rozestupů. Součet v souvislém textu je **62°**. Z tabulky v poznámce 17 vychází **61°50′**. Aplikace se drží první řady a na odchylku upozorňuje. Pro přibližné dnešní referenční body vychází **41,5°**. Jde o rozdíl zeměpisných délek, který sám o sobě neudává délku plavby.

![Průliv a šest pásů na obou mapách. Dnešní koncový bod je proti pokusu blíže asi o 20,5 stupně délky.](worldview-2/longitude.jpg)

V každém pásu se vodorovná poloha přepočte podle podílu mezi dvěma sousedními body. Zeměpisná šířka zůstává stejná. První úsek se protáhne ze 14,47° na 25°, ale napříč Sicílií jen z 2,7° na 3°. Jediný koeficient pro celé moře by tuto odlišnost zakryl. [Výpočet pro všech šest úseků](../WORLDVIEW.md#a-regional-longitude-experiment) lze ověřit i bez aplikace.

U ostatních děl by podobný přepočet často vynutil smyšlenou vazbu. U [Višnupurány](https://press-files.anu.edu.au/downloads/press/n8264/html/book02.xhtml) proto diagram vzniká z pořadí dvojic země a moře. Pro přehled má každá část stejnou šířku. Alternativní kresba používá šířky 1, 2, 4, 8, 16, 32 a 64, každé moře stejně široké jako jeho země. Jde o možný způsob převodu textu do obrazu. Posvátné hoře Méru kresba nepřiřazuje konkrétní dnešní vrchol.

### Jak odlišit důkaz od odhadu

První štítek popisuje výklad. Celkem je 17 detailů čtených z vyobrazení, 4 z textu, 7 interpretací a 2 výslovně sporné výklady. Druhý štítek popisuje vznik kresby. I přímo doložený objekt může mít jen odhadnutou polohu. Viditelnost Ameriky na jiných mapách se nikdy neodvozuje z absence tvrzení v databázi.

Z 30 detailů má 19 výslovný současný srovnávací bod včetně jedné sporné identifikace. U ostatních 11 je dnešní mapa bez bodu a vysvětlení říká proč. Na korejské mapě například nelze celý vnější pás přiřadit jediné moderní oblasti.

![Korejský obraz světa vedle dnešní geografie s vysvětlením chybějícího protějšku.](worldview-2/korea.jpg)

## Mobilní rozhraní

<p>
  <img src="worldview-2/mobile.jpg" width="31%" alt="Český glóbus na telefonu s posuvníkem děl a otáčením">
  <img src="worldview-2/city.jpg" width="31%" alt="Český diagram Tenochtitlanu bez značek s výkladem čtvrtí">
  <img src="worldview-2/rings.jpg" width="31%" alt="Anglická volba šesté země a moře mléka ve Višnupuráně">
</p>

[Snímek glóbu](worldview-2/mobile.jpg) · [Tenochtitlan](worldview-2/city.jpg) · [Sedm zemí a moří](worldview-2/rings.jpg)

Na malé obrazovce se porovnání skládá pod sebe. Na velmi nízkém notebooku zůstává dost prostoru pro mapy za cenu svislého posunu. Všechny snímky pocházejí z prohlížeče s produkčním sestavením. Pro snímky je zavřený pruh o pracovní verzi dat. Testy rozměrů ho ponechávají otevřený.

## Panáček, rok a přenos znalostí

- Po vstupu z atlasu hledá katalog shodu roku a ručně vybraného autora, případně roku a polohy panáčka. Automatické přiřazení autorů pokrývá Ptolemaia, Al-Idrísího a Tupaiu.
- Šest míst pro vyhledání jsou Alexandrie, Palermo, Ulm, Norimberk, Ciudad de México a Tahiti. **40 km** je zvolená tolerance pro nepřesné kliknutí. Bod se může vztahovat i k námětu díla. Z blízkosti nevyvozujeme, kdo měl přístup ke konkrétní mapě.
- Při neshodě se zobrazí upozornění a zůstane možnost prohlédnout si samostatný příklad. Panáček v Mexiku roku 1325 sám nevybere kodex ze 16. století. Při absenci výběru a shody se otevře Behaimův glóbus jako ukázka.
- Změna role upraví počty doložených a odhadnutých položek podle existujícího modelu. Tvary map se tím nemění. Model z PR #24 ani jeho prameny se neupravovaly. Přepínač přenosu a nastavení důkazů se zachovávají.
- Přepínání děl nemění rok a polohu v atlasu. Změnu vyvolá tlačítko pro přesun panáčka. Výslovná změna role se zachovává i po návratu. Odkaz umí uložit dílo, režim, detail a variantu. Ruční natočení, přiblížení a skryté značky se po načtení obnoví do výchozího stavu daného detailu.

## Co ukázalo vyzkoušení panáčka

Na každé ze šesti lokalit jsem zkontroloval přesun do atlasu a návrat ke správnému dílu. Při zapnutém přenosu znalostí se na všech šesti místech načetla místní perspektiva. Následující hodnoty pocházejí z počítadel existujícího modelu. Každá dvojice znamená **doložené položky / odhady**.

| Místo a rok | Obyvatel | Obchodník | Cestovatel | Úředník | Učenec nebo čtenář |
|---|---:|---:|---:|---:|---:|
| Alexandrie 150 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Palermo 1154 | 2 / 0 | 10 / 0 | 4 / 0 | 13 / 0 | 13 / 0 |
| Ulm 1482 | 5 / 0 | 16 / 0 | 11 / 0 | 24 / 1 | 24 / 1 |
| Norimberk 1492 | 5 / 0 | 16 / 1 | 11 / 0 | 24 / 2 | 24 / 2 |
| Ciudad de México 1541 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Tahiti 1769 | 0 / 0 | 2 / 0 | 0 / 0 | 2 / 0 | 2 / 0 |

Nula v Alexandrii a Mexiku ukazuje mezeru ve výsledcích pro zvolený bod, rok a nastavení. Neříká nic o neznalosti obyvatel. Všech 30 kombinací zachovalo shodnou kresbu příslušného díla. Ani vysoký počet položek neprokazuje, že místní úředník někdy viděl daný glóbus či rukopis.

## Ověření a výkon

| Kontrola | Výsledek |
|---|---|
| Validace dat | 0 chyb, 5 dosavadních upozornění. Týkají se chybějících místních bodů, moderních obrysů, schematických kruhů, nepoužité oblasti a necitovaného zdroje. |
| Jednotkové testy | 882 z 882 ve 35 souborech. Včetně kontroly orientace polygonů, bodů za obzorem, šesti úseků, prstenců, mezer mezi daty a sdílení. |
| TypeScript a produkční sestavení | Prošlo. Opakované sestavení odpovídalo sestavení použitému pro snímky. Bez nové běhové závislosti. |
| Původní režimy | 177 ze 177 kontrol hlavní sady. Samostatné scénáře pokrývají také panáčka, návrat, srovnání, původní předlohy, 86 zastávek na pěti cestách, 73 směrů kontaktů a přenos znalostí. |
| Nový režim | 10 děl a 30 detailů v obou jazycích, dotyk, klávesnice, obě témata, přepínání vrstev, citace, přenos volby přes URL i návrat do atlasu. Kontrola axe ve vybraných stavech nehlásila závažný ani kritický problém. |
| Rozvržení | 17 rozměrů × 10 děl × 2 jazyky. Po opravě všech 340 porovnání splnilo kontrolu velikosti map, šířky stránky a překrytí časové osy. |
| Výzkumná fronta a zpráva | Přepočet beze změny. V původním korpusu je 658 kontrol na úrovni pasáže a 24 na úrovni dohledání. Tato čísla se nevztahují na 30 nových a převzatých výkladů. |

Při prvním souběhu s náročnými grafickými testy překročil dosavadní výkonnostní test 20 000 tvrzení limit 1 500 ms. Samostatně trval 712 ms a při opakovaném běhu se dvěma pracovními procesy 411 ms. Limit se neměnil. U porovnání na nízkých displejích první kontrola odhalila 21 příliš malých výřezů. Zavedli jsme minimální výšku a test i s otevřeným upozorněním na kvalitu dat.

Prohlížeč načítá kód režimu samostatně, přibližně **32,1 kB JavaScriptu a 3,2 kB CSS po gzip**. Při otáčení zjednoduší pouze pomocnou kresbu moderního pobřeží. Po 170 ms klidu se vrátí plná geometrie. Výpočet pevniny vždy používá úplná data. Při stejném natočení se délka vykreslované SVG cesty snížila z 327 090 na 37 188 znaků, přibližně o 89 %. Jde o velikost popisu cesty.

Ve dvou orientačních bězích v Chromiu 158 při rozlišení 1440 × 900 jsme po pěti zahřívacích krocích měřili 30 změn posuvníku. Od změny k dalšímu volání `requestAnimationFrame` uplynulo v prvním běhu v mediánu **31,6 ms** a ve druhém **16,7 ms**. Hodnoty 95. percentilu byly **47,8 ms** a **32,1 ms**. Čas závisí na prostředí a zatížení. Měření nezachycuje celou dobu do zobrazení pixelů na displeji telefonu.

### Reprodukce

Z kořene repozitáře po instalaci Node.js a Chromia pro Playwright spusťte následující příkazy. V lokálním testovacím prostředí byl použit Node.js 24.24 a alternativní spustitelný soubor Chromia přes `CHROMIUM_PATH`. Výchozí CI používá vlastní instalaci prohlížeče.

```sh
npm ci
npm run data:validate
npm test -- --maxWorkers=2 --minWorkers=1
npm run build
npm run e2e:install
npm run e2e
node tests/e2e/worldview-review.mjs
node tests/e2e/worldview-shots.mjs
npm run research:queue
npm run research:report
git diff --exit-code -- data/research/queue.json docs/audits/VERIFICATION_REPORT.md
```

[Prohlížečové testy](../../tests/e2e/worldview.mjs) jsou součástí `npm run e2e`. [Kontrola rozměrů, rolí a času](../../tests/e2e/worldview-review.mjs) a [pořízení snímků](../../tests/e2e/worldview-shots.mjs) jsou samostatné. Při vlastním snímání lze proměnnou `SHOTS` přesměrovat výstup mimo dokumentaci.

## Licence a další postup

[Licenční přehled](../LICENSING.md#historical-worldview-and-observer-estimates) rozlišuje software pod MIT, vlastní data, texty a snímky pod CC BY 4.0, veřejně dostupné obrysy Natural Earth ve veřejné doméně a bod Babylónu z Pleiades pod CC BY 3.0. Na cizí předlohy odkazujeme. Do režimu nejsou přibalené skeny, cizí ilustrace ani pasáže překladů.

**Doporučení pro vydání.** Ponechat režim jako volitelnou betu. Před případným rozšířením na automatickou rekonstrukci konkrétních společností bude potřeba doložit publikum, místo oběhu a časovou platnost jednotlivých představ. Nejvyšší prioritu má nezávislé odborné čtení Behaimových proporcí, srovnání vydání Ptolemaiova textu a revize mimoevropských výkladů příslušnými specialisty. Ovládání bylo prověřeno v Chromiu s emulací telefonů. Zůstává ověření na fyzických telefonech, v Safari a Firefoxu a se čtečkou obrazovky.
