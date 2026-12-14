# Persona usability test (2026-12-14)

Pět simulovaných testerů (senior, student náhodou, student se zadáním, dva UX experti) projelo atlas přes Playwright. Jsou to modelové role, ne skuteční lidé; berte to jako rychlý průzkum, ne jako náhradu testu s lidmi.

## senior
# Test paní Marie (72 let) – World Through Their Eyes
Zařízení: desktop 1280x800, telefon 390x844 (dotyk). Screenshoty: /tmp/ux/senior/

## KRITICKÉ
1. Web je celý anglicky, ?lang=cs nic nezmění. Titulek, tlačítka, legenda i texty záznamů jsou anglicky (Role, Place figure, Fit evidence, Index, Research). Marie anglicky nečte. Celá stránka. Oprava: česká verze jako výchozí podle jazyka prohlížeče a viditelné přepínání CZ/EN v hlavičce.
2. Úkol "rok 1000" selže. Pole roku má předvolené BCE, takže "1000" znamená 1000 př. Kr. a mapa zešedne s hláškou "Not modelled at this date". Pole roku a přepínač BCE/CE (hlavička i časová osa). Oprava: psaný rok bez přípony bere jako n. l.; přepínač nahradit dvěma jasnými tlačítky "př. Kr. / n. l."; číslo roku měnit i na samotné ose velkým posuvníkem.
3. Výchozí pohled "Ancient Greece" v roce 1000 (a Řím po roce 476) ukáže prázdnou šedou mapu. Člověk neví, že si má změnit "perspektivu". Hláška "Jump to 300 BCE" nabízí skok do jiného století, ne rady, kam jít. Oprava: u prázdného roku nabídnout tlačítka "Zobrazit, co v tomto roce věděli: Evropané / Arabové / Číňané" a vybrat perspektivu automaticky podle roku.
4. Na telefonu úvodní karta ("A question for the map") zakrývá ovladače Role a Place figure a překrývá mapu. Role a panáček jsou skryti pod ní, bez posunutí stránky je nenajdu. Oprava: karta jako malý pruh dole nebo se sama zavře po prvním doteku; Role a panáček viditelné hned.

## VYSOKÉ
5. Co stránka je, nepochopím. Nadpis "World Through Their Eyes" a "Atlas / Discover" nic nevysvětlují, není věta typu "Mapa ukazuje, co lidé v různých dobách o světě věděli". Oprava: jedna věta pod nadpisem a tlačítko "Jak to používat" (3 kroky).
6. Mapa nenabízí zřejmé klikání. Kliknutí na Indii (plochu) se nic nestane; detail otevře jen malý bod nebo popisek (Barygaza). Nikde není řečeno "klikněte na bod". Oprava: nápis "Klepněte na označené body" a při prvním otevření zvýraznit jeden bod; plochy státu klikací.
7. Postranní panel "Atlas record" se otevírá na záložce "Research" a tvrdé pojmy: "Locator confirmed", "Secure", "First attestation", "Interpretation notes", "Pleiades gazetteer", "CC BY 3.0". Odpověď na "co Římané věděli o Indii" je hluboko v panelu (věta o obchodnících v Barygaze). Oprava: výchozí záložka "Stručně" s jednou větou a obrázkem; odborné údaje schovat pod "Zdroje a podrobnosti".
8. Drobné cíle pro prst a oko: body událostí na časové ose mají 13x13 px (na telefonu se kupí na sebe), tlačítka Legend, Index, Timeline mají 24–27 px výšky, ikony ☼ ☰ ◫ ⇄ ≣ ⛶ bez popisku (nevím, co dělají; ☼ je přepínač vzhledu?). Oprava: minimum 44x44 px, u ikon textový popisek ("Porovnat", "Seznam", "Celá obrazovka").
9. Panáček: tlačítko "Place figure" nevysvětluje, k čemu je. Po klepnutí musím znovu klepnout na mapu (nápověda "Click the map to place the figure" je malá dole). Výsledek: "Figure at 11.5° N, 61.5° E", "indian-ocean~coastal", "Grey is not ignorance" – technické a pro moře zbytečné. Oprava: "Postavit postavičku na mapu", po umístění věta jako "Jste na moři u Indie. Lidé z Řecka o tomto místě v roce 300 př. Kr. nic nezapsali"; ne souřadnice a interní kódy.
10. Role (Ordinary inhabitant / Merchant / Official / Scholar) nevysvětlují, co změní. Rozbalovací seznam je malý. Oprava: u každé role jedna věta; změna role viditelně promítnout do mapy.

