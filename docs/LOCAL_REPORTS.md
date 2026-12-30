# Odkud mohl člověk znát vzdálené místo?

V obou režimech rekonstrukce lze pod panáčkem zkoumat místní zprávy. Zvolte výchozí přístup k informacím a otevřete vyznačenou oblast nebo bod. Uvidíte zdroj a vysvětlení, jak se zpráva mohla dostat k vybrané skupině. Při přepnutí na **Pouze doložené** tyto hypotézy odpadnou. Jiný doklad o stejném místě může zůstat.

## Co vyzkoušet

Souřadnice v tabulce uvádějí nejprve zeměpisnou délku. Časové údaje vymezují scénář, nikoli první či poslední znalost místa.

| Místo | Rok a role | Co se dá vyčíst |
|---|---|---|
| Řím (12.50, 41.90) | 100, obyvatel | O původu obilí z Egypta mohl člověk slyšet i při výdeji nebo vykládce. Znalost Nilu do detailu by byla jiná otázka. |
| Samarkand (66.97, 39.65) | 660, obchodník a úředník | Obchodník mohl slyšet o Čchang-anu od kupců. Úředník má jinou stopu v malbách vyslanců z Číny a Tibetu. |
| Copán (−89.14, 14.84) | 731, obyvatel a úředník | Jména tří dalších center se opírají o nápis na stéle A. Výklad pro dvůr a hypotéza o tom, co mohl zaslechnout člověk na náměstí, mají odlišnou oporu. |
| Kanton (113.26, 23.13) | 860, obchodník | Zkuste přístav a pak posun do vnitrozemí. Zpráva o Síráfu a Basře neodemyká další cíle přes oba přístavy. |
| Velké Zimbabwe (30.93, −20.27) | 1350, cestovatel | Zlato a slonovina mohly zprostředkovaně spojovat nosiče s pobřežím. Původ dovážené keramiky jim mohl zůstat neznámý. |
| Timbuktu (−3, 16.77) | 1500, obyvatel | Lidé ubytovávající cestující mohli slyšet o Maghrebu. Pro obchodníka už zde existovala samostatná vazba přes karavany. |
| Řím a La Isabela (−71.08, 19.88) | 1492–1494, učenec v Římě a obyvatel na Hispaniole | Latinské vydání dopisu roku 1493 a setkání kolem španělské osady od roku 1494 jsou dva samostatné důvody. Ostrovy v Karibiku ještě nemusejí znamenat rozpoznání dalšího kontinentu. |
| Lapaha (−175.05, −21.12) | 1500, cestovatel | Kámen na Tonze může pocházet z Fidži. Plocha Melanésie je podstatně širší než tento cíl. |
| Ochotsk (143.20, 59.36) | 1787, obyvatel | Po návratu Šelichovovy výpravy mohl místní člověk zaslechnout jméno Kodiaku. Vyprávění pochází od vůdce koloniální výpravy. |
| Tabatinga (−69.94, −4.24) | 1895, úředník | Zobrazí se dva body, Manaus a Iquitos. V témže roce zkuste cestovatele v Santarému (−54.71, −2.44), kde je předepsána jiná linka. |
| Praha (14.42, 50.08) | 1400, učenec a 1900, obyvatel | V prvním případě lze zkoumat vazbu na Paříž a Boloňu, ve druhém vydání Vrázova cestopisu o Amazonii. |

## Jak číst podklady

V [místních vazbách](../data/knowledge/hubs.json) a [skupinách příjemců](../data/knowledge/audiences.json) mají zde popsané záznamy předponu `local-`. Každý obsahuje souřadnice, místní dosah, omezení na příslušnou oblast či společnost, povolené role, roky a důvod v češtině i angličtině. [Bibliografie](../data/knowledge/sources.json) uvádí tituly a odkazy, pro jednotlivé body se používají také [prameny katalogu](../data/sources.json) s odkazy na pasáže u konkrétních tvrzení.

