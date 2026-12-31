# World Through Their Eyes · atlas pozorovatele
## Redesign 2.0 · výchozí podoba PR #32

![Jednoduchý atlas](ink-start-desktop.jpg)

| Pohled | Desktop | Telefon |
|---|---|---|
| První návštěva | [Samarkand](ink-start-desktop.jpg) | [Samarkand](ink-start-phone.jpg) |
| Jižní Amerika, 1950 | [Spojená plocha](ink-desktop.jpg) | [Spojená plocha](ink-phone.jpg) |
| Před sjednocením překryvů | [Základní](v2-desktop-basic.jpg) | [Základní](v2-mobile-basic.jpg) |
| Stejné místo a rok | [PRO](v2-desktop-pro.jpg) | [PRO](v2-mobile-pro.jpg) |

### Pobřeží a hranice odhadu

[Hormuzský průliv před opravou](gulf-before.jpg) · [Po opravě](gulf-after.jpg)

V roce 660 má obchodník na 49,2° s. š. a 36,9° v. d. mezi 15 položkami hypotézu o Íránské plošině. Pro Arabský poloostrov v tomto výběru odhad chybí. Obdélník vymezující Íránskou plošinu původně přesahoval přes průliv. Filtr navíc zesvětloval výplň u moře stejně jako u hranice s oblastí bez podkladů. Vznikl tak tmavý trojúhelník uprostřed výběžku.

Pro kresbu a výběr oblastí se oba břehy oddělují linií vedenou zálivem a průlivem. Jde o kartografickou pomůcku. Hranice států ani místa kontaktů z ní nelze vyvozovat. V přehledu, detailu i na glóbu nyní ke změkčení okraje přispívá jen okolní nevybarvená souš. Moře samo o sobě výplň nezesvětluje.

Původní obrysy pro výpočet vzdálenosti zůstávají u obou oblastí v poli `modelRings`. Kontrola proti revizi `33dd3f4` zahrnula 217 bodů pevniny v mřížce po 2° (30–66° v. d., 10–40° s. š.) a výše uvedený bod, roky 660, 1500, 1850 a 2026 a dvě role (obyvatel a obchodník). Ve výchozím modelu se shodly množiny položek a stupně jistoty ve všech 1 744 rekonstrukcích i 1 744 výběrech pouze doložených znalostí. Samotné modelové obrysy zůstávají hrubé.

### Jedna barva povědomí

[Severní Itálie, 2026 před úpravou](milan-before-light.jpg) · [Nová mapa](milan-after-light.jpg) · [Tmavý motiv](milan-after-dark.jpg)

Obchodník na 45,4° s. š. a 9,7° v. d. má ve výchozím modelu pravděpodobné povědomí o Africe. Samostatná hypotéza pro Maghreb a pobřeží Libye vychází z kontaktů a migrace. Dříve se tato méně jistá hypotéza jevila tmavší, protože výplň regionů měla krytí 48 % a světadílů 25 %.

V základním atlasu má nyní celá plocha stejné krytí 74 %. Počet překryvů ani druh odhadu sytost nemění. Zůstává postupné blednutí vzpomínek při konci jejich odhadovaného trvání. Barva zahrnuje i pouhé povědomí o názvu světadílu. Podrobnější znalost konkrétních míst lze zkoumat v detailu a v režimu PRO.

Na souši se okraj zesvětluje dovnitř plochy. Připomíná, že hranice je přibližná. Z jeho šířky nelze vyčíst vzdálenost v kilometrech ani pravděpodobnost. V přehledu se změkčuje spojená maska SVG, v detailu a na glóbu se stejný princip používá na místně vykreslených dlaždicích s přesahem. Kliknutí a výběr klávesnicí stále pracují s původními oblastmi. Doklady od odhadů rozlišíte v detailu oblasti nebo v režimu PRO.

Atlas výslovnou neznalost, neurčený rozsah, pověsti a omyly nevybarvuje jako známé území. Šedá značí chybějící podklady. Tmavá kontura ukazuje aktuální výběr. Hranice a překryvy oblastí jsou orientační. Podrobnosti a prameny jsou po výběru dostupné v obou režimech.

[Zobrazení](v2-display.jpg) vpravo nahoře nahrazuje spodní lištu mapy. Při automatickém přiblížení přechází atlas mezi přehledem a detailem s odstupem mezi prahy, aby soustavně nepřepínal. Ruční výběr přehledu, detailu nebo glóbu má přednost. Bez WebGL zůstává dostupná přehledová mapa. V detailu a na glóbu lze skrýt okolní pevninu. V režimu celé mapy zůstává viditelný návrat.