## STŘEDNÍ
11. Návrat zpět: žádné tlačítko "Zpět". Zavřít panel jde přes × a "← Overview" je schované pod okrajem panelu, kde jsem ho našla až po rolování. Po změně roku ani perspektivy není vidět, jak se vrátit na začátek. Oprava: viditelné "← Zpět" nahoře v panelu a "Začít znovu" v hlavičce.
12. Text je malý a kontrastní slabě: poznámky "Reference geometry", legenda a "Grey land…" 12–13 px šedě na tmavém, štítky měst v serif písmu na barevné ploše (Assyria, Palibothra se na telefonu překrývají). Oprava: min. 16 px pro čtený text, světlý režim jako výchozí volba, štítky s podkladem.
13. Mapa na telefonu je zkosená (perspektiva) a pod ovladači zabírá jen polovinu displeje; tlačítka "+ − ◎ Fit evidence" a přepínač "Overview map / Detail / 3D globe" leží přes mapu. "Fit evidence", "Detail" a "3D globe" jsou nesrozumitelné. Oprava: přepínač zjednodušit na "Mapa / Glóbus", mapu nesklánět.
14. Barvy legendy (6 odstínů, rozlišení oranžová/žlutá) jsou těžké pro starší oči; význam "Documented misconception" a "Documented as unknown" nepochopím. Oprava: vzory navíc k barvám a krátké české popisky ("Domnívali se mylně", "Nevěděli nic").
15. Lišta s upozorněním "Draft dataset – citations are unreviewed" je nejvýraznější text nahoře a zní odrazujícím dojmem; chybí vysvětlení. Oprava: kratší věta česky, zavíratelná.
16. Index (27) ↗: šipka ukazuje na odchod ze stránky, ale otevře seznam; po kliknutí se nic zřetelného nezměnilo. Oprava: "Seznam míst (27)" s viditelným seznamem.

## student
# Usability test: student Honza (16, netrpělivý), mobil 390x844 + desktop 1280x800
Konzole: bez chyb a varování. Vodorovný overflow: žádný. Tlačítka na dotyk jsou 40-44 px (dobře).

## Kritické
1. Mobil: karta "A QUESTION FOR THE MAP" při startu překrývá lištu (Známý svět/Porovnat/Index) a tlačítko "Place figure"; ve Playwrightu na něj nešlo kliknout. Návrh: karta jen jako malý chip/toast nad mapou, nebo se sama zavře po 6 s/prvním doteku; nikdy nepřekrývat ovládání.
2. Mobil: karta figurky ("Figure at 7.4° N...") a panel Thule zakryjí 60-75 % mapy; mapa je pod nimi vidět jen jako proužek. Návrh: spodní sheet s třemi polohami (náhled 1 řádek / půl / plný), mapa nahoře zůstane vidět a klikatelná.
3. První dojem: nevysvětluje, co to je a proč zůstat. Jen název, žlutý disclaimer "Draft dataset - citations are unreviewed" (odrazuje) a anglický UI. Návrh: jedna věta pod názvem ("Hraj si s časem: uvidíš, co lidé v dané době o světě věděli") + velké tlačítko "Zkus to" (spustí Play nebo Thule). Disclaimer zmenšit a přesunout do patičky/O projektu.

## Vysoké
4. UI je anglicky (jazyk je skrytý v menu ☰ > Language), čeština chybí pro českého studenta. Návrh: autodetekce jazyka prohlížeče + viditelný přepínač CS/EN v hlavičce.
5. Časová osa: po tapnutí na osu (např. 1295 CE) se na desktopu zobrazí "Not modelled at this date" a mapa zešedne; školák nechápe proč. Návrh: slider omezit/zvýraznit jen na rozsah vybrané perspektivy (800-30 BCE), nebo při vybrání roku mimo rozsah automaticky přepnout perspektivu (na mobilu se přepnula na Latin Europe, na desktopu ne - nekonzistentní). Hlášku nahradit jedním velkým tlačítkem.
6. Značky událostí na ose jsou 13x13 px a nahuštěné (desítky kosočtverců přes sebe, na mobilu se překrývají). Návrh: na mobilu zvětšit hit area na 32+ px nebo seskupit do shluků "+5"; tlačítka Předchozí/Další událost učinit hlavním způsobem hraní.
7. Figurka: "Place figure" bez vysvětlení; po umístění v Etiopii (300 BCE) dostanu "atlas nemá žádnou perspektivu... Grey is not ignorance" - slepá ulička, žádná odměna. Návrh: při umístění nabídnout nejbližší dokumentované místo ("Nejblíž je Meroe, 400 km - jít tam?") a zobrazit krátký příběh osoby v 1. osobě, ne metodický text.

