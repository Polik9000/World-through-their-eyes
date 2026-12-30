# Globalization 2.0 · Jak se šířily názvy světadílů

> Tento text popisuje verzi z PR #29. Pro novější model u přesných poloh viz [měření a metodiku](audits/OBSERVER_ATLAS.md).

**Experimentální přenos znalostí, 1800–2026.** [Grafy a úplné tabulky](audits/GLOBAL_RESULTS.md) · [registr zdrojů](../data/knowledge/sources.json) · [licence](LICENSING.md#globalization-20)

![Oddělená kontrolní sada](audits/global-kontrola.svg)

V kontrolním souboru připadalo na jednu platnou kombinaci místa a role při přechodu z roku 1949 do roku 1950 v průměru 4,49 nového světadílu. Po úpravě je přírůstek 1,96. Část změny přináší dřívější hypotézy (232 → 456 výskytů v roce 1949), část opatrnější začátek nové statistické řady (793 → 701 v roce 1950). Skok o nejméně pět světadílů zůstává u 22 ze 125 kombinací. Rok 1950 má stále největší přírůstek i při ročním průchodu všech 95 oblastí bez místních kontaktů.

**Doporučení pro vydání.** Ponechat jako volitelnou betu. Před nasazením jako výchozí režim je třeba zvlášť řešit hranice regionů, rozdíly v pokrytí zemí a skutečnou dostupnost učebnic. Hladší časová řada sama o sobě neověřuje znalosti obyvatel.

## Co znamená barva

V detailu panáčka otevřete „Jak podrobná mohla být znalost?“. Řádky se mohou překrývat. Nejde o čtyři stupně jediné škály.

1. Povědomí zahrnuje i pouhý název světadílu. Obrys slouží k orientaci.
2. Možnost přibližného umístění uvádíme samostatně, jen pokud se do výsledku dostal konkrétní mapový pramen. Mapa mohla obsahovat chyby. Ukazatel nezvyšuje jistotu, že ji někdo četl. Nezachytí všechny mapy, například když jiná stopa převážila.
3. Počet konkrétních míst a oblastí vychází z jednotlivých položek atlasu mimo světadíly. Může zahrnovat i pouhou zmínku o městě nebo regionu. Položka nepřisuzuje znalost dnešních státních hranic.
4. Zvlášť počítáme návštěvu nebo společně doloženou polohu, tvar a rozsah podle hlavního tvrzení. Návštěva vypovídá o místním kontaktu. Nezakládá podrobnou znalost celého území. Legendy, omyly a výslovná neznalost do součtů nevstupují.

V Římě v roce 2026 může běžný obyvatel vidět sedm světadílů a současně nulu v ukazateli podrobností. U učence u Sendai v roce 1800 může naopak mapa nabídnout vodítko k umístění Afriky. Přepnutí na Pouze doložené odstraní statistické odhady, hypotetické kontakty i tento souhrn.

## Dvě příležitosti před rokem 1950

Přednost má starší [scénář OECD](audits/HISTORICAL_COVERAGE_V2.md) pro osm zemí a jeho prahy 1, 2 a 4 roky. Nová, slabší možnost se ptá, zda název mohl kolovat i přes prostředníky. Vychází z [Lee a Lee, 2016](https://doi.org/10.1016/j.jdeveco.2016.05.006), přes [OWID 809139](https://ourworldindata.org/grapher/mean-years-of-schooling-long-run). Studie rekonstruuje školství mimo jiné pomocí sčítání a údajů o prvních školách. Použitá řada odhaduje průměrnou délku vzdělání ve věku 15–64 let. Historická rekonstrukce může zpětně využívat pozdější prameny. Model čte jen referenční roky nejvýše rovné roku pozorování.

- Každá země v oblasti musí ve dvou po sobě jdoucích pětiletých odhadech dosáhnout alespoň 0,5 roku pro učence, úředníka nebo lepší přístup, 1 roku pro cestovatele a obchodníka, 2 let pro běžného obyvatele. Jde o redakční citlivostní scénář s polovinou původních prahů. Žádná studie tyto meze pro znalost zeměpisu nezměřila. Dva odhady z téže řady nejsou nezávislá pozorování.
- První možná dvojice je 1870 a 1875, poslední 1940 a 1945. Stav platí do dalšího pětiletého řezu, nejdéle do roku 1949. Chybějící země zablokuje společný práh. Neúplně přiřazené oblasti se nepoužijí. Časové omezení platnosti oblasti zůstává. V [souboru scénářů](../data/knowledge/global-school.json) má alespoň jednu nenulovou kategorii 52 oblastí se 73 různými kódy zemí. Překryv s OECD se nesčítá. Číslo 73 neudává počet samostatně ověřených historických společností.
- Zdroj sám nestačí. Pro každý světadíl musí nastat i dřívější redakční termín z [regionálního kalendáře](../src/lib/classicHorizon.ts), závislý na roli, ploše oblasti a hrubé vzdálenosti. Obě rané statistické metody připouštějí pouze hypotézu a vylučují Antarktidu. Z odhadu nevzniká paměť, cesta, znalost města ani další přenos.
- Od roku 1950 platí [desetiletá pravidla WIC a gramotnosti](MODERN.md). Oba termíny kalendáře dál omezují vznik možné i pravděpodobné znalosti. Všechny původní stropy pro chybějící či převzaté údaje platí současně. Lokální zpráva může přijít dříve. [Gramotnost podle UIS](https://www.uis.unesco.org/sites/default/files/medias/fichiers/2026/05/UIS_Glossary_Education%20Metadata_0.pdf#page=166) se týká čtení a psaní. S průměrnou délkou vzdělání ani podílem dospělých se školní zkušeností ji nelze přímo ztotožnit. Mezi řadami neinterpolujeme. Internet zůstává kontextem, v roce 2026 je poslední základní desetiletí 2020.

## Co konkrétně dokládají zdroje

Osm nových [místních vazeb](../data/knowledge/hubs.json) funguje v obou režimech. Dosah 12 km je aproximace okolí místa, časová okna vymezují scénář. Všechny role u těchto vazeb mají strop hypotézy. Silnější výsledek může mít jiný zdroj. Odkazy a lokátory jsou pod klíči v registru. Při kontrole katalogů a abstraktů vycházíme jen z jejich popisu.

| Místo a roky | Podklad a omezení |
|---|---|
| Kapské Město 1795–1803 | [Jihoafrická historická syntéza](https://sahistory.org.za/article/political-changes-1750-1820) spojuje změnu správy a cestu do Indie. Vazba na jih Indie je hrubý odhad pro uživatele přístavu. |
| Edo 1800–1838 a Nagasaki 1800–1853 | Japonská parlamentní knihovna rozlišuje [překlady pro vysoké úředníky](https://www.ndl.go.jp/nichiran/e/s1/s1_2.html) a [obchod na Dedžimě](https://www.ndl.go.jp/en/landmarks/sights/dejima). Jen vybraná období. Střední Evropa je zde atlasová oblast zahrnující Nizozemsko. |
| Manila 1800–1815 | [Met](https://www.metmuseum.org/essays/the-manila-galleon-trade-1565-1815) popisuje překládku přes Mexiko do Španělska. Další cíl dostávají jen úředníci a obchodníci. |
| Moskva 1812 | [Katalog zachyceného dopisu](https://www.prlib.ru/item/357197) dokládá vstup vojsk. Neznáme podíl obyvatel, kteří ve městě zůstali. |
| Nelson 1876 | [Te Ara](https://teara.govt.nz/en/artwork/22004/new-zealand-cable-botany-bay) rozlišuje australský konec kabelu a britský původ novinových zpráv. [Dobový tisk](https://paperspast.natlib.govt.nz/newspapers/MEX18760219.2.12) zachycuje samotné přistání kabelu. |
| Akkra 1935–1945 | [GBC](https://www.gbcghanaonline.com/news/gbc-anniversary-2/2023/4/) popisuje drátový přenos BBC a válečnou propagandu. Skutečné publikum neznáme. |
| Dillí 1939 | [Prasar Bharati](https://prasarbharati.gov.in/akashwani/) uvádí paštštinu a cílení zahraničního vysílání. Vazba na úředníka v Dillí je pracovní předpoklad. Poslech za hranicí nevyvozujeme. |

Další srovnání ovlivnila interpretaci. [Kozennův atlas z roku 1861](https://austria-forum.org/web-books/en/kozennschulatla00de1861iicm) dokládá nabídku školních map ve střední Evropě. [Britský atlas z roku 1868](https://blogs.loc.gov/maps/2018/04/an-atlas-of-geographical-fun/) používal obrazové asociace. Samotné vydání nezaručuje dostupnost pro školu. [Ruský válečný tisk](https://encyclopedia.1914-1918-online.net/wp-content/uploads/2023/01/ams/959703/pdf/1914-1918-Online-pressjournalism_russian_empire-2017-07-12.pdf#page=3) měl různá publika. [Přistěhovalectví do Argentiny](https://tile.loc.gov/storage-services/master/gdc/gdcebookspublic/20/20/71/94/75/2020719475/2020719475.pdf#page=49) podporuje stávající hypotézu o kontaktech v Buenos Aires, nikoli plošný přístup v Patagonii. [Telstar](https://www.nasa.gov/wp-content/uploads/2024/01/presrep1963.pdf#page=26) dokládá dálkový přenos obrazu a [UNESCO, SITE](https://atom.archives.unesco.org/downloads/ag-12-audiovisual-archives.pdf#page=113) komunitní příjem v Indii. Ani jeden zdroj neurčuje, kdo si konkrétní místo zapamatoval. Proto nevznikl celosvětový rok nástupu televize.

## Jak číst výsledky

- Referencí je main po PR #28 (`9468dd1`). Před změnou jsme vybrali 35 měst a ke každému bod posunutý o 0,45° východně a 0,25° severně. Kontrola má dalších 13 stejně párovaných měst. Výsledky kontroly byly otevřeny až po zmrazení modelu. Po kontrole se doplnilo upozornění v rozhraní. Sady sdílejí některé oblasti a parametry, proto nezaručují přenos do neznámých zemí.
- Celkem 96 souřadnic × 34 let × 5 rolí × 2 režimy = 32 640 řádků na verzi. V každém běží rekonstrukce i kontrola identifikátorů doložených tvrzení. Výpočet vynechá chybějící pozorovatele včetně bodů ve vodě. U přechodů jsou vyžadováni dva platní pozorovatelé. Města označují souřadnice, nikoliv předpoklad, že už stála. Vzorek je městský, bez populačních vah. Jednotkou je modelový výskyt světadílu u role na místě. Výsledek neměří podíl obyvatel ani správnost jejich mentální mapy.
- Tabulky uvádějí roli v průměrném počtu světadílů a každý světadíl v počtech výskytů. Δ je čistá změna součtu, „Skok ≥5“ počítá přírůstek nejméně pěti u jednoho pozorovatele. Ve studii ani kontrole v betě mezi roky 1949 a 1950 žádný světadíl nezmizel. V roce 1949 v kontrole vysvětluje nový scénář 262 výskytů, ale čistě přibylo jen 224. Jiné zdroje už část pokrývaly. V obou verzích zůstávají výsledky pouze doloženého režimu podle ID shodné. To neověřuje hypotézy.
- V roce 1801 se změnila zóna u 305 z 310 kombinací studie. Ztracené a přidané položky jsou množinové rozdíly vnějších regionů. Ve výchozím režimu se počet ztrát snížil z 342 na 334. Z toho 20 regionů přešlo mezi domácí. V betě všech 20 ztrát vysvětluje toto přeřazení. V kontrole se počet ztrát ani v jednom režimu nezlepšil (108 a 10, z toho 10 doma). Vynucený přenos do jiné společnosti by zakryl skutečnou nejistotu. Při hodnocení je důležité sledovat i nové přírůstky. Regionální změna přidává v betě 128 vnějších oblastí.
- Běžný obyvatel Brna a Christchurch má v roce 1949 místo nuly šest hypotetických světadílů, v roce 1950 sedm. V Kampale přejde běžný obyvatel z nuly na jeden, učenec ze šesti na sedm. V Minsku zůstává u běžného obyvatele skok 0 → 7. Chybí společný historický podklad pro celou zónu. Všech sedm světadílů v roce 2026 u platných bodů této sady je zároveň známkou nasycení modelu. Odchylky mohou existovat i v oblasti s téměř všeobecnou školní docházkou.
- **Riziko na hranicích se zvýšilo.** V původních blízkých dvojicích mění hlavní oblast ve studii jen jedna platná dvojice a v kontrole žádná. Proto jsme po zmrazení provedli doplňkový průchod dvoustupňové mřížky. Pro každou dvojici odlišných zón v roce 1950 použijeme první úsečku, kterou lze čtyřikrát rozpůlit bez vody nebo třetí zóny. Kontrolujeme konce vzdálené nejvýše 0,125° (asi 14 km), bez záruky průchodnosti mezi nimi. Na 145 hranicích × 5 rolích v roce 1949 vzrostla průměrná absolutní mezera z 0,98 na 1,68. Počet rozdílů alespoň pěti vzrostl ze 107 na 185. Například při 64° z. d. mezi 24,125° a 24° j. š. mění atlas příslušnost k Chaco/Pampám a brazilskému vnitrozemí. U běžného obyvatele vznikne rozdíl 6 proti 0. Takto prudká hranice není historicky doložena. Regionální neshody v původních dvojicích jsou součty velikostí symetrických rozdílů vnějších regionů.
- Další prioritu mají konkrétní učební osnovy, školní pomůcky, místní jazyk a dostupnost ve venkovských školách. Přednost mají zóny, které přecházejí mezi polohami s chybějícími a úplnými řadami. Převzetí hodnoty souseda by předstíralo nezávislou evidenci.

## Reprodukce

Z kořene větve s nainstalovanými závislostmi. Referenční verze dostane jen měřicí skripty. Vlastní sestavení dat zůstávají oddělená.

```sh
git worktree add --detach ../global-base 9468dd1
cp scripts/knowledge/globalization.mjs scripts/knowledge/global-stress.mjs ../global-base/scripts/knowledge/
(
  cd ../global-base
  npm ci
  npm run data:build
  node scripts/knowledge/globalization.mjs > before.jsonl
  node scripts/knowledge/globalization.mjs --control > control.jsonl
  node scripts/knowledge/global-stress.mjs > stress.jsonl
)
npm run data:build
node scripts/knowledge/globalization.mjs > /tmp/after.jsonl
node scripts/knowledge/globalization.mjs --control > /tmp/control.jsonl
node scripts/knowledge/global-stress.mjs > /tmp/stress.jsonl
python3 scripts/knowledge/global-report.py ../global-base/before.jsonl /tmp/after.jsonl ../global-base/control.jsonl /tmp/control.jsonl ../global-base/stress.jsonl /tmp/stress.jsonl > docs/audits/GLOBAL_RESULTS.md
npm run check
npm run e2e
```

## Poloha a prostorová nejistota

[Spatial Continuity · měření, omezení a reprodukce](audits/SPATIAL_CONTINUITY.md) aktualizuje pokusnou vrstvu pro panáčka. Výše uvedené výsledky zachycují původní verzi PR #29. Pro společnost bez souřadnic platí nadále regionální pravidla.

U panáčka se v experimentu podle polohy hledá jediný polygon Natural Earth 1:110m. Dnešní kód vybírá statistickou řadu. Neurčuje dobový stát, jazyk, společnost ani členství v síti. Při neurčité poloze v této hrubé mapě zůstává regionální výpočet a panel upozorní na nejistotu. Při určeném kódu a chybějících číslech se nevybírá jiná země. Mezery, nesplněný práh a nepřímé pokrytí rozlišujeme. Další zdroje, například doložená publikace, mohou působit samostatně.

Práh OECD nebo dvojici odhadů Lee a Lee posuzujeme pro daný kód. Po roce 1949 se stejně vybírají hodnoty pro dospělé. Vyšší jistota vyžaduje současně dosavadní regionální strop a splnění místně vybrané statistiky. Kalendář zóny, její počáteční rok a omezení neúplných oblastí zůstávají. Kanadskou část obálky Grónska posuzujeme stejně opatrně jako ostatní arktickou Kanadu. Raná statistika tu nestačí ani pro učence. Pouze doložené, omezený přístup a běžný režim tento statistický postup nepoužívají.

Panel upozorní na další dnešní statistickou jednotku ve vzdálenosti přibližně do 15 km, tedy zhruba do délky nejdelší úsečky původního testu. Vzdálenost je jen pomůcka pro zobrazení varování. Přes hranici se nepřenáší žádná znalost, nejde o odhad dosahu školy. Obecné varování připomíná i vliv hrubých modelových zón. Při pohybu je důležité sledovat, zda se změnil statistický kód, samotná zóna nebo místní pramen.
