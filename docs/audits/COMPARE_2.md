# Compare 2.0 – dva místní pozorovatelé

**Doporučení ke sloučení po zeleném CI.** Oba panáčci procházejí stejným výpočtem. Při shodných podmínkách dostanou stejnou množinu znalostí včetně vazeb na konkrétní místa. Nezávislé nastavení přenosu dovoluje na stejném místě zkoumat i dopad experimentálního modelu. Přenos zůstává volitelný.

Výchozí stav je `9133b1b` po PR #26. Kód a testy jsou v `03e6c7e`. Historická tvrzení, prameny, časová okna, role, prahy a pravidla odvozování zůstaly beze změny. Geometrie ovlivňuje výběr pozorovatele a ořez oblastí, takže některé dřívější výsledky u pobřeží se mohou změnit.

![Římský obchodník a chanský úředník v roce 100, dvě přesné polohy na desktopu](compare-2/observers-pair-en-dark.jpg)

## Jak porovnání vyzkoušet

1. V atlasu zvol **Porovnat**. Ikonou panáčka s písmenem A nebo B zapneš umístění do příslušné mapy. Panáčka můžeš přetáhnout. Tlačítka **A** a **B** u názvů otevřou nastavení včetně přesných souřadnic.
2. Zkopíruj A do B pro jednorázovou shodu. Pro trvalé propojení vyber jednotlivé parametry. Při zapnutí se převezme hodnota z otevřené strany, další změny fungují oběma směry. Spodní časová osa řídí A a při propojení také B.
3. Zvol u B jinou roli, změň přístup ke zprávám nebo zapni experiment. V souhrnu otevři konkrétní položku a přepínej její doklady mezi A a B. Při prohození zůstane otevřený záznam u příslušného pozorovatele.
4. **Kopírovat odkaz** uloží obě polohy v plné přesnosti a [nastavení porovnání](../ARCHITECTURE.md#comparison-state). Text nad mapou polohu zkracuje. Jazyk, motiv a aktuální přiblížení jsou mimo sdílený stav.

<p>
  <img src="compare-2/observers-pair-cs-light.jpg" width="270" alt="Dvě mapy nad sebou na mobilu">
  <img src="compare-2/observers-edit-cs-light.jpg" width="270" alt="Nastavení strany B s prohozením a kopírováním">
  <img src="compare-2/observers-coast-cs-dark.jpg" width="270" alt="Korejský poloostrov a blízký bod na vodě bez pozorovatele v režimu SVG">
</p>

Snímky pocházejí z produkčního sestavení v Chromiu. Při pořízení byl informační proužek zavřený. Mapy mají společnou kameru. V překryvu se značky na shodných souřadnicích překrývají, takže pro změnu jednoho bodu použij jeho tlačítko nebo dvě mapy.

## Případy kontrolované na skutečných datech

| Pokus | Výsledek |
|---|---|
| Řím a Luo-jang, rok 100 | Obě strany pracují s přesným bodem. Přetažení B nezměnilo A. |
| Hispaniola, rok 1494 | Starý odkaz na region Taínů bez polohy u B vynechá místní zprávu o Iberii. Po umístění obou panáčků na stejný bod se shodují celé výsledky. |
| Bangkok, rok 1834 | Při stejných souřadnicích a roli úředníka přidá experimentální model hypotézu o uchování zprávy o středoatlantické oblasti USA. Změna role na běžného obyvatele, omezený přístup nebo pouze doložené znalosti tento odhad odstraní. |
| Tenochtitlán, roky 1500 a 1530 | Model vybere na stejném místě dvě různá společenství. Neplatná ruční volba se zruší. |
| Havaj, roky 999 a 1000 | Starší bod zůstane bez pozorovatele. Druhý získá místní perspektivu podle prahu osídlení v datech. |
| 180° a −180° na 67° s. š. | Shodná historie osídlení i výsledky. Na 17° j. š. oba zápisy zůstanou v oceánu. |

## Pobřeží a meze přesnosti

[Původní audit](PR24_INDEPENDENT_AUDIT.md) a [historická revize](PR24_HISTORICAL_REVISION.md) vedly ke kontrole vstupu do modelu. Zjednodušený obrys Natural Earth v měřítku 1 ∶ 50 milionům vynechával části souše. Plošná záměna za nově zjednodušenou geometrii 1 ∶ 10 milionům v prvním pokusu narušila devět kontrol včetně Mombasy, Adenu a Nome. Také bylo nutné vyřadit umělý prvek Null Island v bodě 0°, 0°.

[Generátor](../../scripts/refine_islands.py) nyní nahrazuje celé pobřeží v 18 vymezených oblastech včetně zálivů, ústí a ostrovů. Používá ověřený soubor 1 ∶ 10 milionům, toleranci zjednodušení 0,001° a exportní mřížku 0,0001°. Stejná maska slouží vykreslení, ořezu i výběru. Opakované sestavení z referenčních souborů se Shapely 2.2.0 dalo bajtově totožný výsledek.

- Z 209 bodových prvků leželo mimo samotnou masku 45, nyní 29. Na souš přešlo 17 bodů včetně Síráfu, Benátek, Konstantinopole a ostrovů Pcheng-chu. Body zahrnují i mořské objekty. Počty proto nelze převést na procento historické přesnosti.
- **Byblos** přešel opačným směrem. Model nabízí ruční přesun o 1 km. V porovnání se nabídka zobrazí jen do 8 km, s cílem a vzdáleností. Lze ji odmítnout nebo vrátit v otevřeném editoru. Původní samostatná mapa zachovává i vzdálenější ruční návrhy.
- Ve 24 dříve zveřejněných případech PR #24 změnily stav jen D10 a R2 v Čemulpchu roku 1882. Oba mají nyní pozorovatele na 126,66° v. d., 37,48° s. š. Ani jeden nezískal žádnou ze tří hledaných oblastí USA. Historické skóre původního auditu zůstává uzavřené.
- Rotterdam na 4,48° v. d., 51,92° s. š. leží na souši, avšak pro rok 1882 postrádá pokrytí v modelu. Zůstává bez pozorovatele. Dnešní pobřeží nevystihuje dávné delty, přístavy ani změny hladin. Starší kruhové masky některých malých ostrovů jsou dál přibližné.

## Ověření

| Kontrola | Výsledek |
|---|---|
| `npm run check` | 0 chyb validace, 5 dosavadních upozornění, 906/906 testů ve 36 souborech, TypeScript a produkční build prošly. |
| Playwright, Chromium 158 | Hlavní skript 177/177 po opravě načítání neslučitelné ruční volby. Dalších devět skriptů prošlo včetně 73 směrů kontaktů, 86 zastávek a deseti historických předloh. |
| [Nový scénář](../../tests/e2e/observers.mjs) | WebGL a záložní SVG, desktop 1366 × 768, mobil 390 × 844, čeština i angličtina, oba motivy, přetažení, kopie, výměna, propojení, URL, návrat z vody a axe bez závažných či kritických nálezů v editoru. |
| Rozvržení se dvěma pramennými pohledy a proužkem | Mapy zabraly 69,2 % obrazovky na 1366 × 768, 61,0 % na 390 × 844 a 48,6 % na 320 × 640. Na nejmenším displeji zůstává málo prostoru. Pomůže režim celé mapy. |
| Výzkumná fronta a přehled | Opakovaná generace beze změn. 658 tvrzení prošlo kontrolou pasáže, 24 čeká na tuto kontrolu. |

Lokálně byly skripty spuštěny po skupinách. Po přesunu kontroly neslučitelných odkazů do načítání pohledu znovu prošel kompletní `check` i scénář obou pozorovatelů včetně tohoto odkazu. Testy používají emulaci mobilní obrazovky, nikoli fyzický telefon. Pro opakování na čistém checkoutu použij `npm ci`, `npm run check`, `npm run e2e:install` a `npm run e2e`. [Geometrickou kontrolu](../../scripts/knowledge/coast.mjs) spustí `node scripts/knowledge/coast.mjs 9133b1b` v repozitáři s výchozím commitem.