## Střední
8. Mobil: mapa je zkreslená/nakloněná (perspektiva) a po startu zobrazuje celý svět malý; hlavní oblast (Středomoří) je drobná. Návrh: výchozí zoom na oblast perspektivy (Fit evidence automaticky při načtení).
9. Mobil: hlavička zabírá ~245 px (lišta + disclaimer + název + 3 ikony + Role + figurka) před mapou. Návrh: Role/Figurka do jednoho řádku s ikonami, disclaimer jednořádkový a zavíratelný.
10. Ikony ◫ ⇄ ≣ na mobilu bez popisků (na desktopu je u první "Known world"). Návrh: tooltip/popisky nebo aspoň aria + krátký titulek pod ikonou při prvním použití.
11. Odkazy v Discover (Perspectives, Stories, Journey, Gallery, Chains, Transmission) jsou ↗ bez popisu; nevím, co klikat. Návrh: ke každé jedna věta a náhledový obrázek; nechat 3 nejlepší, ostatní pod "Víc".
12. Play: přeskakuje po událostech (300 -> 132 BCE) bez zřetelné změny; chybí průběžný titulek co se právě stalo. Návrh: při přehrávání ukazovat toast s názvem události a rychlost 1x/2x.

## Nízké
13. Desktop: karta s otázkou vpravo dole překrývá tlačítko celé obrazovky a částečně mapu; zavřít ji musím křížkem 12 px. Návrh: větší ×, nebo ji zavřít po prvním pohybu osy.
14. Desktop: mapa zabírá ~470 px výšky, hodně prázdna kolem elipsy; legenda a osa zaberou spodek. Návrh: mapu zvětšit na šířku, legendu sbalit do tlačítka Legend (už existuje).
15. Zavřel bych: disclaimer, kartu s otázkou, menu s metodikou. Zaujalo: barevné oblasti, "Thule ?" záhada, přehrávání osy.

## student-goal
# Usability test: studentka dějin (Klára), Marco Polo vs. Ptolemaios, východní Asie
Screenshoty: /tmp/ux/student-goal/ (01–16, m1, m2). Desktop 1280x800 + mobil 390x844.

