# Geographic information and access, 1800–2026

> **Note, December 2026.** This audit examined the model with fixed leads and a fixed speed of news (up to commit `e780b7f`). It has since been replaced by [figures on schooling, literacy and radio](../MODERN.md#how-the-model-decides). The numbers of the scenario below describe the former model, its findings on the sources still apply.

**Finding.** A wider range of sources over time is plausible. The dates at which an ordinary person learns of each continent remain uncalibrated. The model compresses local differences twice. It uses a single pair of dates for 41 areas, then gives every baseline area the same highest tier for all seven continents by 2026. A publisher, a school, a cable station and a recipient provide different kinds of evidence.

The [new local cases](../../data/settlement/contacts.json) can affect a point on the map. The [indicator data](../../data/research/modern-indicators.csv) are an independent research input for a future revision. No dates, radii, weights, functions or fallback parameters of the globalization model were adjusted.

## What was available, and to whom

| Period and setting | Evidence and limits | Implication for the atlas |
|---|---|---|
| 1800–1820 | The beginning of the modern regional layer in 1801 is an implementation boundary. In northern Australia [seasonal contact](https://www.nma.gov.au/defining-moments/resources/trade-with-the-makasar) crossed it. The OECD chapter below backcasts about 17% basic attainment for the world in 1820 by regression. Its quality table has just one region populated for that benchmark. | Continue the coastal route to the last season cited by the museum. Leave unsupported regional baselines missing. Oral contact can precede literacy. |
| 1861, Olomouc and Vienna | [Kocen symposium, pp. 26–27](https://kocen.splet.arnes.si/files/2022/01/Zbornik-Kocenov-simpozij-2021-SPLET4-min.pdf#page=27) describes the two-hemisphere map and continental sequence. The first Czech, Polish and Hungarian issues translated only the title and introductory material. [ZRC SAZU](https://zalozba.zrc-sazu.si/en/publikacije/kocenov-srednjesolski-atlas-kot-didakticna-prelomnica-1) distinguishes the smaller, cheaper editions favoured in those schools. Counts of sheets and maps differ. | A possible avenue around the publisher for scholars and officials in 1861–71. German reading ability, price and attendance matter. No claim about every Czech pupil. |
| 1858 and 1866, North Atlantic | [Library of Congress](https://guides.loc.gov/this-month-in-business-history/august/first-transatlantic-telegraph-cable) distinguishes the brief 1858 connection from the durable link of 1866. [Newfoundland and Labrador Heritage](https://www.heritage.nf.ca/articles/society/19th-communications-transportations.php) records the July landing at Heart’s Content. | Estimate station knowledge in both directions. The cable alone provides no readership count or proof of the content of messages. |
| 1869 and 1893, Japan | [Tokyo imprint](https://guides.lib.uw.edu/c.php?g=342150&p=2302861) and [National Diet Library, African maps](https://www.ndl.go.jp/kaleido/e/entry/14/2.html). Fukuzawa's geography in verse included a volume on Africa. The coasts were more detailed than the interior. A later textbook included more inland information while some boundaries remained inaccurate. | A local opportunity for non-specialist readers in Tokyo in 1869, ahead of the generic baseline for this role. The existence of a continent and knowledge of its interior require separate judgments. |
| 1872–73, Australia | [National Museum of Australia, Australia connected to the world](https://www.nma.gov.au/defining-moments/resources/overland-telegraph). With the Java connection, news could reach England in hours. More than 4,000 telegrams in the first year were mainly business or official traffic. One word cost about a worker’s daily pay. | Sample officials and merchants after the connection. Lower transit time is compatible with high barriers to sending. |
| 1895, Brazilian Amazon | [Decree 2054, clauses I and IX](https://www2.camara.leg.br/legin/fed/decret/1824-1899/decreto-2054-25-julho-1895-518881-publicacaooriginal-1-pe.html). Eight specified lines, different monthly frequencies, mailbag handover by receipt. | Eleven named records span all eight lines. Macapá gets a local opportunity to know the area of Belém. The Iquitos terminus stays a point. The contract gives no actual delivery rate. |
| 1946, Lake Success | [United Nations, multilingual radio section](https://digitallibrary.un.org/record/4003642/files/1367786_E.pdf?ln=en#page=22) dates the formation and first broadcasts of UN Radio. | Publication, translation, retransmission and local reception should be measured separately. The UNESCO example in the model concerns another service. |
| 1975, rural India | [ISRO, 25 Years of Satellite Television in India, opening account](https://www.isro.gov.in/media_isro/pdf/ResourcesPdf/SpaceIndia/publication%2824%29.pdf#page=4) reports sets in about 2,400 villages on 1 August, after early television had largely served metropolitan centres. | A shared receiver can reach several households. Neither attendance nor recall of a geography lesson is measured. |
| 1987–88, Chukotka and Alaska | [Alaska State Library, PDF pp. 3–9](https://library.alaska.gov/hist/hist_docs/docs/asl_F904_F88_1988.pdf). A letter from Lavrentiya acknowledges photographs and shares family locations. The booklet also describes a balloon initiative and gives a proposed flight timetable. | Count the reply as evidence of receipt by a correspondent. The balloon and schedule cannot prove delivery. The international date line complicates calendar labels. |
| 2026 | [ITU, pp. 2–3 and 7](https://www.itu.int/itu-d/reports/statistics/wp-content/uploads/sites/5/2026/11/ITUFactsAndFigures2026.pdf#page=13). Estimated Internet use in Africa is 52% urban and 23% rural. In Europe it is 94% and 89%. Globally the female and male estimates are 74% and 79%. | Digital access alone cannot justify equal reach. Neither offline status nor low formal schooling proves geographical ignorance. |

## Comparing the scenario with independent evidence

The [sensitivity script](../../scripts/research/access-sensitivity.mjs) calls the production horizon function for five roles, three access settings and eight dates. Each of the 95 regional scenarios has equal weight and up to seven outputs. Counts include no local report and have no population denominator. The ordinary baseline matches the independent full observer sweep.

| Year | Ordinary baseline, possible only / probable | Ordinary connected, possible only / probable | Scholar baseline, possible only / probable |
|---|---:|---:|---:|
| 1850 | 0 / 0 | 7 / 0 | 25 / 0 |
| 1900 | 54 / 0 | 164 / 0 | 218 / 0 |
| 1950 | 326 / 18 | 561 / 61 | 560 / 96 |
| 2026 | 0 / 665 | 0 / 665 | 0 / 665 |

- The [regional schedule](../../data/settlement/modern-windows.json) assigns explicit dates to 54 areas. The 41 others share 1945 and 1970, including the western Sahel, Amazonia, Siberia and northern Australia. In 1950 those 41 contribute 44 possible and zero probable pairs. Regions in the earliest group contribute 42 possible and seven probable pairs from just seven areas.
- In the OECD reconstruction for 1950, basic attainment was 91.3% in western Europe, 45.8% in East Asia, 19.7% in South and Southeast Asia and 13.4% in sub-Saharan Africa. The broad ordering gives some support to uneven access. Even the last two estimates are drawn from regions much larger than particular sites. Identical attainment in two places would not establish identical curriculum or readership.
- The [current role and distance offsets](../../src/lib/modern.ts) produce large differences in 1900. No historical series here identifies a universal 35-year scholarly lead or a five-year delay per 2,500 km. Compare ports with inland schools within the same language area before fitting these parameters.
- By 2026 the baseline and connected scenarios coincide. Restricted access suppresses the continental layer entirely, giving zero in all periods. These are scenario extremes. Neither endpoint has been validated against a representative test of geographical recognition.

**Next calibration test.** Collect school or lending-library accessions with dates, language and places named, plus evidence of actual use such as exams and annotated student maps. Withhold entire places for evaluation. Estimate access and recognition separately. Check a prediction for each role against its local evidence before using a regional proxy. A lack of surviving school records is missing data.

## Reproducing the comparators

Download the original [OECD/IISH PDF](https://www.oecd.org/content/dam/oecd/en/publications/reports/2014/10/how-was-life_g1g43e0f/9789264214262-en.pdf) and [ITU PDF](https://www.itu.int/itu-d/reports/statistics/wp-content/uploads/sites/5/2026/11/ITUFactsAndFigures2026.pdf). From the repository root with Python 3.10+ and Poppler installed, run the following commands. Local copies of the publications are not redistributed.

```sh
python3 scripts/research/modern_indicators.py /path/to/oecd.pdf /path/to/itu.pdf
npm run data:build
node scripts/research/access-sensitivity.mjs
npm run research:observers
```

The Python script checks the two edition hashes, table headers, benchmark years and each ITU chart pair before comparing all 392 cells. Use `--write` to regenerate the CSV. There are 328 observed or estimated quantitative cells, 41 quality codes and 23 blank cells. No missing value is imputed.

- **OECD-IISH-2014.** Bas van Leeuwen and Jieli van Leeuwen-Li, education chapter in *How Was Life?*, pp. 90–95, underlying Clio-Infra data. [Table 5.2](https://doi.org/10.1787/888933095723) classifies years-of-schooling data from 1 (high) to 4 (estimated). Use quality only at its own benchmarks. Do not shift it to the nearest decade. [Table 5.3](https://doi.org/10.1787/888933095742) measures at least some basic schooling, following the title and accompanying discussion for ages 15 and over. Its subtitle uses enrolment language. It should not be read as current attendance of schoolchildren. [Table 5.4](https://doi.org/10.1787/888933095761) gives average years of education. Earlier years rely on reconstruction and back-projection. The 1820 global backcast in the text stays outside the tables.
- The source groups are western Europe (WE), eastern Europe (EE), western offshoots (WO), Latin America and the Caribbean (LA), East Asia (EA), South and Southeast Asia (SSEA), Middle East and North Africa (MENA), sub-Saharan Africa (SSA) and World. The quality table puts SSA in a different column. Eastern European attainment in 2000 and 2010 is blank even though mean years are present.
- **ITU-2026.** *Measuring digital development, Facts and Figures 2026*, figures on printed pp. 3 and 7. Percent of individuals in the named subgroup using the Internet. The four series are separate marginal breakdowns. No joint female-rural percentage can be inferred. The script preserves the colour-coded bar order verified visually because text extraction can reverse the series. ITU regions, income groups and special groups overlap. Do not sum them, equate ITU Africa with OECD SSA or join either to atlas areas by label.
- The two publications retain their own attribution and terms. The CSV is a research transcription of numerical facts. Keep the publication and locator columns with any downstream subset.
