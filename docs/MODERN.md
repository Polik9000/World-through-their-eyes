# Continental awareness after 1800

Place the figure in Rome at 12.5° E, 41.9° N. Compare 1900, 1950 and 2000, then choose restricted access or documented evidence only. Select the cyan background or its entry in the index. The question this colour answers is *Could a report, a lesson or a picture have made the existence of this broad region familiar?* A separate, more detailed estimate covers places within reach.

Each of the seven regions has just the `existence` dimension. Its contemporary outline is a locator. The model cannot infer a country's position, coastlines, accurate distance, literacy or internet access from this layer. Residence in a region does not establish a concept of the corresponding continent. The layer is terminal, so a report about a continent never creates an itinerary or a further contact. How particular places are learnt, kept and lost is the subject of a [separate model](KNOWLEDGE_DIFFUSION.md). A person living outside the settlement model receives no horizon. Antarctica can be the subject of a report even where the atlas has no year-round resident perspective there.

## What the sources support

The [sixteen references](../data/settlement/modern-sources.json) carry their own locators. The following evidence informs different parts of the scenario.

- **Print and education.** The Gros world map in Philadelphia (1821), student maps in the Clements Library and Fukuzawa's geography in Japan (1869) give examples of what could be shown. [Three local publishing cases](CONTACTS.md) add evidence from Istanbul, Lāhainā and Guangzhou. They attach to a role near a particular site.
- **Access.** [OECD, *How Was Life?*, chapter 5, tables 5.2–5.3](https://www.oecd.org/content/dam/oecd/en/publications/reports/2014/10/how-was-life_g1g43e0f/9789264214262-en.pdf#page=96) compares attainment of basic education by broad region from 1870. Note the historical estimates and uneven data quality. UNESCO's enrolment figures and the long series discussed by Our World in Data concern schooling. None measures geographical awareness. The model below uses the national series directly and says in each explanation which figure it relies on.
- **Transport and communication.** Letters by ship, the 1866 transatlantic cable and Australia's 1872 overland telegraph illustrate changes in transmission time. The 1947 UNESCO radio service, a 1956 survey of mass media and the ITU's account of television by satellite offer examples of later distribution. Infrastructure does not establish local reception.
- **Pictures and digital distribution.** Antarctic expeditions, the 1972 Apollo 17 photograph, a 1998 UNESCO classroom kit and ITU series on the web and the digital divide illustrate different ways to encounter a continent. The web is never a prerequisite. Dates in the explanations determine which examples can be shown.

## How the model decides

Until December 2026 the model gave every occupation a fixed lead (10 to 35 years) and let news of a continent travel at a fixed speed (five years for every 2,500 km), counted from a pair of dates for each area. No source supports these numbers. The [comparison with the evidence](audits/MODERN_EVIDENCE.md) came to the same result. The present model asks how many adults in the region had a chance to meet a map of the world.

The calculation runs in [schooling.ts](../src/lib/knowledge/schooling.ts) and [modern.ts](../src/lib/modern.ts) for the 95 regional zones beginning in 1801. Its figures are compiled from public series by [modern-access.mjs](../scripts/knowledge/modern-access.mjs):

* share of people aged 15–64 with some formal schooling, by decade from 1870 ([Lee and Lee, Barro and Lee, via Our World in Data](https://ourworldindata.org/grapher/population-having-attained-at-least-basic-education-by-region)),
* adult literacy before 1870 and where schooling figures are missing ([Our World in Data](https://ourworldindata.org/grapher/cross-country-literacy-rates)), for the Soviet republics [census tables printed in 1971](https://istmat.org/files/uploads/68928/narodnoe_obrazovanie_nauka_i_kultura_v_sssr_1971.pdf),
* radio receivers per 100 people ([Comin and Hobijn](https://data.nber.org/data-appendix/w15319/)).

1. [area-countries.json](../data/knowledge/area-countries.json) says which present countries share an area. For each decade the model knows the weakest and the strongest of them.
2. Each occupation has two thresholds, listed in [parameters.json](../data/knowledge/parameters.json). An ordinary person's estimate is *possible* once 20% of the strongest country had been to school, and *probable* once half of the weakest country had. Merchants and travellers are placed in the upper third of society (10 and 35%), officials and scholars in the upper fifth (2 and 20%).
3. Radio counts as within reach at 20 receivers per 100 people, about one for each household. Alone it supports a possible estimate, together with the lower schooling threshold a probable one.
4. Adults of 1870 had been to school long before. Where at least half of them had, the estimate is possible from 1840.
5. Literacy counts from 1820, when dated school maps appear. Being able to read earlier does not mean having seen a map.
6. In a remote part of a large country, such as the Arctic or Amazonia, national figures describe other people. Ordinary inhabitants there need half of the country schooled and radio within reach, and the estimate becomes probable a generation later.
7. Where a country of the area has no figures, or a neighbour's figures stand in for them, the estimate stays possible. Where all figures are old, the explanation gives their year.
8. Distance plays no part. A school map shows all inhabited continents at once. Antarctica has dates of its own: long stretches of its coast were first followed in 1840–41, so readers of voyages count from 1850 and everybody else from 1915, after the expeditions of Amundsen and Scott. For ordinary people and travellers it becomes probable with the photograph of 1972.
9. An estimate is never taken back because a later figure is lower. That happens when further countries of the area enter the statistics.
10. A [dated channel](CONTACTS.md) may separately support an earlier possibility during its own window. When the window ends, [living memory](KNOWLEDGE_DIFFUSION.md#the-end-of-a-contact-is-not-forgetting) keeps the report for a generation. Printed atlases, Jesuit maps in China and Japan or Ottoman geographies are [records](KNOWLEDGE_DIFFUSION.md#texts-maps-archives-and-traditions) that some readers could use long before mass schooling.
11. *Connected* access puts a person on a level with a scholar. *Restricted* access switches the whole layer off.

All results are reconstructions with a reason and references and without a first attestation. [The build](../scripts/lib/modern.mjs) validates the area partition and makes modern reference polygons by splitting the existing land mask at editorial seams. Small islands and the margins of Asia, Europe, Africa and Oceania are approximate. These seven categories themselves are a present-day reading convention. The older schedule in `data/settlement/modern-windows.json` is no longer used by the engine. It stays because the [sensitivity script](../scripts/research/access-sensitivity.mjs) groups areas by it.

## What comes out

Run `npm run data:build` and `npm run research:observers`. The latter loads the real resolver through Vite. Each row for an ordinary inhabitant with baseline access counts **95 scenarios with equal weight** and 665 possible region–continent pairs. A generic regional scenario has no point-specific print channel. These counts are reproducible model outputs. They have no population denominator.

| Year | Pairs at possible tier only | Pairs at probable tier | Regions with all seven visible | Regions with all seven probable |
|---:|---:|---:|---:|---:|
| 1850 | 73 | 0 | 0 | 0 |
| 1900 | 168 | 90 | 0 | 0 |
| 1925 | 205 | 138 | 49 | 0 |
| 1950 | 295 | 258 | 79 | 0 |
| 1975 | 245 | 371 | 88 | 53 |
| 1990 | 161 | 490 | 93 | 70 |
| 2000 | 140 | 525 | 95 | 75 |
| 2026 | 63 | 602 | 95 | 86 |

Compared with the former schedule the possible estimate begins earlier almost everywhere, most of all where schooling was early (New Zealand, North America, western Europe). The probable one comes later in South Asia and the Horn of Africa, and in the Sahel, Afghanistan, Amazonia and parts of the Pacific it has not been reached by 2026. The model no longer assumes that everybody in the world ended up on the same level. The [report](audits/KNOWLEDGE_MODEL_REPORT.md) has both columns side by side and shows how the thresholds change the result.

The figures still say how many people had a chance, not what they knew. Curricula, language, wealth, sex and town or country made a difference that national figures hide. The model will overstate access for isolated or excluded communities. Use the access selector to examine the assumption. More local evidence about schools, languages, broadcasting, migration and readership would improve the thresholds.

## Česky

Modré podbarvení vyjadřuje pouze možnou nebo pravděpodobnou znalost existence světadílu. Kliknutí zobrazí důvod a prameny. Změnou role a přístupu ke zprávám lze odhad zpochybnit.

Do prosince 2026 měla každá role pevný náskok 10 až 35 let a zpráva o světadílu pevnou rychlost, pět let na 2 500 km. Pro tato čísla neexistuje pramen. Dnešní model se místo toho ptá, kolik dospělých v oblasti mělo možnost setkat se s mapou světa:

1. Pro 95 oblastí zná po desetiletích podíl lidí ve věku 15–64 let, kteří prošli školou (od roku 1870), gramotnost v dřívější době a tam, kde údaje o školách chybějí, a počet rozhlasových přijímačů. Odkazy na zdroje jsou v anglické části.
2. O tom, co je *možné*, rozhoduje nejsilnější země oblasti, o tom, co je *pravděpodobné*, nejslabší. U běžného obyvatele stačí k možnému odhadu 20 % lidí se školou a k pravděpodobnému 50 %, u obchodníka a cestovatele 10 a 35 %, u úředníka a učence 2 a 20 %.
3. Rozhlas se počítá od 20 přijímačů na 100 obyvatel, tedy zhruba od jednoho na domácnost.
4. Dospělí z roku 1870 chodili do školy už dávno předtím. Kde do ní chodila aspoň polovina, je odhad možný od roku 1840. Gramotnost se počítá od roku 1820.
5. V odlehlých částech velkých států vypovídají celostátní údaje o jiných lidech, proto tam běžný obyvatel potřebuje víc. Kde údaje chybějí nebo jsou staré, zůstává odhad jen možný a vysvětlení to řekne.
6. Vzdálenost nehraje roli. Školní mapa ukáže všechny obydlené světadíly naráz. Antarktida má vlastní letopočty, protože ji lidé poznali až v 19. století.

Tabulka výše počítá dvojice oblast a světadíl u běžného obyvatele. Oproti dřívějšku začíná možný odhad skoro všude dřív, nejvíc tam, kde se školství rozšířilo brzy (Nový Zéland, Severní Amerika, západní Evropa). Pravděpodobný naopak v jižní Asii a v Africkém rohu přichází později a v Sahelu, v Afghánistánu, v Amazonii a na části Pacifiku k němu model do roku 2026 vůbec nedojde. Z výsledků nelze vypočítat podíl lidí se znalostí světa. Srovnání se starým modelem je ve [zprávě](audits/KNOWLEDGE_MODEL_REPORT.md#světadíly-po-roce-1800).