* **Publikum.** Okruh 6–18 km přibližuje místní kontakt. Není změřenou hranicí pohybu zprávy. Obyvatel zastupuje třeba člověka u přístaviště, cestovatel může být nosič nebo člen posádky, úředník může označovat osobu ve službách dvora. Vždy jde o vybranou příležitost, bez předpokladu gramotnosti celé skupiny. Rozšířený přístup u těchto záznamů neotevře nepovolenou roli.
* **Trvání.** Doložený okamžik a možné šíření se liší. Například rok návratu výpravy či vydání knihy může zahájit přibližně desetileté okno. U archeologických dokladů je interval širší a odvozený od období osídlení či směny. Konkrétní roky uvnitř okna nejsou datace jednotlivých nálezů. Experimentální přenos může po uzavření okna ještě udržet slabou stopu podle [pravidel paměti](KNOWLEDGE_DIFFUSION.md). Jednoroční odhady čtenářů a posluchačů vázané na katalogové záznamy se takto nedědí.
* **Rozsah.** Nová povědomí o regionech jsou hypotetická. Plocha je pouze hrubá pomůcka k poloze. Stejnou oblast již někdy odhadoval model sousedství nebo jiná síť. Nový zdroj pak doplní čitelné vysvětlení bez zvětšení vybarvené plochy.
* **Nejistota.** Na rozhraní let 1450 a 1451 mění atlas ve Velkém Zimbabwe pojmenovanou společnost na jinou širokou oblast. Pro dědění těchto zpráv mezi skupinami chybí doklad. Proto se scénář nosičů omezuje na vrchol ve 14. století podle [Metropolitního muzea](https://www.metmuseum.org/es/perspectives/great-zimbabwe). Pozdější pokračování zůstává otevřené. Široké zóny jsou problém i v Kotzebue, které hrubý model řadí do oblasti označené jako subarktická Kanada. Vazba je omezena na skutečný bod na Aljašce a malé okolí.

## Výběr pramenů a hranice výkladu

- [Sogdijský dopis č. 2](https://depts.washington.edu/silkroad/texts/sogdlet.html) byl pravděpodobně sepsán v Ťin-čchengu kolem let 313–314. Zpráva o Samarkandu se připouští na straně odesílatele. Nález po cestě nedokládá doručení. Pozdější [obchodní cesty](https://sogdians.si.edu/historic-trade-routes-of-the-sogdians/geo/6/) a [malby v Afrásijábu](https://sogdians.si.edu/afrasiab-mural-paintings/) mají vlastní publika. U Čchüan-čou [Chen Da-sheng, nápisy 1–2](https://en.unesco.org/silkroad/sites/default/files/knowledge-bank-article/arabic_sources_from_quanzhou_on_nisbas_of_arabia.pdf) spojuje jméno dárce s Jemenem. Samotné jméno nepotvrzuje jeho osobní cestu.
- [Bruce S. Hall, úvod studie o Songhaji](https://fds.duke.edu/db/attachment/2363#page=2) odlišuje pouť do Mekky od návštěvy učence v Gao. [Knihovna Kongresu](https://www.loc.gov/collections/islamic-manuscripts-from-mali/articles-and-essays/timbuktu-an-islamic-cultural-center/) popisuje cesty z Timbuktu přes sever Afriky. Pro Mbanza Kongo je podkladem [chronologie velvyslanectví z let 1604–1608](https://whc.unesco.org/document/159686#page=59). Znalost cíle při přípravě cesty může předcházet příchodu posla do Říma.
- [Římský tisk](https://wwws.loc.gov/rr/hispanic/guide/encameri.html) a [archeologie La Isabely](https://www.floridamuseum.ufl.edu/histarch/research/dominican-republic/la-isabela/) dokládají rozdílné okolnosti kontaktu. V Chacu poskytují předměty jen nepřímou stopu. U [Pachacamacu a Cuency](https://pmc.ncbi.nlm.nih.gov/articles/PMC12976122/) oddělujeme výsledky rozboru peří od přehledu výměny zboží v tabulce 1. Přesná cesta papoušků z Amazonie zůstává hypotézou.
- [Tonga, oddíl Results](https://pmc.ncbi.nlm.nih.gov/articles/PMC4115531/) dokládá přesun kamene. Zvolený cíl Fidži je záměrně užší než soubor všech nálezů. U [Wairau Bar](https://teara.govt.nz/en/photograph/31750/wairau-bar-ancient-rubbish-dump) se uvažuje vyprávění v rodinách časných osadníků. Z původu populace nelze určit obsah jejích vzpomínek. [Sezónní plavby z Makassaru](https://www.nma.gov.au/defining-moments/resources/trade-with-the-makasar) jsou oddělené od následného prodeje v Číně.
- [Šelichovův deník, s. 32–33](https://library.alaska.gov/hist/hist_docs/docs/asl_F907_S52.pdf) udává návrat do Ochotska. Pro [Kotzebue](https://www.nps.gov/articles/000/the-hope-and-promise-of-ublasaun-a-herder-s-story.htm) je klíčový příběh obchodníka Thomase Makaiqtaqa Barra. Pro Prahu se porovnávají [dějiny univerzity](https://cuni.cz/UK-374.html) a [studie o Vrázově sbírce](https://publikace.nm.cz/file/2fcc24f503d7feb474d3dd1cc74ed307/42326/ANNALS_44-02-2023_2-Melicharova.pdf#page=25).
- [Brazilský výnos č. 2054 z roku 1895](https://www2.camara.leg.br/legin/fed/decret/1824-1899/decreto-2054-25-julho-1895-518881-publicacaooriginal-1-pe.html), čl. I a IX, vymezuje linky, zásilky a přepravu úředníků. Vybíráme konkrétní možné příjemce a cíle podle příslušné linky, bez tvrzení o uskutečněné plavbě. Pro [Copán](https://www.famsi.org/research/copan/monuments/CopanMonumentManualPart1.pdf), s. 66 a 86, přebíráme dříve kontrolované čtení titulů. Veřejný přednes a porozumění titulům jsou nejisté.

## Praktická kontrola

Při prvním roce každého záznamu porovnáme přesnou polohu s týmž výpočtem bez daného jediného záznamu. Ostatní zdroje, role, geometrie i kód zůstanou stejné. V Samarkandu například musí vypnutí dvorského zdroje ponechat obchodníkovu nezávislou cestu. Výsledky níže počítají opakované výskyty pro jednotlivé role. Jeden cíl se může objevit vícekrát.

| Režim | Porovnání | Přípustná publika | Z nich s novým cílem | Nové body | Nové oblasti |
|---|---:|---:|---:|---:|---:|
| Výchozí | 175 | 62 | 50 | 19 | 47 |
| Experimentální přenos | 175 | 62 | 42 | 19 | 39 |

Všech 62 přípustných scénářů v každém režimu aktivovalo svůj podklad. Ve všech 175 srovnáních na režim zůstala ID doložených tvrzení shodná. U omezeného přístupu a nepovolených rolí se nezměnila síla žádného kontrolovaného cíle. Nově vzniklé cíle byly nejvýše hypotetické. Toto měření záměrně vybírá přesná místa a data nových záznamů, takže neměří globální pokrytí.

Oddělená kontrola v commitu `0da9c90` vybrala před rozšířením 15 jiných kombinací míst a let a jeden bod v otevřeném oceánu. V každém režimu prošlo 80 z 80 zkoušek přítomnosti pozorovatele a vyloučení nepodložených vzdálených cílů. Po prvním běhu se kontrola rozšířila také na pojmenovaná místa uvnitř těchto oblastí se stejným výsledkem. Jde o kontrolu nežádoucích přenosů. Nemůže potvrdit historickou správnost doplněných hypotéz.

```sh
npm run data:build
node scripts/knowledge/local-reports.mjs --detail
node scripts/knowledge/observer-controls.mjs
npx vitest run tests/unit/local-reports.test.ts tests/unit/knowledge-events.test.ts tests/unit/knowledge-properties.test.ts
```

## Licence a kontrola

Nové texty, výběr bodů a redakční hypotézy přebírají licenci projektu CC BY 4.0, kód a testy MIT. U externích zdrojů ukládáme bibliografické údaje a odkazy. Do repozitáře jsme nepřevzali cizí obrázky, překlady pasáží, tabulky ani datové soubory. Práva k odkazovaným dílům zůstávají jejich držitelům. U některých institucí (například Smithsonian) byl dostupný jen úryvek katalogu. Záznamy jsou výsledkem kontroly pomocí AI. Katalogové stupně ověření zůstávají beze změny a odborná revize historikem nadále chybí.