Volba PRO je v Zobrazení i v nastavení. Ukládá se na zařízení a nemění sdílený odkaz, rozsah znalostí ani stav přepínače Pouze doložené. V PRO se vracejí podrobné barvy, čárkování a šrafy. Porovnání A/B, cesty a specializované vrstvy mají vlastní legendy. Historické předlohy zůstávají beze změny.

Na telefonu 390 × 844 po zavření úvodu vzrostla výška mapy z 391 na 435 px. Otevírání i zavírání legendy, zachování PRO po obnovení, změnu vzhledu v SVG a WebGL i návrat po oddálení prověřuje sada `tests/e2e/product.mjs`.

---

## První iterace redesignu · výchozí studie a srovnání s PR #31


Výchozí stav je main po PR #31, revize `9ca1b4c`. Úvodní otázka „Kam až sahal jejich svět?“ má na první obrazovce konkrétní odpověď. Postava stojí v Samarkandu roku 660. Šrafované oblasti jsou odhady. Přetažením postavy, změnou role nebo času lze odpověď změnit. Výběr oblasti vede k podkladům a mezím odhadu.

![První návštěva](redesign-desktop-start.jpg)

## Co bylo při procházení původní verze obtížné

| Situace | Zjištění z prohlížeče | Rozhodnutí |
|---|---|---|
| První návštěva | Úvod překrýval mapu. Obecný výklad předcházel prvnímu pokusu. | Živá ukázka, krátký úkol a nepovinná nabídka jiného příkladu. Přednost mají sdílený odkaz i uložený pohled. |
| Změna člověka | Volba perspektivy, role, postavy a roku soupeřila v záhlaví. Název společnosti mohl působit jako identita člověka. | Místo a roli soustředit do jednoho panelu. Historickou perspektivu pojmenovat zvlášť. Rok upravovat přímo na časové ose. |
| Proč je oblast vybarvená | Samotná barva neříká, odkud poznatek pochází. Na mobilu se popis obtížně hledal. | Přidat výběr oblastí s mírou opory a otevřít stejný detail jako při výběru na mapě. Nechat viditelné šrafování, legendu a upozornění na stav dat. |
| Historické mapy | Blízko sebe stály přepínače technického zobrazení a obsahově odlišné pohledy na svět. | Hlavní navigace spojuje atlas, dobovou představu a porovnání. Projekce zůstává u mapy. Při návratu z předlohy zůstává pozorovatel. |
| Objevování | Další vrstva nabídky skrývala cesty a srovnání. Galerie, komentovaná mapa a rekonstrukce měly podobný vstup. | Porovnání je přímo v záhlaví. Objevovat rozděluje lidi a cesty od map a pramenů. |
| Telefon | Lišty ubíraly výšku mapě a na úzkém displeji se nabízelo několik významů stejného tlačítka. | Ovládání v dosahu palce, soupis oblastí u legendy, posuvné podrobnosti. Na šířku se panel přesouvá vedle mapy. |

Jde o expertní posouzení při práci s aplikací. Rychlost pochopení zatím neměřil uživatelský výzkum.

## Tři návrhy před implementací

Studie používají zjednodušenou kresbu a ukázková zvýraznění. Obsah studií nelze používat jako historický zdroj.

| Studie | Desktop | Telefon | Hodnocení |
|---|---|---|---|
| A · Terénní atlas | [Návrh](field-desktop.jpg) | [Návrh](field-mobile.jpg) | Knižní typografie, klidná mapa a sloupec pozorovatele. Dobře vysvětluje vztah člověka k oblastem. Na telefonu vyžaduje samostatnou skladbu. |
| B · Muzejní glóbus | [Návrh](sphere-desktop.jpg) | [Návrh](sphere-mobile.jpg) | Nejsilnější dojem při vstupu a dobrá prostorová orientace. Odvrácená polokoule ztěžuje četbu rozsahu a srovnání. |
| C · Cesta časem | [Návrh](time-desktop.jpg) | [Návrh](time-mobile.jpg) | Rok a změna jsou čitelné okamžitě. Při delším zkoumání zbývá málo prostoru pro prameny a roli. |

Volba padla na A s výrazným rokem z C. Glóbus zůstává volitelný. Nové oko s poledníky, světlý papír, modročerná noční varianta, barevně odlišená postava a popisky oblastí tvoří společný vizuální jazyk. Písma Newsreader a DM Sans včetně českých znaků se načítají z webu atlasu. Obě licence OFL jsou součástí sestavení.

## Srovnání stejných situací

Chromium, čeština, desktop 1366 × 820 a telefon 390 × 844. První návštěva zachycuje výchozí motiv každé verze. Samarkand je v obou případech zvolen ze stejných příkladů. Poslední dva řádky používají výslovně světlý motiv.

