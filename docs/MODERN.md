# Continental awareness after 1800

Place the figure in Rome at 12.5° E, 41.9° N. Compare 1900, 1950 and 2000, then choose restricted access or documented evidence only. Select the cyan background or its entry in the index. The question this colour answers is *Could a report, a lesson or a picture have made the existence of this broad region familiar?* A separate, more detailed estimate covers places within reach.

Each of the seven regions has just the `existence` dimension. Its contemporary outline is a locator. The model cannot infer a country's position, coastlines, accurate distance, literacy or internet access from this layer. Residence in a region does not establish a concept of the corresponding continent. The layer is terminal, so a report about a continent never creates an itinerary or a further contact. A person living outside the settlement model receives no horizon. Antarctica can be the subject of a report even where the atlas has no year-round resident perspective there.

## What the sources support

The [sixteen references](../data/settlement/modern-sources.json) carry their own locators. The following evidence informs different parts of the scenario.

- **Print and education.** The Gros world map in Philadelphia (1821), student maps in the Clements Library and Fukuzawa's geography in Japan (1869) give examples of what could be shown. [Three local publishing cases](CONTACTS.md) add evidence from Istanbul, Lāhainā and Guangzhou. They attach to a role near a particular site.
- **Access.** [OECD, *How Was Life?*, chapter 5, tables 5.2–5.3](https://www.oecd.org/content/dam/oecd/en/publications/reports/2014/10/how-was-life_g1g43e0f/9789264214262-en.pdf#page=96) compares attainment of basic education by broad region from 1870. Note the historical estimates and uneven data quality. UNESCO's enrolment figures and the long series discussed by Our World in Data concern schooling. None measures geographical awareness. The ordering below is an editorial interpretation. The years and the assignment of atlas areas are deliberately exposed for challenge.
- **Transport and communication.** Letters by ship, the 1866 transatlantic cable and Australia's 1872 overland telegraph illustrate changes in transmission time. The 1947 UNESCO radio service, a 1956 survey of mass media and the ITU's account of television by satellite offer examples of later distribution. Infrastructure does not establish local reception.
- **Pictures and digital distribution.** Antarctic expeditions, the 1972 Apollo 17 photograph, a 1998 UNESCO classroom kit and ITU series on the web and the digital divide illustrate different ways to encounter a continent. The web is never a prerequisite. Dates in the explanations determine which examples can be shown.

## Reproducing the scenario

The calculation in [modern.ts](../src/lib/modern.ts) runs for the 95 regional zones beginning in 1801. Each has one home area. A stricter document filter and the restricted-access scenario both suppress the entire layer. No date changes the whole map at once.

1. Look up the area's two starting values `B` and `P` in [modern-windows.json](../data/settlement/modern-windows.json). The pairs are 1870/1945, 1880/1945, 1890/1950, 1905/1955, 1920/1960 and 1935/1965. Unassigned areas use the conservative fallback 1945/1970. For example, Italy uses 1890/1950. These are sample settings for uneven diffusion. They cannot date the introduction of a subject into any school. The fallback includes communities with long-standing local and maritime knowledge.
2. The lag `D` is zero for a home continent. Otherwise it is five years for every started 2,500 km between the home zone's bounding-box centre and the [target's label point](../data/settlement/modern-horizons.json). Distance is a rough friction term. Political access, language and routes can matter much more at a given location.
3. The lead `L` in years is 0 for an ordinary inhabitant, 10 for a traveller, 20 for a merchant, 25 for an official and 35 for a scholar. Additional access adds 25. This tests sensitivity to access, with no empirical rank assigned to individuals.
4. The first possible year is `max(1825, B − L + D)`. A small number of directional caps allow Britain → North America by 1875, Japan → Africa by 1869 for scholars or connected observers and 1885 otherwise, and northern or southeastern Australia → Europe by 1910 for ordinary baseline observers and 1880 otherwise. Add 10 years for Antarctica and enforce a lower bound of 1850 for scholars or connected observers, 1915 for other observers.
5. The stronger estimate begins at `max(possible + 20, P + D − round(L / 2))`. An eligible [dated channel](CONTACTS.md) may separately support an earlier possibility during its own window, including before 1825. It never advances the stronger threshold. A closed window means the evidence for this scenario ends. It does not imply forgetting.
6. Both tiers are reconstructions with a reason and references, no first attestation. [The build](../scripts/lib/modern.mjs) validates the area partition and makes modern reference polygons by splitting the existing land mask at editorial seams. Small islands and the margins of Asia, Europe, Africa and Oceania are approximate. These seven categories themselves are a present-day reading convention.

## Sensitivity check

Run `npm run data:build` and `npm run research:observers`. The latter loads the real resolver through Vite. Each row for an ordinary inhabitant with baseline access counts **95 scenarios with equal weight** and 665 possible region–continent pairs. A generic regional scenario has no point-specific print channel. These counts are reproducible model outputs. They have no population denominator.

| Year | Pairs at possible tier only | Pairs at probable tier | Regions with all seven visible | Regions with all seven probable |
|---:|---:|---:|---:|---:|
| 1850 | 0 | 0 | 0 | 0 |
| 1900 | 54 | 0 | 0 | 0 |
| 1925 | 164 | 0 | 10 | 0 |
| 1950 | 326 | 18 | 27 | 0 |
| 1975 | 401 | 221 | 61 | 1 |
| 1990 | 168 | 493 | 91 | 30 |
| 2000 | 39 | 626 | 95 | 62 |
| 2026 | 0 | 665 | 95 | 95 |

The zero in 1850 is particularly important. Specific printed works can already appear for eligible roles. The generic scenario underrepresents earlier general awareness where other pathways existed. At the opposite end the 2026 default will overstate access for isolated or excluded communities. Use the access selector to examine the assumption. More local education, language, broadcasting, migration and readership evidence would improve both ends of this curve.

**Česky.** Modré podbarvení vyjadřuje pouze možnou nebo pravděpodobnou znalost existence světadílu. Kliknutí zobrazí důvod a prameny. Změnou role a přístupu ke zprávám lze odhad zpochybnit. Roky v tabulce patří scénářům dostupnosti, z výsledků nelze vypočítat podíl lidí se znalostí světa.