## Kritické
1. Celé rozhraní i data jsou ANGLICKY (html lang="en"; "Known world", "Only A has surviving evidence", "Visited or directly surveyed", názvy míst, citace, popisky odznaků). Pro českou studentku je to bariéra a nesedí to se zadáním "česky". Oprava: i18n řetězců UI + CS popisky claimů a legendy; do doby překladu aspoň přepínač jazyka a lang="cs" tam, kde je text česky.
2. Chybí "Citovat" a "Sdílet". Žádné tlačítko Cite / Copy link / Export (hledáno ve všech panelech). URL stav existuje (#p=marco-polo&y=1290&m=compare&b=ptolemy&yb=150&lk=0&lay=side, #f=...), ale uživatel to neví a záložka Research/Explain se do URL neukládá. Oprava: tlačítko "Kopírovat odkaz" + "Citovat" (APA/ISO 690 s datem přístupu, URL a verzí datasetu) v panelu záznamu i v Compare; ukládat i tab a otevřené "Verification details".
3. Banner "Draft dataset — citations are unreviewed" + odznak "Unreviewed" u každého Ptolemaiova tvrzení + "Citation unreviewed" znamená, že pro seminárku nelze nic citovat bez dohledání. Je to poctivé, ale chybí návod, CO s tím dělat. Oprava: vysvětlivka "Co znamená Unreviewed / AI check" a odkaz na původní edici s číslem kapitoly (to už tam je, ale pod 3 kliky).

## Vysoké
4. Odznak "Passage read (AI check, not expert)" u Polovy Hangzhou je matoucí: vedle "Probable" a "Source located" nevím, který stav je nejvyšší. V "Verification details" je "Date: not checked" a "second passage only partly re-read". Oprava: jedna legenda všech odznaků (ověřeno expertem / AI kontrola / neověřeno) s pořadím, dostupná odkudkoli jedním klikem; ve výchozím pohledu ukázat i "Datum neověřeno".
5. Compare na mobilu je rozbitý: mapy jsou skryté pod překrývajícím panelem "What the comparison shows", dvě tlačítka mají jen prázdný oranžový obdélník bez popisku (Side by side/Overlay přepínač), popisky A/B se překrývají, "Fit to known areas" kryje text. Na desktopu je panel nad mapou A (zakrývá Evropu a Persii) a prázdné oranžové tlačítko je i vedle "Compare". Oprava: panel zabalit/přesunout pod mapy, tlačítka s textem a aria-label.
6. Compare shrnutí o východní Asii nic neříká: "22 Only A / 32 Only B" vypisuje první místa (Benátky, Alexandrie...), ne východní Asii; nelze filtrovat podle regionu. Pro mou otázku bych potřebovala přepínač "jen východní Asie" a řádky "A i B znají: Kašgar/Serike". Rovněž výchozí B = Latin Europe a rok B = 100 CE, ne Ptolemaios 150; po změně B se rok B nepřenastaví sám.

## Střední
7. Rozlišení "nevěděli" vs. "nemáme důkaz" je v datech dobré (Ptolemaios: "Documented as unknown... explicit, not an absence of evidence"; Compare: "Absence ... never reported as ignorance unless a source says so"; šedá = "no relevant evidence"). Ale žije jen v malém textu; na mapě je šedá bez vysvětlení a v legendě a jsou dvě podobně tmavé plochy (černé křížkování vs. tmavá šedá). Oprava: popisek přímo v legendě "šedá = nemáme důkaz (NE: nevěděli)", odlišit barvou/vzorem a dát tooltip.
8. Matoucí názvy: "Sinai" = Čína (u Ptolemaia, bez vysvětlení v seznamu míst), "Serike" = Tarimská pánev, "Kattigara ?" s otazníkem bez vysvětlení otazníku; rozdíl "First attestation 1280" vs "Evidence date 1298" bez nápovědy; "Modelled For 100–170 CE" (velké F). Oprava: u seznamu míst přidat řádek "Ptolemaios říká X = dnes Y (sporné)", tooltip k "?" a k oběma datům.
9. Obří oranžový polygon "Documented misconception" přes Indický oceán u Ptolemaia vizuálně dominuje a zakrývá, co Ptolemaios o východní Asii skutečně uvádí (Serike, Sinai jsou malé modré kruhy). Oprava: zoom na "Fit to known areas" pro východ, nebo zjemnit výplň.
10. Nalezení perspektiv: skrytý za rozbalovací nabídkou "Ancient Greece ⌄", seznam má 30 položek a "Aggregate: ... 0 claims". Ptolemaios je pod "Individuals", Polo také; hledání "Filter perspectives" funguje, ale bez návodu. Počáteční stav (Řecko, Thule) nevede k mému úkolu; výchozí rok Marco Polo=1271 ukáže jen 3 místa, Asii až po posunu časové osy. Oprava: u jednotlivce skočit na rok s největším pokrytím nebo nabídnout tlačítko "Zobrazit celé jeho dílo".

## Mírné
11. Ikonová tlačítka bez textu (⇄, ≣, ☼, ☰, ◫) - nevím, co dělají bez hoveru; "Place figure" a "Role: Ordinary inhabitant" jsou nesrozumitelné pro mou úlohu. Oprava: popisky/tooltip, skrýt Role v módu Compare.
12. Mobil, jednotlivé tvrzení: detail jako dolní panel je čitelný, bez horizontálního scrollu (ověřeno), ale mapa je skoro celá zakrytá; časová osa a diamanty událostí jsou malé. Konzole bez chyb.
13. Pozitivum: odkaz na plný text (Project Gutenberg, Yule/Cordier) a "Edition to consult" jsou skvělé; důvěru brzdí hlavně jazyk, "Unreviewed" a absence citace.

## Co mi brání důvěřovat (shrnutí)
AI kontrola místo expertní, "Unreviewed" u všech Ptolemaiových tvrzení, souřadnice u Hangzhou "NOT checked against Pleiades", a hlavně nemožnost korektně citovat.

## expert
# UX audit atlasu (http://127.0.0.1:4173/) - heuristiky Nielsen + WCAG 2.2 AA
Metoda: Playwright, desktop 1280x800 a mobil 390x844, EN i CS (cs-CZ), tmavé i světlé téma, axe-core, ruční kontroly klávesnice, 200% písmo.
Screenshoty: /tmp/ux/expert/*.png, skripty: /tmp/ux/scripts/a.js, b.js. Axe našel jen 2 nálezy (region, target-size); zbytek je ruční.

## Kritické / vysoké
1. Území na mapě nejdou ovládat klávesnicí (WCAG 2.1.1, 4.1.2). `src/components/World.tsx` ř.81: `<g className="territory" onClick>` nemá tabindex, role ani aria-label (jen <title>). Čtečka ani klávesnice nevybere region. Oprava: `tabIndex={0} role="button" aria-label={...} onKeyDown` (Enter/Mezerník -> onSelect), :focus-visible obrys na `.territory path`. Alternativa je seznam "Index (27)", ale není to ekvivalent mapy.
2. Cíle na časové ose jsou 13x13 px (33 prvků, axe `target-size` serious; WCAG 2.5.8). `styles.css` ř.119 `.tl-event` (9px kosočtverec) a `Timeline.tsx`. Oprava: neviditelná hit-plocha `.tl-event::after{content:"";position:absolute;inset:-8px}` (min 24, na mobilu 44) nebo odsazení, protože události se překrývají (1000-1100 CE). Posuvník `.tl-range` má výšku 20 px, zvětšit na 44 px na dotyku.
3. Po zavření dialogu (Esc) se fokus ztratí (`document.activeElement` = BODY). `src/components/Folio.tsx`. Oprava: při otevření uložit `document.activeElement`, při zavření (event `close`) vrátit `.focus()` na spouštěcí tlačítko "Nástroje atlasu".
4. Při zvětšení textu na 200 % (viewport 640x400 efektivně) zmizí mapa: hlavička, legenda a časová osa zaberou celou výšku, mapa nemá místo (d-zoom.png), `.phase6{overflow:hidden}` (phase6.css ř.4) navíc znemožní scroll. WCAG 1.4.4/1.4.10 (reflow). Oprava: `overflow:auto` pod ~900px výšky, kompaktní/sbalitelná legenda a časová osa, `min-height` mapy ~40dvh.
5. Karta "Otázka k mapě" (`.question`, phase6.css ř.9) překrývá mapu a ovládací prvky: na desktopu zakrývá tlačítko celé obrazovky (vpravo dole, d-home.png), na mobilu zakrývá horní část mapy a tlačítka hlavičky (m-home.png, m-select.png). Nevolí se, otevře se sama při každém načtení. Oprava: nezobrazovat nad ovládáním (vlastní řádek v toku stránky/pod hlavičkou), pamatovat zavření v localStorage, nepřekrývat `.map-tools`. Heuristika 8 (minimalismus), 3 (kontrola uživatele).

## Střední
6. Mobil: detailní panel (`.dossier`, max 53dvh) + časová osa + hlavička nechávají mapě asi 0 px při vybrané položce (m-select.png). Uživatel nevidí, co vybral. Oprava: panel jako sbalitelná spodní lišta (peek 96 px) s tahem/tlačítkem, nebo po výběru centrovat mapu do zbylé plochy.
7. Cíle pod 44 px na mobilu: 55 prvků (`.yearlink` 68x17, "Index (27)" 81x24, `.head-tools button` min-height 36px phase6.css ř.13, `.utility button` min-width 36). WCAG 2.5.8 splněno jen hraničně. Oprava: `min-height:44px` pro `@media (pointer:coarse)` u `.head-tools button`, `.yearlink`, `.mapnote button`, `.utility button`; `.yearlink` je odkaz na 17 px (viz i `.textlink` padding:0).
8. Drobný text: nejmenší písmo 10 px (`.banner` na mobilu, `.keyline` 11px, `.mapnote` 10.5px, `.tl-ticks` 10.5px, popisky `.perspective-title small` 10px). Obtížně čitelné, pro varování "Pracovní verze dat" je to klíčová informace. Oprava: min 12px, banner 12px, ticks nechat jen na desktopu.
9. Axe `region` (moderate): `.banner` (varování o datech) leží mimo landmark. `App.tsx`/`styles.css` ř.42. Oprava: umístit do `<header>` nebo dát `role="region" aria-label="Upozornění k datům"`.
10. Texty dat zůstávají anglicky i v češtině (`App.tsx` ř.381 `<p lang="en" class="lead">{primary.description}`, nápis "Datový komentář - anglicky"). Jazyk je správně označen, ale heuristika 2 (shoda se světem uživatele): zvážit překlad popisů nebo viditelný odznak "EN" a lepší vysvětlení. Také `<html lang>` je "en" na prvním vykreslení u cs uživatele až do načtení (nastaví se v useEffect), nastavit v `index.html`/před renderem podle localStorage.
11. Dva stylové systémy (`styles.css` a `phase6.css`) mají odlišné velikosti ovládání (40/36/34 px) a zbytky starých pravidel (`.map-tools top:86px` přepsáno). Vzhled je nekonzistentní (heuristika 4). Oprava: sjednotit tokeny `--tap:44px`.
12. Plovoucí ovládání mapy (Přiblížit/Oddálit/Celý svět/Přizpůsobit) je přes mapu a na 200% zvětšení se překrývají s "Položit panáčka" a "Legenda" (d-zoom.png). Oprava: kolizní layout, `Legend` tlačítko nepřekrývat `.world-nav`.

## Nižší / pozitivní
13. Kontrast: tmavé i světlé téma bez kontrastních nálezů v axe (tmavé --muted #c0cbc7 na #172e3b, světlé --muted #50635c). Ručně ověřit text na mapě (štítky `.map-callout` mají obrys, dobré) a barevná kódování vrstev: 6 tříd odlišených jen barvou, mapa má i vzory (`s.pattern`) a čárkování, což je dobré (1.4.1), doplnit vzor i do legendy (`Legend.tsx` ikony 9x9 px jsou jen barevné čtverce).
14. Fokus: viditelný 2px obrys u všech 28 testovaných tabulátorových zastávek, pořadí logické, "Skip to map" funguje. Chybí: po Tabu se `svg` mapa zastaví (aria-label OK), ale uvnitř není žádná navigace (viz č. 1). Skip link přeložit (EN "Skip to map" i při cs? ověřit v `i18n/cs.ts`).
15. `prefers-reduced-motion` je ošetřeno (`styles.css` ř.145, 200): `* {transition/animation none}`. Chybí ošetření pro JS animace (přelet kamery, tlačítko Play, 3D glóbus): zkontrolovat `MapView.tsx`/`World.tsx` (`matchMedia('(prefers-reduced-motion)')`) a vypnout autoplay a `flyTo` animace.
16. Stavové zprávy: změna roku/výběr nehlásí `aria-live` (readout `.tl-readout`). Oprava: `aria-live="polite"` na čtečku roku a na hlášení "Vybráno: ...".
17. Heuristika 1/6/7 (viditelnost stavu, rozpoznání, efektivita): ikonová tlačítka v hlavičce (kniha, ⇄, ≡) bez textu u 1280 px (jen první má `.tool-label`, phase6.css ř.41). Oprava: titulky vždy, nebo popisky od 900 px; ⇄ (porovnání) je nesrozumitelné bez textu.
18. Heuristika 9 (chyby): načtení české slovníkové mapy má `.catch(()=>{})` (`App.tsx` ř.54), selhání je tiché. Oprava: toast "Překlad se nepodařilo načíst, zobrazuji angličtinu".
19. Chyby v konzoli: žádné. Horizontální scroll: žádný (390 i 640 px).

## Souhrn priorit
Nejdřív 1, 2, 3, 4, 5 (blokující pro klávesnici/čtečku a 200% zvětšení), potom 6-9, 15-16.

## mobile
# UX audit atlasu – mobil (390x844, 844x390), první návštěva
Testováno Playwrightem (chromium, touch, cs-CZ). Screenshoty: /tmp/ux/mobile/*.png

## KRITICKÉ
1. Landscape 844x390: mapa má výšku ~3 px (.maps). Hlavička, role, legenda a časová osa zabírají celou výšku; mapa je nepoužitelná, panáček i bottom sheet nejdou ovládat. Oprava: @media (orientation:landscape) and (max-height:500px) v phase6.css: skrýt .banner a .legend (do tlačítka), role/panáčka přesunout do panelu, časovou osu sbalit na jeden řádek, .maps min-height:60dvh. Komponenty: App.tsx (.chart-head, .banner), Timeline, Legend, phase6.css.
2. Neplatný hash (#p=zzz&y=abc) = navždy "Načítám atlas…" bez chyby (App.tsx: `!perspective` vrací loading splash). Oprava: při neznámém perspectiveId spadnout na DEFAULT_STATE/řeckou perspektivu + toast "Odkaz jsme opravili"; rozlišit loading × chyba. Komponenty: App.tsx, urlstate.ts decodeState.
3. Chyba sítě: zobrazí se holé "TypeError: Failed to fetch" v angličtině, bez tlačítka Zkusit znovu; pomalá síť (50 kB/s) = prázdná obrazovka s textem bez indikátoru průběhu. Oprava: splash s kroužkem, textem "Načítání dat atlasu…, při pomalém spojení to může chvíli trvat", po 8 s hláška; u chyby lidská věta + tlačítko "Zkusit znovu" (reload loadAll), technický detail sbalit. Komponenty: App.tsx splash, data.ts.

## VYSOKÉ
4. Mapa zabírá jen ~36 % výšky (300 z 844 px): záhlaví + banner + 3 řádky ovladačů (Role select, Panáček, ikony) + legenda + časová osa. Hodnota (mapa) je pod "ohybem". Oprava: Role skrýt do panelu panáčka (zobrazit až po umístění), banner zkrátit na jednořádkový odkaz "Pracovní data ⓘ", legendu defaultně sbalenou na mobilu (chip "Legenda"). Komponenty: App.tsx figure-bar, chart-head, Legend.tsx.
5. Úvodní karta "Kam až na sever dohlédl řecký svět?" překrývá tlačítka ◫ ⇄ ≣ (oříznutá, nelze kliknout), dokud se nezavře; po zavření zmizí a už se nevrátí (localStorage wtte-intro). Chybí skutečný úvod: co je atlas, co dělá posuvník, co je panáček. Oprava: 3krokový onboarding (1 věta hodnoty "Podívej se na svět očima starých Řeků" -> posuvník času -> klepni na místo/panáčka), umístit pod ovladače, ne přes ně; "Jak číst atlas" (panel help) vystavit jako "?" v hlavičce, dnes je schované v ☰ > Jak číst atlas. Komponenty: App.tsx aside.question, phase6.css .question (top:160px natvrdo).
6. Panáček: tooltip "Klikni na mapu a položíš panáčka; přetažením ho přesuneš." překrývá ikony a je to desktopový slovník (klikni/přetažením) – na dotyku "Klepni". Panáček se vykresluje jen ~14 px bodem; po umístění se karta s lokalitou otevře přes mapu a zakrývá ji (kromě legendy). Oprava: dotykové texty, větší marker (min 28 px) s oknem pro tap 44 px, karta jako kompaktní spodní lišta s tlačítkem Odebrat. Komponenty: World.tsx/MapView.tsx figure, FigurePanel.tsx, l10n klíče fg*.
7. Bottom sheet (.dossier/.folio): otevře se na ~53 % výšky a překryje ovladač času i tlačítko panáčka; žádné držadlo (drag handle), žádné stavy peek/half/full, jen ×; mapa pod sheetem nelze posouvat/vybraný bod není vidět (sheet zakrývá spodní polovinu a Thule je v horní, ale po výběru bodu dole by byl skrytý). Oprava: přidat drag handle + 3 snap výšky (peek 96 px / 45 % / 90 %), po výběru panoramovat mapu tak, aby vybraný bod byl v horní viditelné části, swipe-down = zavřít. Komponenty: InfoPanel.tsx, phase6.css .dossier, App.tsx closeInfo.
8. Dotykové cíle pod 44 px: tlačítka ◫ ⇄ ≣ 40x36, přehrát/další 40x36, "Legenda" 27 px, "Rejstřík" 24 px, "Časová osa" 27 px, značky událostí na ose 13x13 px (35+ kusů, nahuštěné, bez popisků = nezačínající uživatel nepozná, že jsou klikací), odkaz "Prozkoumat zprávu" 19 px. Oprava: min 44x44 (padding/::after hit area), události seskupit do clusterů, aktivní událost zobrazit popiskem nad osou. Komponenty: Timeline.tsx, Legend.tsx, phase6.css.

## STŘEDNÍ
9. Ikony bez textu (◫ = vrstvy, ⇄ = porovnat, ≣ = rejstřík/přehled) – nepochopitelné poprvé, aria-label je, ale vizuální popisek ne. Oprava: pod ikonu 10px popisek nebo první spuštění tooltip. Komponenty: App.tsx head-tools.
10. Nastavení jazyka je schované 2 kroky hluboko (☰ > select Jazyk); automatický výběr podle navigator.language je dobrý, ale přepínač je jen v ☰. Motiv (☼/☾) je v hlavičce a funguje, uloží se; ikona ukazuje cílový stav, aria "Vzhled: Světlý" zbytečně nejednoznačné. Oprava: chip CS/EN vedle motivu; aria-label "Přepnout na světlý motiv". Komponenty: App.tsx utility, SettingsPanel (panel==='settings').
11. Smíšený jazyk v češtině: "V tomto roce není modelováno / Starověké Řecko (řecky mluvící svět) is only modelled for 800 př. n. l. – 30 př. n. l." (resA.reason anglicky), "Datový komentář · anglicky", Thule/Palibothra v transliteraci, "Role" label. Oprava: lokalizovat reason v resolve.ts přes t(); názvy míst z names.ts.
12. Prázdný stav mimo období (rok 3000): informativní, s tlačítkem "Přejít na 440 př. n. l." (dobré), ale ovladače mapy jsou zašedlé a časová osa nechává slider na kraji bez vysvětlení, "Rejstřík (0)" matoucí. Oprava: při prázdném stavu skrýt mapové nástroje; nabídnout 2 tlačítka (nejbližší rok / jiná perspektiva). Komponenty: App.tsx .empty-state.
13. Panely (Perspektivy, Čas a doklady, Nástroje) jsou celoobrazovkové modály s ×, ale bez swipe-dolů; Perspektivy mají dlouhý seznam bez rychlého skoku. Escape funguje jen na klávesnici. Oprava: sdílený BottomSheet s drag handle + zpětné gesto/hash (Back zavře panel – dnes popstate jen mění stav). Komponenty: App.tsx panel render.

## NÍZKÉ / DOBŘE
- Světlý motiv i tmavý čitelný, bez horizontálního scrollu (390/390), žádné chyby v konzoli, načtení ~0,7 s lokálně.
- Mapa přehled/detail/globe přepínače (Přehledová mapa, Detail, 3D glóbus) jsou přes legendu a překrývají nápis "Referenční geometrie" (screenshot 02) – posunout o řádek výš nebo do ⛶ menu.
- Banner "Pracovní verze dat" trvale zabírá 2 řádky; po prvním zavření by měl zmizet (křížek).
- Deep link a Back tlačítko fungují (hash stav), sdílení odkazu je v ☰ – přidat ikonu Sdílet u karty místa.

## Opraveno v tomto PR
Chybová obrazovka s tlačítkem „Zkusit znovu“; neplatný odkaz už nezůstane na „Načítám“; území na mapě ovladatelná klávesnicí; úvodní karta se po 12 s sama zavře; dotykové cíle 44 px a větší plocha značek na ose; landscape telefon (mapa už není 3 px); min. 12 px u bannerů.

## Zbývá (nejčastěji opakované)
Bottom sheet se snap polohami a handle; skutečný úvod/„Jak číst atlas“ a viditelný přepínač jazyka; rok bez přípony jako n. l.; výchozí perspektiva podle roku; Compare na mobilu; tlačítka Citovat/Kopírovat odkaz; popisky ikon ◫ ⇄ ≣; zjednodušený text panáčka.

## Opraveno v navazujícím PR (chyby z natáčení + zbývající nálezy)

- Česká data: `historicalName` se teď překládá (např. „Chan (velitelství a království)“); „Si-an — Polovo Kenjanfu“; v kartě panáčka a v souhrnu porovnání se už nikdy neukáže interní id (`italy~coastal`), druh místa je česky.
- Porovnání: tlačítka ⇄ a „Vedle sebe“ měla text i pozadí ve stejné barvě (prázdný oranžový obdélník); souhrn je sbalený do jednoho řádku pod mapami a nezakrývá je; „Kopírovat odkaz“ a „Citovat“ i zde.
- Přehrávání: začíná prvním rokem s doklady a při přepnutí perspektivy panáčkem se rozsah nemění ani se rok nevrací zpět.
- Prázdná mapa v rozsahu perspektivy (Řecko 500 př. n. l., Chan před 100 př. n. l.): vysvětlení, tlačítko na první doložený rok a nabídka perspektiv, které v daném roce doklady mají. Totéž u roku mimo rozsah.
- Rok napsaný bez přípony = n. l.; přípony „př. n. l.“, „př. Kr.“, „n. l.“ se berou; přepínač př. n. l. / n. l. jsou dvě tlačítka; rok mimo rozsah perspektivy přepne perspektivu a řekne to.
- Mobil: spodní panel záznamu se třemi polohami (náhled / půl / plný, držadlo, tažení nebo klepnutí), karta panáčka sbalená v řádku pod mapou, legenda už nepřekrývá „Přehledová mapa / Detail“, Role se schová, dokud není panáček, banner kratší a zavíratelný.
- Skutečný úvod (věta o atlasu, 3 kroky, tlačítko „Vyzkoušet“), znovu otevřitelný přes „?“; přepínač CS/EN v hlavičce; popisky u ikon ◫ ⇄ ≣.
- Citace: tlačítko „Citovat“ zkopíruje větu s popisem, odkazem a datem přístupu (u záznamu a u porovnání).

Zůstává: seskupování událostí na ose, dvouúrovňové filtrování porovnání podle regionu, vzory v legendě, ověřené citace (data).