| Situace | Desktop před | Desktop po | Telefon před | Telefon po |
|---|---|---|---|---|
| Čistý profil | [Před](before-desktop-start.jpg) | [Po](redesign-desktop-start.jpg) | [Před](before-mobile-start.jpg) | [Po](redesign-mobile-start.jpg) |
| Samarkand, obchodník, 660 | [Před](before-desktop-samarkand.jpg) | [Po](redesign-desktop-samarkand.jpg) | [Před](before-mobile-samarkand.jpg) | [Po](redesign-mobile-samarkand.jpg) |
| Podrobnosti stejného člověka | [Před](before-desktop-details.jpg) | [Po](redesign-desktop-details.jpg) | [Před](before-mobile-details.jpg) | [Po](redesign-mobile-details.jpg) |
| Praha, učenec, 1400 · dobová představa | [Před](before-desktop-worldview.jpg) | [Po](redesign-desktop-worldview.jpg) | [Před](before-mobile-worldview.jpg) | [Po](redesign-mobile-worldview.jpg) |
| Praha, 1900 | [Před](before-desktop-prague.jpg) | [Po](redesign-desktop-prague.jpg) | [Před](before-mobile-prague.jpg) | [Po](redesign-mobile-prague.jpg) |
| Čína za dynastie Chan a Řím, 100 | [Před](before-desktop-compare.jpg) | [Po](redesign-desktop-compare.jpg) | [Před](before-mobile-compare.jpg) | [Po](redesign-mobile-compare.jpg) |

## Zachované funkce a další rozhodnutí

- **Atlas** umožňuje postavu umístit, táhnout a odebrat. Podrobnosti zachovávají dostupnost informací, doložené znalosti, přenos, automatickou i ruční perspektivu, nejistotu a vysvětlení chybějících dat. U širších odhadů je důležitý rozdíl mezi regionem a přesnou polohou.
- **Představa světa** používá stejného pozorovatele. Předloha, srovnání a dnešní geografie ponechávají dostupné historické glóby, deformace, otázky a citace. Původ kresby a vazba pozorovatele na ni jsou dvě různá tvrzení. Například u Prahy roku 1400 je schéma T–O nabízeno pro srovnání. Nevíme, zda tuto kresbu viděl konkrétní učenec.
- **Porovnat** ponechává samostatné nastavení A a B, synchronizaci, výměnu, kopírování, překryv, souhrn, dvě mapy i sdílení. Na telefonu se mapy skládají nad sebe.
- **Objevovat** zachovává příběhy, příklady, scénáře, cestovatele, záznamy kontaktů, galerii, komentované mapy a řetězce přenosu. V nabídce zobrazení zůstává také původní rekonstrukce, skutečná geografie a přenos. Přehled zdrojů, vyhledávání, metodika, pokrytí a nastavení jsou dál dostupné v nabídce a detailech.
- **Kompatibilita** zachovává formát odkazu, lokalizaci CS/EN, alternativní vykreslení bez WebGL, relativní cesty pro Pages i stav výzkumných dat. Beze změny zůstávají fotografie, databáze, výpočetní pravidla a geometrie. Žádná jedinečná funkce nebyla odebrána.

**Kandidáti na budoucí odstranění** jsou druhý vstup do Představy světa v katalogu po ověření dohledatelnosti a samostatná volba starší rekonstrukce po přesunu všech jejích diagramů a odkazů pod dobové předlohy. Samostatnou galerii má smysl ponechat. Umožňuje dohledat konkrétní pramen i bez výběru pozorovatele. Původní odkazy je potřeba zachovat i při slučování.

## Ověření a limity

Použijte `npm ci`, `npm run check`, `npm run e2e:install` a `npm run e2e`. Nová sada `tests/e2e/product.mjs` ověřuje první návštěvu, zásah postavy, klávesnici, návrat z předlohy, čtení důkazu, přístupnost a mobilní práci s rokem pod cestou GitHub Pages bez WebGL. Stávající sady zůstaly v běhu. Výsledky konkrétní revize jsou v [PR #32](https://github.com/Polik9000/World-through-their-eyes/pull/32).

Doplňková kontrola v Chromiu v 15 stavech od 320 do 1440 px nenašla po úpravách vodorovný přesah stránky ani porušení pravidel axe. Na 390 × 844 px měřila mapa při první návštěvě 328 px na výšku, po zavření výzvy 391 px. Při psaní roku v okně zmenšeném na 390 × 420 px zůstalo mapě 294 px. Virtuální klávesnici zastoupilo zmenšení výřezu. Testy dotyku a grafiky používají emulaci. Chování skutečných zařízení a dostupnost vzdálených obrázků Commons za všech síťových podmínek nejsou potvrzeny. Validátor nadále hlásí pět skupin upozornění v původních datech.
