# Revize atlasu a historických představ o světě

## Výchozí stav a pořadí oprav

Revize z 20. prosince 2026 vychází z hlavní větve `4d6d0a8`. [GitHub Pages](https://github.com/Polik9000/World-through-their-eyes/actions/runs/50384029437) hlásí úspěšné nasazení. Živý prohlížeč při pokusu o porovnání uvedl stejný soubor `index-ComaTKZc.js` jako čistá lokální sestava hlavní větve. Při vypnutém WebGL nastala chyba inicializace a zmizela celá aplikace. Načtení panáčka s čerstvými daty naopak fungovalo. Starou kopii dat na konkrétním uživatelově zařízení nelze z tohoto pozorování posoudit.

Prověřeno 21 vzdálených větví, 19 požadavků na sloučení a výpis samostatných issues (žádné). Fáze 2–6 přinesly ověřování jednotlivých tvrzení, časová pravidla, užší geometrie, cesty a galerii, scénáře, řetězce přenosu a přehled Equal Earth. PR #8–11 a #13 řešily panáčka a první návštěvu. #15–18 už přidaly osídlení, odhady, pohyb a 38 informačních vazeb. Tři větve s vlastními commity mimo hlavní linii:

- [#12](https://github.com/Polik9000/World-through-their-eyes/pull/12) uzavřený test README, vynechán.
- [#14](https://github.com/Polik9000/World-through-their-eyes/pull/14) neintegrované propagační materiály, vynechány.
- [#19](https://github.com/Polik9000/World-through-their-eyes/pull/19) oprava konfliktu verzí JSON, návrat k poslednímu místu, mobilní ovládání a záchranný přehled bez WebGL. Větev revize začíná na jeho třetím commitu `7644b4a`, takže zachovává historii i testy. Změny na této větvi lze proti #19 posoudit samostatně.

### Priority

1. Zachovat přesnou polohu a oddělit dostupnost informace, rozsah znalosti a sílu dokladu. Živý atlas v Římě (12,5° v. d., 41,9° s. š.) v roce 2000 při výchozí roli vykreslil pět regionů v Evropě a severní Africe. Chyběla úroveň obecného povědomí.
2. Omezit nepodložené dálkové závěry a ověřit vybrané problematické záznamy. Výchozí korpus má 570 tvrzení, 369 s kontrolou pasáže, 20 s ověřeným místem v prameni, 181 bez kontroly. Bez odborné recenze. Pokrytí konkrétních autorů nelze přenášet na celou populaci.
3. Zvětšit obě porovnávané mapy. Při 1366 × 768 měla každá jen 682 × 225 px. V nabídce režimů zůstal podtitulek vybrané položky světlý na světlém pozadí. Zpřístupnit práci s panáčkem, místem a časem i na úzkém displeji.
4. Odlišit konkrétní historické mapy a jejich vlastní schémata od dnešní referenční geometrie. Ověřit přímé odkazy, návrat do atlasu a dostupnost podkladů.
5. Otestovat scénáře na produkční sestavě a porovnat je s výchozím stavem při stejném rozlišení. Náhledy vytváří `tests/e2e/review-shots.mjs`, pro původní verzi s proměnnou `REVIEW_DIST` ukazující na samostatně sestavený adresář `dist`.

## Výsledek revize z 21. prosince 2026

Vývojová větev [feat/atlas-horizons-worldviews](https://github.com/Polik9000/World-through-their-eyes/tree/feat/atlas-horizons-worldviews) obsahuje řešení pro hlavní atlas, srovnání, cesty a samostatnou betu. Práci přejatou z [#19](https://github.com/Polik9000/World-through-their-eyes/pull/19) lze oddělit [porovnáním proti jeho poslednímu commitu](https://github.com/Polik9000/World-through-their-eyes/compare/7644b4ab803f29a2c6cdda6d7b2c7129336cd0c7...feat/atlas-horizons-worldviews). Hlavní větev ani veřejnou aplikaci tato revize nemění.

### Tři pokusy v atlasu

1. **Řím mezi lety 1900 a 2000.** Začněte s panáčkem v Římě. Otevřete rok a vyberte novodobé měřítko. V letech 1900, 1950 a 2000 se ve výchozí roli objeví postupně 2, 7 a 7 světadílů. Silnější stupeň odhadu má postupně 0, 1 a 7 z nich. Klikněte na Afriku a potom v podrobnostech panáčka vypněte přístup ke zprávám. Zbývají místní odhady. Při volbě Pouze doložené je moderní mapa této perspektivy prázdná.
2. **Kdo se dozvěděl o kom.** V nabídce Objevovat otevřete Kudy putovaly zprávy. U zajatých Taínů porovnejte úředníka v Seville roku 1493 a obyvatele severní Hispanioly roku 1494. Zkuste se na ostrově vrátit o rok nebo přemístit panáčka do středního Mexika. Příslušná možnost zprávy o Pyrenejském poloostrově se již nezobrazí. [Směry, dosah a konkrétní prameny](../CONTACTS.md).
3. **Dá se z Indického oceánu vyplout na východ?** V režimu Historická představa světa porovnejte al-Idrísího a ulmský tisk Ptolemaiovy Geografie. Na každé kresbě vyberte bod a přepněte na dnešní mapu. Předlohy mají různé orientace a odlišně propojené pevniny. [Předlohy, datace kopií a meze výkladu](../WORLDVIEW.md).

### Srovnání s hlavní větví

Měření pochází ze stejných adres v lokálních produkčních sestavách se stejnou českou lokalizací, velikostí okna a otevřeným upozorněním na pracovní data. Jednotkou jsou CSS pixely. U porovnání jde vždy o velikost **jedné ze dvou map**.

| Měření | Hlavní větev | Po revizi |
|---|---:|---:|
| Porovnání, okno 1366 × 768 | [682 × 225](atlas-review/compare-1366-before.jpg) | [682 × 532](atlas-review/compare-1366-after.jpg) |
| Porovnání, okno 390 × 844 | [390 × 89](atlas-review/compare-390-before.jpg) | [390 × 258](atlas-review/compare-390-after.jpg) |
| Panáček, okno 390 × 844 | [390 × 233](atlas-review/rome-390-before.jpg) | [390 × 355](atlas-review/rome-390-after.jpg) |
| Řím, běžný obyvatel 2000 | [5 regionů](atlas-review/rome-1366-before.jpg) | [5 regionů a 7 světadílů](atlas-review/rome-1366-after.jpg) |
| Výběr režimu | [světlý podtitulek](atlas-review/modes-390-before.jpg) | [tmavý text i podtitulek](atlas-review/modes-390-after.jpg) |
| Pojmenované zóny / všechny zóny | 161 / 409 | 165 / 413 |
| Časově omezené informační vazby | 38 | 75 |
| Historická tvrzení / zkontrolované pasáže | 570 / 369 | 570 / 376 |
| Záznamy ve frontě k ověření pasáže | 201 | 194 |

![Srovnání Číny a Říma v roce 100 na větší ploše](atlas-review/compare-1366-after.jpg)

### Historická data a míra nejistoty

Panel zodpovídá dvě otázky pro stejné vybrané tvrzení. **Co popisuje?** Může jít o neurčitou zprávu, samotnou existenci, přibližnou polohu, kontakt či popis polohy, tvaru a rozsahu. Zvlášť jsou vedené omyly a výslovně doložené meze znalosti. **O co se opíráme?** Rozlišujeme přímý doklad, nepřímý závěr, pravděpodobný odhad, hypotézu a chybějící podklad. Silně doložená legenda zůstává legendou. Přímý doklad se vztahuje k obsahu pramene. Nepotvrzuje přesnost popsané geografie. U záznamů lze zvlášť zkontrolovat jistotu a stav ověření.

Filtr pro roli se vyhodnotí ještě před výběrem hlavního tvrzení. Osobní zážitek cestovatele se nepřiřazuje celé společnosti. Profesní zobecnění, například u mexických dálkových obchodníků, vstupuje jako nepřímý závěr. Ve výběru Pouze doložené projdou výhradně časově aktivní přímé doklady přístupné dané skupině. Šedá znamená mezeru v dostupných podkladech.

V [ověřovací dávce](../../data/verification/2026-12-20-sites-and-reports.json) je osm kontrol, z toho sedm posunů na úroveň ověřené pasáže. U sedmi položek zůstává některý dílčí úsudek jen částečně podložen. Staré identifikátory jsou zachované pro odkazy. Dnešní význam určuje obsah záznamu.

| Podklad | Jak se výsledek projeví |
|---|---|
| [Periplús Erythrejského moře, McCrindle, §§ 4–6, 63–64](https://www.gutenberg.org/ebooks/55054) | Pramen je vztažen k přístavu Adulis, odpadá plošné tvrzení o návštěvě Etiopie. Chryse a Thina zůstávají dohledatelné bez vynuceného obrysu Malajsie nebo Číny. |
| [Chan-šu, svitek 28, část B](https://zh.wikisource.org/zh/%E6%BC%A2%E6%9B%B8/%E5%8D%B7028) | Zpráva o cestě do Chuang-č’ (Huangzhi) už nevybarví celou Indii. |
| [Kuitems a kol., Nature](https://doi.org/10.1038/s41586-021-03972-8) | Dřevo ze tří stromů dokládá severskou aktivitu v L’Anse aux Meadows v roce 1021. Záznam z této práce se dál automaticky neprodlužuje do roku 1347. Délka pobytu zůstává otevřená. |
| [S. Maqbul Ahmad, kapitola o al-Idrísím](https://press.uchicago.edu/books/hoc/HOC_V2_B1/HOC_VOLUME2_Book1_chapter7.pdf) | Východní průchod Indického oceánu, význam Měsíčních hor u pramenů Nilu a rozdíl mezi možným příjezdem do Palerma roku 1138 a doloženým dokončením díla roku 1154. |

Korpus má 31 perspektiv, 309 míst a pojmů, 153 zdrojů, 33 událostí a 14 záznamů o přenosu. Dva nové pojmy nemají souřadnice. Změna otisku specifikace geometrie proto nemění existující kreslené prvky. Osiřelý zdroj po opravě severského záznamu byl odebrán. V [přehledu ověření](VERIFICATION_REPORT.md) je 376 pasáží zkontrolovaných s pomocí AI, 20 ověřených umístění v prameni, 174 neprověřených tvrzení a **0 odborných recenzí**.

### Jak se mohly zprávy šířit

- Do [22 historických kontaktů](../../data/settlement/contacts.json) vstupuje 34 míst, 37 samostatně popsaných směrů a [34 bibliografických položek](../../data/settlement/contact-sources.json). Čtrnáct událostí nabízí více než jeden výchozí bod. Pro každý směr se testuje skutečná poloha, oblast či společnost, doba, role a dostupnost. Přenos v opačném směru potřebuje vlastní podklad.
- Pokrytí zahrnuje mimo jiné staroasyrské dopisy, měď v nálezech Hopewell, spojení jižní Indie a Rudého moře, Nálandu, pouť Mansy Músy, mingská poselstva a svahilské přístavy, Kongo, andské posly, Tlaxcalu, japonskou výpravu Keičó, makassarské plavby a zkušenosti Tupaii a Maie. U tisků jsou rozlišeny místní okolnosti v Istanbulu, Lāhaině a Kantonu. [Přehled podkladů](../CONTACTS.md) uvádí i důvody, proč samotný nález předmětu, odeslání dopisu či existence mapy nestačí.
- Pět nejrozsáhlejších sítí má omezené úseky. Dvě výslovné hypotézy přenosu přes prostředníka, basilejský tisk a zprávy o čínském porcelánu přes Manilu, vyžadují nenulové zpoždění. Z cíle zprávy se nevytvářejí další vazby.
- [Šestnáct podkladů pro moderní období](../../data/settlement/modern-sources.json) zahrnuje historické odhady vzdělání, mapy žáků, dopravu dopisů, podmořské kabely, rozhlas, fotografii, satelitní televizi a dostupnost internetu. Počátky informačních možností se liší podle scénáře. Základ regionu, vzdálenost, role a přístup posouvají dva odlišné prahy. Tyto parametry nejsou výsledkem měření historické populace.
- [Reprodukovatelná tabulka vývoje](../MODERN.md) při výchozí roli ukazuje všech sedm světadílů u 0 z 95 scénářů roku 1900, 27 roku 1950, 61 roku 1975, 91 roku 1990 a 95 roku 2000. V roce 2000 má silnější odhad pro všech sedm světadílů jen 62 scénářů. Každý region má stejnou váhu. **Čísla nejsou podílem populace.**

### Režimy a ovládání

| Oblast | Praktická zkouška a výsledek |
|---|---|
| Známý svět | Výchozí volba panáčka, přetažení, zadání souřadnic včetně desetinné čárky, přiblížení dvěma prsty, posun, měřítko 1800–2026 a krokování podle zvolené role. Neosídlené místo nezdědí předchozí perspektivu. |
| Rekonstrukce | Ověřeno vykreslení schémat a výhrad, oddělení kosmologického diagramu od souřadnic Země. Původní čtyři geometrické rekonstrukce zůstávají omezené na své předlohy. |
| Skutečný svět | Ověřeno přepnutí na současný referenční podklad a návrat. Dnešní pobřeží a hranice nesmějí být čteny jako historické. |
| Šíření | Legenda odděluje doložené body od schematického spojení. Nová nabídka Kudy putovaly zprávy otevírá přímo místní scénář a prameny. Její odhady nezvyšují počet doložených tras. |
| Porovnání | Dvě synchronizované mapy nebo překryv. Samostatné roky, čtení strany A i B, vysvětlení mezer a legenda na vyžádání. U krátkého okna na šířku se uvolní místo skrytím záhlaví. |
| Cesta | Pět itinerářů. Opravené zachování polohovacích tříd MapLibre u značek, omezení kolizí popisek, mobilní přehrávání pod mapou, přepínání polohy a znalostí, přechod přes datovou hranici. [Telefon](atlas-review/journey-390-after.jpg) a [počítač](atlas-review/journey-1366-after.jpg). |
| Objevovat, galerie a příběhy | Samostatný režim Showroom v této verzi není. Vyzkoušena galerie, anotace, příběhy, srovnání rolí, řetězce přenosu i chování při výpadku obrázku. Galerie obsahuje osm odkazů, prohlížeč pět anotovaných map. |
| Historická představa světa · Beta | Babylón, al-Idrísí, Kangnido, Ptolemaios v ulmském vydání a Tupaia. Patnáct detailů, přepnutí na moderní mapu, sdílený odkaz i návrat k panáčkovi. [Telefon](atlas-review/worldview-390-after.jpg) a [počítač](atlas-review/worldview-1366-after.jpg). |

![Ptolemaiovská mapa v beta režimu s výkladem a zdroji](atlas-review/worldview-1366-after.jpg)

### Technická kontrola a reprodukovatelnost

Panáček používá stejné souřadnice na přehledové mapě, v detailu a na glóbu. Doporučení přesunu u pobřeží prohledává také okolí od 1 do 64 km ve 24 směrech. Až poté použije hrubší síť. Nález modelovaného bodu na pobřeží stále nezaručuje přesnou polohu historického sídla. Zkoušky pokrývají hranice osídlení, volné moře, Samou, severoamerické oblasti a zjednodušené pobřeží v okolí Istanbulu, New Yorku, Hongkongu a Lāhainy.

Výpočet pro stálý bod využívá poslední nalezené prvky a před geometrickým testem vyřazuje vzdálené polygony podle sférických mezí. Mapa podrobností zpracovává pro barevnou vrstvu aktivní prvky. Samostatný zeměpisný rejstřík zachovává možnost vybrat i místo bez dokladu. Při změně rozložení se odeberou zaniklé instance MapLibre. Přepnutí režimů a sdílení nezávislých let v porovnání ověřují testy skutečných ovládacích prvků.

| Ověření | Výsledek |
|---|---|
| Validace, TypeScript a produkční sestavení | 0 chyb validace, 3 skupiny upozornění. Sestavení prošlo. |
| Vitest | 387 z 387 testů ve 24 souborech. Zahrnuje sedm referenčních geometrií, časové hranice, věrohodné i nepřípustné přenosy a obnovení stavu z odkazu. |
| Hlavní Playwright sada | 175 ze 175 kontrol včetně přepínání režimů, odkazů, glóbu, přehrávání cest, zdrojů, ovládání klávesnicí a kontrol axe. |
| Panáček a návrat | Přesouvání myší i simulovaným dotykem ve všech třech projekcích, návrat k uloženému místu, změna verze dat a chování bez WebGL. Kontroly šířek 320, 360, 390 a 768 px. |
| Porovnání | Dvě mapy bez překrytí ovládacími prvky při 1366 × 768, 360 × 800, 320 × 640, 390 × 844, 768 × 1024 a 844 × 390. Na šířku 844 × 390 měří každá 421 × 249 px. |
| Novodobá perspektiva a beta | Česká i anglická verze. Přiblížení dvěma prsty a posun nezměnily polohu panáčka. Prošel výběr 5 děl, všech 15 bodů, přechod na dnešní mapu, obnovení odkazu, přístup k pramenům a návrat. Naměřený kontrast textu i podtitulu vybraného režimu je 8,87 ∶ 1 v tmavém a 7,39 ∶ 1 ve světlém motivu. |
| Cesty | Všech 86 středů značek bylo po opravě vzdáleno od projekce souřadnic nejvýše 0,66 CSS px. Ověřeno na pěti velikostech okna pro pět itinerářů. Tato přesnost se týká vykreslení. Trasy zůstávají schematické. |
| Kudy putovaly zprávy | U všech 37 směrů skutečný průchod nabídkou potvrdil souřadnice, rok, způsobilou roli a přítomnost odkazů na prameny. Zkouška ověřuje vazby v aplikaci, dostupnost externích webů se může měnit. |
| Opakované sestavení | V čisté pracovní kopii se stejnými závislostmi se shodují vygenerovaná data, ověřovací fronta, přehled i tabulka regionálních scénářů. |

Prohlížečové testy běžely v Chromium s Playwrightem. Snímky jsou z lokálního produkčního sestavení se softwarovým vykreslováním. Telefon byl emulován. Automatické kontroly přístupnosti pokrývají vybrané stavy. Galerie používá při testech náhradní obrázky správných proporcí, aby šlo spolehlivě ověřit anotace i chování při výpadku. Snímky v reportu zachycují rozhraní atlasu a původní ilustrace, bez převzatých reprodukcí.

Pro opakování z kořene repozitáře po instalaci Node.js a závislostí pro Playwright spusťte následující příkazy.

```sh
npm ci
npm run check
npm run research:queue
npm run research:report
npm run research:observers
npm run e2e:install
npm run e2e
node tests/e2e/review-shots.mjs
git diff --exit-code -- public/data data/research/queue.json docs/audits/VERIFICATION_REPORT.md
```

### Předprodukční kontrola PR #20

Snímky výše i původních 387 testů zachycují stav před závěrečnou kontrolou (`fbf579c`). Po doplnění kontroly počtu v README prochází 388 jednotkových testů. Generovaná fronta obsahuje 194 tvrzení. Výchozí počty v historických zprávách o starších fázích zůstávají zachované.

- **Porovnání.** Při volbě Taínů na obou stranách roku 1494 a umístění panáčka na 19,65° s. š., 72,2° z. d. se hypotéza o Pyrenejském poloostrově ukáže jen na A. Popisek rozlišuje pohled podle polohy, region bez souřadnic a samostatné prameny. Po rozbalení vysvětluje, proč B vynechává místní vazby.
- **Konec odhadu.** Na stejném místě ve výchozí roli je vazba aktivní ještě roku 1500. V roce 1501 zmizí a při návratu se obnoví. Záznam vysvětluje meze odhadu. Omezení přístupu ke zprávám, filtr Pouze doložené i regionální výběr na B mají vlastní vysvětlení.
- **Historická představa světa.** I na telefonu je u výběru předlohy vidět označení rekonstrukce a stav beta. Datum vybírá jednotlivé dílo.
- **GitHub Pages.** Zkouška z PR #19 nově běží pod cestou `/World-through-their-eyes/`. Ověřuje adresy šesti datových souborů včetně českých překladů a porovnává verzované soubory s výstupem sestavení. Nadále testuje stará data, nekompatibilní odpověď, návrat k panáčkovi a provoz bez WebGL. Kontrola PR sama nasazení na Pages nespouští.

### Co zůstává otevřené

- U Levanty a Británie chybí podložený bod pro některá místní tvrzení. Validátor dále eviduje 31 míst s dnešním státním obrysem a 10 schematických kruhů. Vymyšlené souřadnice by zhoršily historickou interpretaci. Kontrola nezměnila kreslené prvky původní referenční geometrie.
- Oblasti jsou hrubé. Zvláště vnitrozemí Afriky, Amazonie, Austrálie, Sibiř a jednotlivé pacifické ostrovy potřebují více místních pramenů. Model může podcenit dřívější ústní přenos a nadhodnotit dostupnost informací v izolovaných komunitách dnes. Ukončení modelového intervalu nesvědčí o zapomnění.
- Odlišná kulturní pojetí prostoru zobrazuje beta výběrem konkrétních děl a vlastních schémat. Mezi nimi se nevytvářejí mezilehlá pobřeží. Z jednoho tisku nelze vyvodit představu celé společnosti.
- WebGL zůstává potřeba pro podrobné projekce a některé režimy. Při nedostupnosti lze použít přehled, srovnání v SVG a betu. Před veřejným vydáním by prospěla kontrola čtečkou obrazovky, na fyzickém telefonu a nezávislá odborná recenze pramenů. [Licence a původ materiálu](../LICENSING.md).
