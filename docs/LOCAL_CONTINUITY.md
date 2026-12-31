# Co se mění v roce 1801 / Local continuity

**Přechod k oblastnímu modelu může ukončit odhad i tam, kde se obyvatelstvo nezměnilo.** Na pozadí zůstává řada mezer v pramenech. Ztráty v roce 1801 se podařilo zmírnit jen částečně. Část se přesunula na konec období živé paměti. [English summary](#english-summary)

## Madagaskar a hranice obchodních sítí

[Obchodník na Madagaskaru, 1801](https://polik9000.github.io/World-through-their-eyes/#m=known&fg=47.51,-18.88&rl=merchant&f=area-swahili-coast&y=1801) mohl slyšet o některém přístavu na svahilském pobřeží. V původní verzi po roce 1800 současně skončila pojmenovaná zóna a síť Indického oceánu. Prodloužení samotné zóny v kontrolní kopii dat výsledek nezměnilo. Rozhodující bylo ukončení sítě.

[Gwyn Campbell, tab. 1 a rozbor obchodu Antalaotra](https://doi.org/10.1080/01440398808574968) popisuje mimo jiné nucené přesuny zotročených lidí z východní Afriky na Madagaskar. [Tasha K. Rijke-Epstein, pozn. 434–436](https://deepblue.lib.umich.edu/bitstream/2027.42/138627/3/trijke_1.pdf#page=146) uvádí plavby z Mahajangy na Zanzibar v období 1832–1844. Druhá práce také vychází z Campbella. Nejde o dvě nezávislá potvrzení četnosti plaveb.

- V letech 1800–1861 obě rekonstrukce připouštějí zprávu o pobřeží. Hranice odpovídají rozsahu Campbellovy studie. Předpoklad přístupu obchodníka, úředníka či učence i dosah do vnitrozemí jsou hypotetické. Prameny nepopisují povědomí jednotlivců po celém ostrově. Vzdálenost od přístavů zatím tento odhad neodstupňuje.
- Příznak `nameOnly` omezuje zprávu na vyjmenované role a názvy oblastí. Ani dobrý přístup k informacím nerozšíří okruh příjemců. Povědomí o názvu neotevře celou Afriku, průjezd sítí ani další destinace.
- V základní rekonstrukci zůstane při stejném umístění po roce 1861 už jen hypotéza o pamětnících. Do roku 1891 výplň bledne. V roce 1892 končí redakční okno, nikoli historicky zjištěná doba znalosti. Doložené ztráty i současné informace mají přednost. Přepnutí na Pouze doložené oba odhady vyloučí.

### Pravidlo pro jiné oblasti

Při konci sítě uvnitř jedné souvislé místní perspektivy nebo při přechodu na regionální model v roce 1801 může přetrvat jméno přímého partnera. Musí už být zobrazené stejnému pozorovateli v posledním roce. Vyžaduje se společná domácí oblast, jediný přímý úsek k hlavnímu členu sítě, vlastní odkaz na pramen u tohoto úseku a dřívější začátek vazby. Samotné nálezy předmětů nestačí. Jednotlivé doklady mohou být výrazně starší než poslední rok **modelované** aktivity. Ani setrvání vazby až do tohoto roku nelze považovat za historicky ověřené.

Zachování názvu v rámci stejné perspektivy platí také pro víceleté regionální zprávy s příznakem `nameOnly`. Při výpočtu se používá původní pohled bez vzpomínek. Vzpomínku nelze řetězit ani použít k obnovení původní sítě. V jednoduchém zobrazení klesá krytí výplně lineárně až na čtvrtinu původní intenzity. Jde o vizuální vyjádření zbývající doby odhadu, nikoli o číselnou pravděpodobnost.

### Kontrola oproti verzi 1f07fec

204 různých poloh včetně sedmi záměrně zvolených bodů Madagaskaru a jednoho bodu z oblastního vzorku, pět rolí, běžný přístup. Pro každý přechod jde o 1 020 dvojic pohledů. Počítáme každý zmizelý identifikátor zvlášť, i když zároveň přibyl jiný. Vzorek obsahuje různé hustoty pokrytí a nepředstavuje populaci světa.

| Přechod | Všechny zmizelé položky před úpravou | Po úpravě | Madagaskar → svahilské pobřeží před / po |
|---|---:|---:|---:|
| 1500 → 1501 | 177 | 139 | 0 / 0 |
| 1530 → 1531 | 0 | 38 | 0 / 0 |
| 1532 → 1533 | 199 | 196 | 0 / 0 |
| 1800 → 1801 | 701 | 266 | 24 / 0 |
| 1830 → 1831 | 113 | 530 | 0 / 0 |
| 1861 → 1862 | 0 | 0 | 0 / 0 |
| 1891 → 1892 | 0 | 24 | 0 / 24 |

V roce 1801 klesl počet dvojic s úbytkem alespoň jedné položky z 295 na 157. Ubylo 253 síťových odhadů oproti původním 688. Na kontrolovaných hranicích let 1520, 1550, 1562, 1580, 1600 a 1630 se počty nezměnily. **Část úbytků se přesunula na konec generace.** Plynulejší barva nemění diskrétní počty. Další zlepšení vyžaduje časově přesnější prameny pro jednotlivé kontakty. Plošné prodlužování sítí by dalo pozorovatelům i nepodložené kontakty.

Reprodukce v checkoutu s historií PR. Poslední řádek každého běhu obsahuje otisk všech kontrolovaných zón a položek v režimu Pouze doložené.

```sh
npm run data:build
node scripts/knowledge/network-boundaries.mjs 1f07fec
node scripts/knowledge/network-boundaries.mjs
```

## Tři další příklady v atlasu

- [Montréal 1764, obyvatel](https://polik9000.github.io/World-through-their-eyes/#m=known&fg=-73.57,45.5&rl=commoner&y=1764&f=area-gaul-france). Při změně správy mohlo v místních rodinách přetrvat jméno Francie. Model ho touto cestou nepředává britskému úředníkovi. Přejdi na rok 1794 a zkontroluj konec tohoto důvodu.
- [Kapské Město 1801, obyvatel](https://polik9000.github.io/World-through-their-eyes/#m=known&fg=18.5,-33.95&rl=commoner&y=1801&f=area-madagascar). U Madagaskaru se předpokládá možnost vyslechnout vyprávění lidí násilně odvlečených na jih Afriky. Skutečné zkušenosti zotročených lidí ani rozdělení znalostí mezi domácnosti atlas nezná. Zkus roky 1800, 1830 a 1831.
- [Batávie 1801, obchodník](https://polik9000.github.io/World-through-their-eyes/#m=known&fg=106.83,-6.18&rl=merchant&y=1801&f=area-south-china). Zpráva o jižní Číně zůstává díky místnímu lodnímu provozu zachycenému roku 1790. Přepni na běžného obyvatele. Ten tento konkrétní odhad nedostane. Zpráva o jednom přístavu sama neotevře další obchodní trasu ani znalost celého světadílu.

Odkazy popisují stav této větve. Na veřejném webu se projeví po případném nasazení. Při místní kontrole použij část od znaku `#` za adresou vývojového serveru.

## Rozhodování výchozího režimu

[Pravidlo pro místní paměť](../src/lib/knowledge/witness.ts) používá přesnou polohu, stejnou roli a možnost přístupu. Uživatel nemusí projet předchozí roky. Otevření sdíleného odkazu přepočte předchozí přímý pohled bez odvozených vzpomínek. Režim Pouze doložené, omezený přístup a srovnání bez polohy tuto vrstvu nepoužívají.

1. Pro domoviny a zprávy při změně správy platí následující pravidlo. Předchozí pojmenovaná komunita v daném bodě musí končit bezprostředně před změnou a sdílet alespoň jednu oblast s následující perspektivou. Nejednoznačná volba mezi dvěma stejně prioritními předchůdci odhad zastaví. Platí také kontroly návaznosti a výjimek pro konkrétní role z [modelu přenosu](KNOWLEDGE_DIFFUSION.md).
2. Když začíná první novodobé období atlasu, připouštíme na témže místě vzpomínku na dřívější domovinu nebo zprávu z víceleté, zdrojované vazby této společnosti s výslovně uvedenou rolí. Odvození přes dalšího prostředníka, jednorázové události, automaticky zpřístupněné profese, statistiky, síťové odhady bez výše popsané přímé vazby a celé kontinenty se vyloučí. Přímý současný důvod má vždy přednost.
3. Mezi dvěma pojmenovanými společnostmi se navíc vyžaduje samostatný záznam pro konkrétní dvojici, původ a role. První takový případ spojuje Novou Francii s osadami u sv. Vavřince pod britskou správou. [Canadian Museum of History](https://www.historymuseum.ca/virtual-museum-of-new-france/heritage/) popisuje přetrvání rodin a jazyka i změny po roce 1763. Samotné zachování osobního povědomí zůstává hypotézou.
4. Výsledek vyjadřuje výhradně **možné povědomí o názvu**. Nemůže oživit trasu, založit další přenos ani přepsat současný záznam. Doložená ztráta může jeho zobrazení zablokovat. Končí po jedné redakčně stanovené generaci, nyní 30 letech. [Assmann, s. 112–113](https://usosapps.uw.edu.pl/apps/f/sbd8Dtsp/Assmann_Communicative_and_cultural_memory_2008.pdf) je podkladem k pojmu komunikační paměti. Přesná délka tohoto okna zůstává volbou modelu. Po uplynutí intervalu neumíme doložit další přenos.

## Místní zprávy v obou režimech

[Nové záznamy](../data/knowledge/continuity.json) používají stejnou kontrolu zdrojů, dat, souřadnic, oblastí, rolí a síly odhadu jako ostatní místní události. Poloměr 10 km přibližně vymezuje městský kontext. Jde o redakční omezení dosahu. Překročení kružnice může ukončit tuto jedinou místní hypotézu. Všechny cíle jsou oblastní zástupné názvy. Nevyplývá z nich znalost rozsahu vybarvené oblasti. Role, doba dostupnosti a možnost vyslechnout zprávu vyžadují další odborné posouzení.

| Místo a doklad | Co doklad umožňuje odhadnout | Co zůstává otevřené |
|---|---|---|
| Londýn, [A. C. Wood, soupis SP 105](https://api.pageplace.de/preview/DT0400.9781136237263_A23816119/preview-9781136237263_A23816119.pdf#page=10) | Příchozí dopisy Levantské společnosti z let 1797–1825 a záznamy poboček ve Smyrně a Konstantinopoli | Prozkoumán soupis. Neznáme obsah každého dopisu ani jeho čtenáře. |
| Londýn, [Cary 1799](https://www.davidrumsey.com/maps659.html) a [1801](https://www.davidrumsey.com/maps567.html), Paříž, [Delamarche kolem roku 1800](https://www.davidrumsey.com/maps1120278-28269.html) | Dostupnost map s italskými poštovními cestami a osmanskými državami v místě tisku | Katalogové popisy. Prosincové vydání počítáme do roku vydání. Přístup k tisku po další generaci je odhad. |
| Káhira, [Walz 1972](https://www.persee.fr/doc/anisl_0570-1716_1972_num_11_1_960) a [1977](https://www.persee.fr/doc/anisl_0570-1716_1977_num_13_1_1004) | Karavany a káhirský trh, spojení Dárfúru s nilským údolím | Využití tras kolísalo. Rozsah studie 1800–1850 není každoroční evidence. |
| Bombaj, [Bulley, úvod](https://api.pageplace.de/preview/DT0400.9781136833137_A23881340/preview-9781136833137_A23881340.pdf#page=18), dále Kalkata a Madrás, [Sugihara, obr. 5.7–5.12](https://brill.com/display/book/9789047429975/BP000007.pdf#page=14) | Licencované soukromé lodě, jména uváděná v obchodních výkazech | Záchytné roky 1811 a 1840 u Madrásu mají různý územní rozsah. Publikum a roky mezi nimi odhadujeme. |
| Batávie, [Shimada, tab. 2 a rozbor záznamů, s. 481–482](https://englishkyoto-seas.org/wp-content/uploads/03_shimada.pdf#page=7) | Příjezdy ze Siamu, Macaa, Kantonu a Koromandelského pobřeží roku 1790 | Okno do roku 1820 odhaduje oběh zprávy. Opakování plaveb není podmínkou. |
| Čcha-pchu, [Matsuura, pozn. 12–15](https://sciea.org/data-j01/05_Articles3_Matsuura.pdf#page=7) | Vztah k japonskému obchodu doložený popisy z let 1730 a 1843 | Rozsah 1730–1843 interpoluje mezi jednotlivými zprávami. |
| Nagasaki, [NDL, zpráva z roku 1799](https://dl.ndl.go.jp/view/download/digidepo_11814437_po_NDL-Newsletter241.pdf?alternativeNo=&contentNo=1#page=6) | Vyprávění o jižní Číně přes tlumočníky a úřední zprávu | Odhadujeme přístup po jednu generaci, jen pro úředníka a učence. |
| Edo, [nominační dokumentace korejských poselstev](https://media.unesco.org/sites/default/files/webform/mow001/korea_japan_joseon_en.pdf) | Úřední dopisy a písemná výměna během dvanácti misí v letech 1607–1811 | Výběr čtenářů u šógunátu je hypotetický. Záznam nepředpokládá cestu každé mise až do Eda. |

V experimentální betě může po skončení období místní dostupnosti ještě následovat zapamatování zprávy. Například u Batávie tak může původní odhad oběhu zprávy podpořit další odhad živé paměti. Jde o vršení nejistot, které by měl před širším použitím posoudit historik. Všechny tyto záznamy vznikly rešerší s AI. Žádné tvrzení v ověřovacím katalogu tím nezískalo vyšší hodnocení. V repozitáři jsou původní shrnutí, bibliografické údaje a odkazy. Software zůstává pod MIT a nové původní údaje a texty pod CC BY 4.0. Práva k odkazovaným dílům, obrázkům a digitalizátům zůstávají jejich držitelům. Žádné jejich kopie se nepřibalují.

## Starší kontrola po jednotlivých letech

Porovnání výchozí rekonstrukce proti PR #30 (`fb14c70`), výpočet po doplnění místních vazeb zahrnutých v revizi `f764620`. Stejné dvojice souřadnic a pět rolí z Globalization 2.0. Započítáváme každou vnější oblast, která se v dalším roce přestala zobrazovat. Přesun do domácích oblastí se za ztrátu nepovažuje. Jde o počty výskytů u rolí a míst, ne o počty osob nebo podíl populace. Kontrolní vzorek byl oddělen už dříve, jeho výsledky z předchozích PR jsou známé. Neměří historickou přesnost.

| Metrika | Studie, 310 platných dvojic za rok | Kontrola, 125 dvojic za rok |
|---|---:|---:|
| Ztráty regionů 1800 → 1801 | 306 → 230 | 98 → 90 |
| Z toho obnovené díky místní vzpomínce | 53 | 8 |
| Z toho obnovené současnou zprávou | 23 | 0 |
| Dvojice se ztrátou alespoň pěti oblastí v roce 1801 | 9 → 8 | 8 → 8 |
| Ztráty regionů 1830 → 1831 | 0 → 66 | 0 → 8 |
| Ztráty v součtu za všech 52 přechodů 1799 až 1851 | 355 → 370 | 98 → 98 |

Žádná změna zóny ani identifikátorů zobrazených přísně doložených tvrzení mezi verzemi v těchto výpočtech. V roce 1831 nově končí 64 vzpomínek a dva odhady přístupu k pařížské mapě ve studii. V kontrole se všech osm ztrát pouze posunulo. Nové zdrojované vstupy také mají své konce, proto může celkový počet ztrát narůst. Ani v jedné skupině roku 1831 nebyl nový případ se ztrátou pěti regionů najednou. Pro rok 1801 zůstává slabým místem zejména konec souhrnných odhadů zámořského obchodu. Dřívější svědectví o námořní trase samo nestačí k určení publika v Dillí kolem roku 1800. Další prioritu mají místní prameny z Kapska a And po roce 1800.

Reprodukce v pracovní kopii s dostupným commitem PR #30. Výpočet vytváří dočasnou oddělenou kopii historického enginu a používá stejné sestavené podklady o osídlení a geometrii. Pro každý rok porovná zóny i ID přísných tvrzení a při neshodě se zastaví. Sloupec `newLoss` označuje dvojici role a cíle, kde úbytek v daném roce na původní větvi nenastal.

```sh
npm run data:build
npx vitest run tests/unit/local-continuity.test.ts tests/unit/knowledge-events.test.ts
node scripts/knowledge/local-period.mjs fb14c70
```

## English summary

The Madagascar report covers possible awareness of a coastal name during the period studied by Campbell (1800–1861). Audiences and inland reach are hypotheses. No continent is inferred from this report. A pin can retain a fading name for one generation after a multi-year regional name report or a directly sourced network link expires. The date of the last model estimate is not necessarily the date of the historical source. The 204-site comparison above includes delayed disappearances and counts all feature IDs. The earlier study below concerns the original local continuity rules.

The default pin view allows a short, hypothetical recollection of a former homeland or sustained personal channel at the editorial switch to regional coverage. An explicit, sourced link is required for a transition between two named societies. The first example concerns families in the St Lawrence settlements in 1764. The estimate requires the same coordinates and role, a matching prior audience and a missing current explanation. It expires after the witness interval, never enables trade relays, and leaves strict evidence untouched. Twelve additional site reports in both modes draw on printed maps, correspondence, commercial records and diplomacy. The experimental mode can add memory after a period of presumed local availability, compounding uncertainty.

The annual comparison above counts disappearing external regions for each observer. The 1801 discontinuity shrinks but persists. Part of the change moves to 1831, including all eight recovered targets in the control. This is a coverage improvement for specific intervals. It does not establish a general reduction in discontinuities. All dates, sources, target lists, inferred audiences and limits appear in the [bilingual data](../data/knowledge/continuity.json). Original notes and metadata only, with links to third-party material. AI-assisted research awaits expert review.
