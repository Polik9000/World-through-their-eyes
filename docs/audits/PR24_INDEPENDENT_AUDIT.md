# Nezávislý audit inferenčního enginu v PR #24

> Historický stav do `e247842`. Původní verdikt a měření zůstávají níže. Následuje [revize s novou uzavřenou sadou, výsledky a rozhodnutím o betě](PR24_HISTORICAL_REVISION.md).

27. prosince 2026 · [PR #24](https://github.com/Polik9000/World-through-their-eyes/pull/24) · [tabulky experimentů](knowledge-model/PR24_RESULTS.md) · [metodika](../KNOWLEDGE_DIFFUSION.md#česky)

**Verdikt NO MERGE.** Opravený model lépe zachází s pořadím zpráv, s koncem silného odhadu a s nejistotou. V datech, která jeho autoři znali, obnoví při skrytí tvrzení o 24 regionálních případů víc než main. Na oddělených dokladech ovšem zůstává na 4 z 12 a ani jednou nezachytí cílový region u sedmi diplomatických kontaktů. Jedna ze čtyř shod navíc vzniká přes antický popis Galie. Pro vydání jako historicky přesnější náhrady dosavadní rekonstrukce zatím chybí podklad.

Audit hodnotí zdrojový kód, data, konkrétní prameny a chování aplikace. Jde o nezávislou AI kontrolu vůči vývoji v PR #24. Historik neautentizoval všechna díla ani každý pár oblastí. Termín „pravděpodobné“ je kategorie atlasu bez číselné kalibrace.

## Co se porovnávalo

- **main** je `d7ff63e` po [#23](https://github.com/Polik9000/World-through-their-eyes/pull/23) a sloučeném [#25](https://github.com/Polik9000/World-through-their-eyes/pull/25). Původní PR #24 v `a410e3c` měl vůči `e780b7f` 14 commitů a 69 změněných souborů. Poslední změny v samotném enginu jsou v `c361996`. Integraci obsahují `bd7096a` a `b3407e2`. Ve sporu v licenčních záznamech zůstaly obě části.
- **Opravená větev** používá stejné historické vstupy z mainu. Pro srovnání verzí sdílejí všechny tři stejný sestavený atlas, osídlení a geometrii po #25. Každá používá svůj algoritmus včetně vlastních doplňkových tabulek. Výsledek proto měří účinek celého balíku změn. Samotný přínos algoritmu z něj nelze izolovat.
- [Původní vývojová zpráva](KNOWLEDGE_MODEL_REPORT.md) a popis při otevření PR jsou záznamy staršího stavu. Před #25 jsem reprodukoval výsledky 94 a 190 shod ze 190 a 129 a 171 z 274 tehdejších skrytých případů. Autoři po prvním měření doplnili vazby podle nezachycených případů. Tyto výsledky nelze vydávat za nezávislou validaci.

| Měření na datech po #25 | main | Původní #24 | Po opravách |
|---|---:|---:|---:|
| Shoda s původním vývojovým očekáváním včetně síly z 190 | 94 | 189 | 160 |
| Kladné skryté regionální případy z 221 | 108 (48,9 %) | 132 (59,7 %) | 132 (59,7 %) |
| Z nich označené za pravděpodobné | 69 | 46 | 35 |
| Zobrazení proti výslovnému zápornému dokladu ze 4 | 0 | 0 | 0 |
| Nové externí doklady, zachycený region z 12 | 4 | 4 | 4 |
| Nové časové kontroly bez předčasného zobrazení ze 3 | 3 | 3 | 3 |

**Vývojové případy.** Původní vstupy a cílové stupně zůstaly v [CASES](../../tests/fixtures/history-cases.ts). Z 30 odchylek připadá 13 na přímé obchodní vazby, 3 na paměť, 4 na záznamy a 10 na moderní období. Například samotný nález cizího zboží nestačí pro silný odhad, politický přechod ve Filadelfii nezesiluje korespondenci a zpřísnění u Chang-čou platí i pro čtenáře Marka Pola. Funkční testy používají zvlášť přiznané úpravy `releaseCases`, včetně rozdělení víceletých otázek. Jejich splnění nedokazuje historickou správnost. Záporné případy testují meze atlasu. Z absence na mapě nelze vyvodit neznalost.

**Skrytá tvrzení.** [Skript](../../scripts/knowledge/compare.mjs) vybírá přímé, pasáží podpořené nebo odborně prověřené, lokalizovatelné skupinové doklady v době trvání společnosti, mimo domácí region. Slučuje shodné otázky podle zóny, roku, typu a regionů. Skryje celou tabulku tvrzení v indexu. Stačí nejlepší výsledek z přípustných rolí a zásah místa nebo regionu. Modelu zůstávají předem připravené sítě, seznamy míst u některých děl i další data ze stejných pramenů. Jde o příznivou zkoušku pokrytí. Čtyři záporné případy nestačí k určení četnosti falešných zásahů.

## Oddělená historická validace

[Soupis otázek, souřadnic, let, rolí, cílových oblastí a pramenů](../../tests/validation/external.mjs) byl uložen v [eae17a1](https://github.com/Polik9000/World-through-their-eyes/commit/eae17a1c5f68549a4e8374e7bf9f70a1df990c69) před měřením. Tyto konkrétní doklady nebyly součástí vývojové sady a podle výsledků se nedoplňovaly nové vazby ani neladily prahy. Soubor neimportuje engine. [Vyhodnocení](../../scripts/knowledge/external.mjs) nevyžaduje konkrétní sílu ani mechanismus. Počítá zmínku o cíli nebo přijatelném zástupném regionu, vyřazuje doloženou neznalost, legendy a omyly. U více let musí uspět všechny a počítají se jednou.

| Případ | Pramen a co skutečně dokládá | Výsledek opravené větve |
|---|---|---|
| T1 | [Alexandrie, 1056 nebo 1061](https://geniza.princeton.edu/en/documents/2554/), jedna obchodní zpráva o sicilské plavbě | V obou letech pouze širší Itálie, hypotéza |
| T2 | [Aden, 1147](https://geniza.princeton.edu/en/documents/4738/), dopis do jihozápadní Indie | Jižní Indie, hypotéza |
| T3 | [Palermo, zhruba polovina 11. století](https://geniza.princeton.edu/en/documents/5926/), zboží z Egypta | Egypt, hypotéza |
| C1 | [Fustát, 1212](https://genizahfragments.lib.cam.ac.uk/2021/06/18/refugee-week-2021-french-refugees-flee-to-egypt/), dopis kantorovi o uprchlících z Francie | Galie u Ptolemaia. Shoda území, odlišný pramen, doba i sdělení |
| D1 a D2 | Versailles přijímá poselstva [Siamu 1686](https://en.chateauversailles.fr/discover/history/key-dates/reception-ambassador-siam-1686) a [Persie 1715](https://en.chateauversailles.fr/discover/history/key-dates/reception-ambassadors-persia-1715) | Ani jedna cílová oblast |
| D3 až D5 | Smlouvy s USA v [Marrákeši 1786](https://history.state.gov/countries/morocco), [Bangkoku 1833 a 1836](https://history.state.gov/countries/thailand) a [Kanagawě 1854](https://history.state.gov/countries/japan) | Žádná z vybraných oblastí USA |
| D6 a R1 | [Washington, japonská mise v roce 1860 a její připomínka roku 1960](https://www.govinfo.gov/content/pkg/STATUTE-74/pdf/STATUTE-74-PgC61.pdf#page=3) | Japonsko chybí v obou letech. Společný pramen, závislé případy |
| D7 | [Londýn, 1824](https://manoa.hawaii.edu/nhss/2019/07/18/aloha-%CA%BBino-%CA%BBoukou-la-1-i-europa/), návštěva havajského královského páru | Havaj chybí |
| N1 až N3 | Okolí Amsterdamu 1641 před [doloženým nizozemským kontaktem na Novém Zélandu](https://nzhistory.govt.nz/page/first-contact-between-maori-and-europeans), východně od Rotterdamu 1605 před [plavbou k severní Austrálii](https://www.nma.gov.au/defining-moments/resources/janszoon-maps-northern-australian-coast), Filadelfie 1807 před [pozorováními Antarktidy](https://www.antarctica.gov.au/about-antarctica/history/exploration-and-expeditions/australasian-antarctic-expedition/home-of-the-blizzard-book/appendix3/) | Všechny tři bez předčasného signálu. Domnělá jižní země se nepočítá |

Tato malá sonda má záměrně mnoho diplomatických případů. Účastník jednání, pisatel či adresát je užší skupina než role v atlasu. Kantor zastupuje vzdělaného příjemce a úředník dvorské prostředí. Cílem je najít stopu na regionální úrovni, takže obecné povědomí o světadílu nestačí. Model se často zdrží odpovědi. Ani shoda, ani mezera neříká, co věděl průměrný obyvatel. **4/12 není procentuální přesnost atlasu.** Případy nepokrývají přímo účinek školní docházky a neposkytují nezávislou kalibraci doby paměti. Při dalším vývoji už půjde o známou sadu.

## Síť, čas a směr

[Graf](../../src/lib/knowledge/graph.ts) pro rok t vyžaduje průnik trvání sítě, členství obou stran, konkrétního úseku a souvislého osídlení. Při výchozím nastavení musí být první spojení aktivní v t a prostředník musel získat zprávu v rozmezí t−30 až t−1. Rok nula se na historické ose nevyskytuje. Druhý prostředník už výsledek nedá. Časové pořadí vyjadřuje možnost přenosu. Doba plavby ani skutečná frekvence výměny se neměří.

Původní graf automaticky otáčel spojení a po začátku osídlení předpokládal trvalou kontinuitu. Oprava respektuje výslovný směr od pozorovatele k předmětu jeho znalosti, omezení původu a přestávky v osídlení. Chybu s přestávkou reprodukuje umělý případ. V dodaných intervalech jsem takový výpadek nezjistil. Validace odmítá chybějící směr, překryvy stejného směru, prázdný časový průnik a označení kontaktu za doložený bez zdroje. Vysvětlení čerpá z konkrétních použitých spojení včetně dřívějšího kontaktu prostředníka.

### Míra opory v datech

- [18 sítí a 200 úseků](../../data/knowledge/legs.json). V 194 případech zůstává obousměrnost explicitním modelovým předpokladem. Vlastní pramen má 22 úseků, alespoň jednu vlastní časovou mez 39, obojí 21. Všech 24 úseků Hedvábné stezky přebírá datování bez samostatné citace k páru oblastí. Z celkem 164 položek doplňkové [bibliografie](../../data/knowledge/sources.json) je 60 odkazů na Wikipedii. Počty odkazů neměří kvalitu pasáží.
- Při kontrole 95 míst, 11 předmoderních let a pěti rolí v meziverzi `8dc7956` mělo 1 122 z 1 160 pravděpodobných síťových vysvětlení pouze obecný nebo žádný odkaz ke konkrétnímu spojení. Proto síť bez vlastního pramene pro každý krok, včetně přístupu přes sousedství, nyní dovoluje nejvýše hypotézu. Nezávislé místní vysvětlení může být silnější. Průchod přes prostředníka nepovýší hypotézu.
- Po opravě bylo vybráno **5 401** síťových vysvětlení s alespoň jedním zadaným úsekem. U 5 148 chyběl odkaz k některému úseku a u 5 048 ke všem. Ze **24 pravděpodobných** nemělo tento nedostatek **žádné**. Jde o výskyty v situacích, nikoli unikátní historické události. Změna je výsledkem přísnějšího pravidla a výběru jiných vysvětlení. 1 122 chybějících dokladů tím nepřibylo. Existence citace sama neověří dobu trvání ani oba směry.

| Příklad | Rozhodnutí a důvod |
|---|---|
| Egypt a Punt | [Breasted, II, §§ 246–295](https://etana.org/sites/default/files/coretexts/14897.pdf#page=131) popisuje egyptskou expedici a připomíná starší kontakt. Dřívější prodloužení až do novověku nemá oporu. Jen egyptský směr, hrubá mez 2500 až 1100 př. n. l., hypotéza. Přesná poloha Puntu i souvislost mezi výpravami zůstávají sporné. |
| Egypt a jižní Asie | Strabón a Periplus se používají pro pohled z Egypta k Indu a jižní Indii. Automatické převrácení pohledu bylo odstraněno. Období 30 př. n. l. až 550 n. l. zůstává redakční aproximací. |
| Mezopotámie a jižní Čína | [Ferrand, kniha I, s. 38–43 a pozdější kniha II](https://www.gutenberg.org/files/66430/66430-h/66430-h.htm) rozlišuje irácké kupce v Chánfú, překládku v Síráfu a pozdější zprávu o narušení plaveb. Znalost v Mezopotámii pouze hypoteticky od 851 místo 750. Konec 878 je pracovní mez. Zpráva o obléhání není svědectvím z roku 851. |
| Kilwa, Sofala a Velké Zimbabwe | [Ibn Battúta](https://sourcebooks.web.fordham.edu/source/1354-ibnbattuta.asp) zaznamenal sdělení obchodníka o Sofale. Příslušná námořní vazba je od přibližného roku návštěvy 1331 jednosměrná. [Nálezy mincí](https://whc.unesco.org/en/list/364/) podporují směnu. Samostatná síť zlata a slonoviny připouští jen hypotézu o vzájemném povědomí. |
| Sidžilmása a Sahel | Tentýž cestopis dokládá jednu karavanu v roce 1352. Prodloužení na staletí od 750 a opačný směr mají jen sílu hypotézy. |
| Japonsko, Vietnam a Filipíny | [Japonský národní archiv](https://www.archives.go.jp/event/jp_vn45/english/ch02.html) odlišuje zavedení licencí v roce 1604, zákaz plaveb v roce 1635 a další pobyt Japonců. Písemné styky s Vietnamem podporují oba směry. U Filipín se z daného pramene vyvozuje jen japonský pohled. Rok 1604 neurčuje první setkání. |

## Uchování, ztráta a přechody mezi společnostmi

**30 a 80 let.** [Assmann, s. 112–113](https://usosapps.uw.edu.pl/apps/f/sbd8Dtsp/Assmann_Communicative_and_cultural_memory_2008.pdf) popisuje horizont několika generací. Neurčuje přesný okamžik, kdy námořník, běžný obyvatel nebo úřad ztratí povědomí o místě. [Papežský list o Grónsku, s. 73–74](https://www.gutenberg.org/files/18571/18571-h/18571-h.htm) svědčí o institucionální znalosti. [Sernigiho zpráva z roku 1499, oddíl o návštěvnících Kalikatu a poznámka 340](https://www.gutenberg.org/files/46440/46440-h/46440-h.htm) neurčuje s jistotou jejich původ. Od roku 1433 navíc uplynulo 66 let. Ani jeden doklad nekalibruje hranici 80 let.

Doplňkové čtení mimo bodovanou sadu ukazuje důvod k opatrnosti. [Hanham s odkazem na McNaba, s. 540](https://ir.canterbury.ac.nz/bitstream/handle/10092/6837/hanham_thesis.pdf#page=45) uvádí pozorování lidí v Bay of Islands roku 1821 dost starých na to, aby si mohli pamatovat Cookovu návštěvu před více než 50 lety. Jde o možnou délku života svědků. Neprokazuje, že znali polohu Británie. [USGS, záznam z Neah Bay z roku 1864](https://pubs.usgs.gov/pp/pp1707/pp1707_part1.pdf#page=6) popisuje tradici o zaplavení pobřeží. Samotné vyprávění nedovoluje jednoznačně určit původní událost. Přiřazení k roku 1700 by z něj bez dalšího důkazu vyrobilo zdánlivě přesnou dobu přenosu.

Model ponechává silnou znalost nejvýše 30 let ve stejné síle, do 80 let jen jako hypotézu. Původní hypotéza končí po 30 letech. Běžnému obyvateli Kalikatu tedy model po roce 1433 dovolí možnou zprávu do roku 1463 včetně. V roce 1464 skončí odhad. Žádný pramen tím nedokládá zapomenutí v konkrétním roce. [Paměť](../../src/lib/knowledge/memory.ts) se sama neobnovuje. Individuální zážitek, informace nepřístupná dané roli ani pouhý lokátor už nezakládají kolektivní předávání.

**100 let.** V [53 dílech a tradicích](../../data/knowledge/carriers.json) je 79 modelovaných exemplářů či způsobů předávání a 250 datovaných událostí. U 52 existuje mezera přes století. Dochování mladšího opisu nedokazuje trvalou dostupnost čtenářům. [Výpočet přístupu](../../src/lib/knowledge/records.ts) v takové mezeře po 100 letech sníží odhad nejvýše na hypotézu do další stopy. Po poslední stopě trvá hypotéza nejvýše století. Ukončený přístup nelze automaticky obnovit překladem z již nedostupné předlohy. Kontrola zakazuje cyklické rodokmeny opisů. U mapy, archivu, obřadu i ústní tradice zůstává společný limit redakční volbou.

**Nástupnictví a migrace.** [107 vazeb mezi společnostmi](../../data/knowledge/lineages.json) má jen tři samostatně citované přechody. Geometrický překryv, změna státní moci, samotné `successorOf`, přechod přes obecný region, smíšená návaznost ani řetězec s necitovaným článkem už nezakládají pravděpodobnou zděděnou znalost. Začlenění města vyžaduje výslovnou vazbu `part_of`. Převzatý širší okruh čtenářů může dát pouze hypotézu. Spojení přes mezeru do 60 let nesmí přeskočit další pojmenovanou společnost. Ani tato mez není empiricky stanovena.

Přistěhovalci mohou znát svou domovinu, automaticky nepřebírají paměť dřívější skupiny. Modelovaný konec přenosu neprokazuje vysídlení. Zóny severských osadníků a Inuitů se v Grónsku časově překrývají. Totéž místo tak nemusí mít jedinou souvislou komunitu. Zobecnění mezi Tibetem a Sungy je nejisté. Po pádu chalífátu roku 1258 se v Bagdádu neobnovují profesní zprávy datované jen k roku 851. V roce 1270 může pro učence připadat v úvahu oddělená čtenářská tradice.

## Moderní statistiky a licence

Ve starém [schooling.ts](https://github.com/Polik9000/World-through-their-eyes/blob/a410e3c/src/lib/knowledge/schooling.ts) mohla odlehlá větev vyhodnotit silný odhad dříve než omezení pro vypůjčené nebo chybějící údaje. Vada je reprodukovatelná na umělém vstupu. U běžných obyvatel ve skutečném původním výběru jsem našel **0** prvních pravděpodobných odhadů odlehlých oblastí s těmito příznaky. Skutečný rozsah chyby proto nelze zaměňovat za počet ohrožených řádků. U 114 starých regionálních řádků byl vstup starší než deset let už na začátku desetiletí.

První překročení hranice se dříve uchovávalo přes `??=`. Ani pokles nebo pozdější mezera je nemusely odvolat. Nezávislý konec jiného kontaktu navíc mohl znovu vytvořit statistickou paměť. [Nové vyhodnocení](../../src/lib/knowledge/schooling.ts) vybírá jediné příslušné desetiletí. [Regrese](../../tests/unit/knowledge-schooling.test.ts) kontrolují pokles, mezeru, návrat, hranice, všech pět rolí, rozšířený přístup i souběh s jiným kontaktem. Dílčí oblast, chybějící země, vypůjčení, neúplné školství a samotná gramotnost mají společný strop hypotézy.

- Pro původní Barro–Lee, přijímače CHAT a sovětskou kompilaci z roku 1971 se nepodařilo doložit dostatečné oprávnění k dalšímu šíření. Smíšená řada gramotnosti měla odlišné podmínky a sovětská věková skupina 9–49 není srovnatelná s 15+. U školství se mísily projekce s retrospektivními odhady. Jde o důvod k výměně zdrojů, nikoli o právní závěr o porušení licence.
- Vydávaný strom už neobsahuje původní národní tabulky ani z nich vypočtené rozsahy. [Registr licencí, odkazy na metadata a kontrolní součty](../LICENSING.md#regional-statistics-in-the-release-tree) dokládá výběr pod CC BY 4.0. Školství čerpá ze šesti skupin WIC v3.2 přes OWID, bez dětí do 15 let a projekcí po roce 2020. Gramotnost pochází z UIS přes indikátor WDI SE.ADT.LITR.ZS. Národní výřez má 1 101 řádků, 1 092 údajů o vzdělání a 351 o gramotnosti. Odkazy jsou také v aplikaci. Číselný rozhlas zůstává jen jako syntetická zkouška pravidla.
- **Historie Git stále obsahuje původní soubory.** Nepoužívat staré revize jako distribuční balíček. Pokud bude později vydání schváleno, doporučuji převzít vyčištěný výsledný strom jedním souhrnným commitem. Tím se staré kopie z již zveřejněné větve neodstraní. Historii jsem nepřepisoval.
- [Regionální metoda](../MODERN.md#česky) má 747 řádků, z toho 29 s některou chybějící zemí a 8 s příznakem neúplného školství. 13 oblastí má omezenou reprezentativnost. V rozsahu pro Koreu je zahrnuta i KLDR. Pro Grónsko použitelná řada chybí. Stejná celostátní čísla nedokládají srovnatelnou dostupnost ve vnitrozemí Austrálie a na jihovýchodě. Minimum a maximum přes země a indikátory nejsou populační průměr.
- Pro hranici D se bere školství v D a poslední dostupná gramotnost z D−9 až D. Na konci intervalu D+9 tak může být tento vstup starý až 18 let. Roky 2021–2026 jsou omezenou extrapolací. Před 1950 statistická vrstva mlčí, fungují ostatní datované mechanismy. Společný práh pro různé světadíly ani role nebyl ověřen měřením geografických znalostí.

| Rok | Původně pravděpodobné / pouze možné / bez odhadu | Nyní pravděpodobné / pouze možné / bez odhadu |
|---|---:|---:|
| 1900 | 15 / 28 / 52 | 0 / 0 / 95 |
| 1950 | 43 / 36 / 16 | 35 / 48 / 12 |
| 2000 | 75 / 20 / 0 | 63 / 31 / 1 |
| 2026 | 86 / 9 / 0 | 74 / 20 / 1 |

Jednotkou je oblast pro běžného obyvatele. Tabulka izoluje statistickou složku. Výrazné omezení před rokem 1950 je skutečná ztráta pokrytí vyměněné řady.

## Citlivost a ztráty v čase

[Zkouška citlivosti](../../scripts/knowledge/sensitivity.mjs) mění vždy jeden parametr a porovnává přímo výstupy s výchozím během, včetně změn síly. V 153 místech pro pět rolí a 15 zvolených let zahrnuje 34 072 rekonstrukcí před rokem 1500, 23 837 v období 1500–1800 a 40 176 po roce 1800.

| Zásah | Pozorovaný dopad |
|---|---|
| 30 → 20 nebo 40 let svědectví | Změní 5, respektive 1 ze 190 vývojových případů. Malá celková změna skrývá ostrou hranici pro konkrétní místo. |
| 80 → 60 nebo 120 let paměti | Při zkrácení zmizí 0,7 % nejstarších odhadů. Při prodloužení přibude 0,5 % v období 1500–1800. Žádný ze 190 případů obě varianty nerozliší. |
| 100 → 50 nebo 200 let dostupnosti záznamu | V období po roce 1800 ubude 5,3 % nebo přibude 8,9 % odhadů. Dalších 0,8 % nebo 1,1 % změní sílu. |
| Nejvýše jeden úsek místo dvou | Úbytek 3,2 % před rokem 1500 a 1,5 % v období 1500–1800. Třetí úsek už při nynějším oslabování výsledek nemění. |

Největší praktický dopad má doba dostupnosti záznamu. Nízká citlivost součtu není dokladem správné hodnoty. Datum překladu, dostupnost konkrétní komunity a typ pramene jsou různá omezení.

Původní číslo „jen 54 náhlých ztrát“ vynechávalo 4 195 konců slabé paměti či záznamů a 6 konců v roce 1801. Počty srovnávaných kroků navíc byly rozdílné. Nová metrika bere sjednocení roků změn obou verzí, vždy porovná sousední roky s dostupným pozorovatelem a zahrne i tyto kategorie. Sleduje položky mapy. Při změně perspektivy nemusí jít o stejné obyvatele.

| 34 míst, pět rolí | main | Opravená větev |
|---|---:|---:|
| Kontrolované přechody | 15 961 | 15 961 |
| Přechody s aspoň jedním zmizením | 452 | 740 |
| Všechna zmizení položek | 3 907 | 4 329 |
| Z nich předtím doložené nebo pravděpodobné | 2 086 | 12 |
| Konce slabé paměti nebo záznamu mimo rok 1801 | 0 | 3 241 |
| Zmizení v roce 1801 | 759 | 0 |

Počet zmizení bezprostředně po silném odhadu nebo dokladu výrazně klesl. Celkem však mizí **o 422 položek více**. Část rozdílu vytváří už samotné přeřazení do hypotéz. Tento výsledek dokládá jiný způsob prezentace časového vývoje. Neurčuje, jak často skutečně docházelo k zapomenutí.

## Integrace historického auditu a režim Pouze doložené

- [Opravy z #25](HISTORICAL_INTEGRITY.md) zůstávají včetně změn 77 tvrzení v 16 perspektivách. Historická data mimo `data/knowledge`, kontroly v `scripts/lib/checks.mjs`, výzkumné skripty, fronta, [ověřovací přehled](VERIFICATION_REPORT.md) a pravidla pro ověření zůstávají shodné s mainem. V aplikaci přibylo vysvětlení rekonstrukcí. V obou jazycích zůstalo z každých 110 přidaných řádků lokalizace z #23 přímo 107. Zbývající tři nahradilo nové znění z #25. Všech 11 českých a 6 anglických řádků přidaných v #25 je zachováno.
- Z 682 tvrzení má 658 oporu v pasáži podle AI, z toho 29 má potvrzených všech šest kontrol. Dalších 24 má jen dohledanou pasáž. Odborná kontrola má počet 0. Ze 174 záznamů literatury má 77 ověřený lokátor, u 41 byla dohledána edice a 56 zůstává neověřených. Úrovně tvrzení a literatury se počítají zvlášť.
- Místní režim vyžaduje aktivní přímý doklad s oporou v pasáži nebo odbornou kontrolou pro příslušnou skupinu. Do přebíraného obsahu textů se nevrací ani znovuotevřená pasáž o Chang-čou. Prázdný záznam o dostupnosti díla Ibn Hawqala byl z modelu vyřazen bez změny samotných historických tvrzení. Katalog pramenů si ponechává i tvrzení s nižším ověřením a jejich označení.
- [Kontrola](../../scripts/knowledge/provenance.mjs) prošla všech 682 tvrzení. V roce dokladu mělo 261 vazbu na místní zónu. V 655 různých kombinacích zóny, roku a role bez přesného bodu se ukázalo 167 různých tvrzení. Mezi zobrazenými položkami nebyl žádný odhad, neaktivní záznam ani neověřená pasáž. Z 24 znovuotevřených bylo takto napojeno 10 a zobrazilo se 0. Zbylých 14 se tímto způsobem nedalo přímo vyzkoušet.
- Při porovnání 12 240 místních dotazů s bodem se lišily čtyři výsledky, všechny u severské Skandinávie. Oprava výpočtu vzdálenosti u datové hranice v `reach.ts` brání chybnému přiblížení arktické Ameriky a převzetí grónských záznamů. Zvláštní test pokrývá obě strany datové hranice.
- [Kontrola aktivace](../../scripts/research/expansion-activation.mjs) u původní skupiny 99 záznamů vykázala 4 lokálně doložené, 47 jen v rekonstrukci, 1 jen v kontextu, 43 bez vazby, 1 mimo interval a 3 nezachycené. U druhé skupiny 14 šlo ve stejném pořadí o 0, 4, 5, 0, 0 a 5. Záznam v databázi tedy sám o sobě nezaručuje dostupnost pro roli na mapě.


## Technické ověření

- Lokálně proběhlo `npm run check` na Node 24.24.0. Validace má 0 chyb a 5 varování. Jde o pět místních tvrzení na polygonech bez doloženého bodu, 29 moderních referenčních obrysů, devět schématických kruhů, nepoužitý prvek `azores-madeira` a necitovaný zdroj `dyer-2002`. Produkční sestavení a TypeScript prošly. Hlavní JS má 755,03 kB a 239,69 kB po gzip. Samostatný MapLibre má 1 056,45 a 285,58 kB. To nezahrnuje JSON atlasu a geometrii.
- **821 z 821 jednotkových testů** ve 33 souborech. Původní stav měl 757 testů. Část nárůstu tvoří rozdělení existujících otázek. Zahrnuty jsou i umělé sítě, časová osa, ztráty, přístup, validace, lokalizace, výpočet přes datovou hranici a důkazní režim. Při souběhu se srovnávacími výpočty překročil test nad 20 000 tvrzeními limit 1 500 ms (měřeno 1 974 ms). Bez souběžných experimentů prošla celá sada. Časový limit zůstal stejný.
- **Prohlížečové testy.** Na GitHubu prošlo v Chromiu všech sedm skriptů. Hlavní sada má 177/177 kontrol včetně galerie, příběhů, scénářů, přenosů, ověřovacích štítků a vyhledávání. Další pokryly přesun panáčka na mapě i glóbu, návrat, odkazy, nouzové zobrazení bez WebGL, srovnání A/B s různými roky, časovou osu, přístup ke zprávám, pět historických světonázorů, 86 zastávek pěti cest a 73 směrů kontaktů. Kontrola axe ve zkoušených pohledech nehlásila vážné či kritické problémy. Obrázky z Commons při testování zastupují místní soubory odpovídajících poměrů stran. Jeden místní běh překročil čas pro snímek glóbu v softwarovém vykreslení. Nezměnil jsem žádný testovací limit.
- **Mobilní kontrola navíc.** Chromium s dotykovou emulací, češtinou a bez WebGL, rozměry 320 × 660 a 390 × 844. U Kalikatu jsem otevřel celý panel pro roky 1440 a 1470, zkontroloval rok konce zdroje, zmizení odhadu v přísném režimu, tři odkazy na licence a údaje 658 a 682. V panelu ani stránce nebyl vodorovný přesah. Dlouhý název se v záhlaví úzkého panelu zkracuje. [Ukázka pro rok 1440](knowledge-model/calicut-cs-390-1440.png) a [vysvětlení pro rok 1470](knowledge-model/calicut-cs-320-1470.png). Fyzický telefon, Safari ani Firefox nebyly součástí tohoto měření.
- **Výkon.** Po zahřátí jsem ve [čtyřech střídavých kolech](../../scripts/knowledge/performance.mjs) měřil vždy 7 600 dotazů na každou verzi. Průměr na dotaz se zvýšil z **0,494 na 0,924 ms** (přibližně +87 %). 95. percentil se podle kola pohyboval mezi 1,05 a 1,58 ms na mainu a mezi 2,53 a 3,42 ms na větvi. Dřívější jednorázový běh při souběžné zátěži v tabulkách je pomalejší. Jde o čas výpočtu místního pozorovatele v Node, bez vykreslení mapy, načítání a hledání vysvětlení na časové ose. Z těchto čísel nelze vyvodit snímkovou frekvenci telefonu.
- Výřez otevřených dat odpovídá výsledným regionálním souborům. Výzkumná fronta a přehled ověření se reprodukují bez rozdílu. [GitHub Actions pro výsledný kód](https://github.com/Polik9000/World-through-their-eyes/actions/runs/52078836220) používají Node 22. Ověřil jsem i protokol úlohy včetně spuštění všech prohlížečových sad a kontroly reprodukovatelnosti. Čas načtení v úvodní kontrole činil 1 196 ms. Samostatné srovnávací experimenty v automatickém postupu zahrnuté nejsou.

## Co by změnilo rozhodnutí

1. Prověřit především zbývající silné síťové odhady a nejčastěji používané obousměrné úseky. U každého rozlišit doklad pro směr, dobu, publikum a rozsah místa. Obecnou literaturu k síti nelze automaticky přiřadit všem dvojicím.
2. Vyhodnotit další předem uzavřenou sadu včetně nových záporných dokladů, diplomacie, migrace, regionalizace a místní výuky. Uvést, kdy se shoduje také mechanismus, role a doba. Doplnění sedmi známých diplomatických případů do modelu by změnilo pokrytí, ale už by nedokazovalo schopnost zobecnit.
3. Pro rozhodující odhady doložit přístup konkrétní komunity mezi vzdálenými stopami. U moderní vrstvy porovnat národní statistiku s místními osnovami nebo průzkumy a samostatně rozhodnout o přijatelnosti mezery před rokem 1950. Zůstane-li ve vydání současná metoda, musí být tyto meze viditelné jako předpoklady.
4. Vydávat jen obsah s doloženým oprávněním k distribuci. Zachovat oddělení historické evidence a odhadu i v dalších změnách. Technická průchodnost sama o sobě neřeší historické výhrady.

## Reprodukce

Spustit v kořeni repozitáře s historií obsahující uvedené commity. Skripty pro srovnání vytvářejí a odstraňují dočasné pracovní stromy, používají stejné sestavené vstupy a žádné statistiky samy nestahují. Časy měřit po jednom. Externí sonda pouze vypisuje výsledek.

```sh
npm ci
npm run check
npx playwright install --with-deps chromium
npm run e2e
node scripts/knowledge/modern-access.mjs --check
npm run research:queue
npm run research:report
git diff --exit-code -- data/research/queue.json docs/audits/VERIFICATION_REPORT.md
node scripts/research/expansion-activation.mjs
node scripts/knowledge/provenance.mjs a410e3c
npm run knowledge:external -- d7ff63e a410e3c
npm run knowledge:compare -- d7ff63e a410e3c
npm run knowledge:compare -- d7ff63e
npm run knowledge:sensitivity
node scripts/knowledge/performance.mjs d7ff63e
```
