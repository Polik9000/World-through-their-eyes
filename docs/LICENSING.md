# Licensing

Decision recorded 2026-12-10: the repository owner approved CC BY 4.0 for the project's original historical dataset and original documentation, and MIT for the software.

| Part | Licence | Files |
|---|---|---|
| Software: `src/`, `scripts/`, `tests/`, `.github/`, build configuration | MIT | `LICENSE` |
| Original historical dataset: the project's own structure, paraphrases, classifications, notes, scenario and chain texts, verification records (`data/**` apart from the exclusions below, and the `public/data/**` files built from it) | **CC BY 4.0** | `LICENSE-CC-BY-4.0.txt` |
| Original documentation: `README.md`, `CONTRIBUTING.md`, `ROADMAP.md`, `docs/**` (including audits), the screenshots in `docs/screenshots/`, `docs/audits/atlas-review/`, `docs/audits/knowledge-model/` and `docs/audits/worldview-2/` as captures of the project's own interface | **CC BY 4.0** | `LICENSE-CC-BY-4.0.txt` |
| Third-party material | its own licence, see below | n/a |

CC BY 4.0 is the licence of the project's own contribution only. It does not relicense, and must not be read as relicensing, any third-party material. Where a third party's licence, attribution rule or redistribution restriction applies, it still applies, including to a file that mixes project and third-party content.

## How to attribute

For the original dataset or documentation, credit "World Through Their Eyes contributors", link the repository, link CC BY 4.0, and say whether you changed anything. If you reuse coordinates that came from Pleiades, also credit Pleiades (below).

## Third-party material in or used by the repo

| Material | Licence and what we do |
|---|---|
| Natural Earth outlines (`data/reference/**`, `public/data/modern_geometry.json`, `land.json`, `borders.json` derived from them) | Public domain. Not covered by our CC BY grant as such; our simplifications add nothing you must credit, but crediting Natural Earth is courteous and the interface does so. |
| Pleiades identifiers and coordinates (features that give a Pleiades id) | CC BY 3.0. Attribute "Pleiades". These coordinates keep that licence inside the dataset. |
| Perseus Digital Library and other edition texts read during verification | Read at research time only, not redistributed. Only paraphrases and short locator notes are stored. Perseus texts are CC BY-SA; if any text were copied, that licence would apply to the copy. |
| Short quotations in the data | Remain under the licence or public-domain status of the work quoted. Not relicensed. Contributors keep quotations short and cite them. |
| Cited books, translations and articles (Hirth and Rockhill, McCrindle, Yule, Kolnin, Zaitsev and Kolnin, and others) | Only cited and paraphrased. Their copyright and licences (for example CC BY 4.0 for the Kolnin and Zaitsev papers) are the authors' and publishers'. |
| Wikimedia Commons images (gallery and map viewer) | Hot-linked, not redistributed. Each file keeps its own licence and author, recorded in `data/maps.json`; check the file page before reuse. |
| MapLibre GL (BSD-3-Clause), React (MIT) and other npm dependencies | Their own licences, see `package-lock.json`. |
| National internet-use observations, `data/knowledge/internet.json` | ITU via WDI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the separate attribution below. |
| National education and literacy figures, regional ranges | Adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the source credits and changes below. |
| Basemap tiles | None; the atlas draws from bundled geometry. |

## Regional statistics in the release tree

Both input series downloaded 2026-12-26 and used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution applies to `data/knowledge/access-open.csv`, `modern-access.json` and the data bundled in the app. No endorsement is implied.

* Adapted from K.C., S. et al. (2024), [Wittgenstein Centre, Human Capital v3.2](https://dataexplorer.wittgensteincentre.org/wcde-v3/), processed by [Our World in Data](https://ourworldindata.org/grapher/world-population-level-education). [Chart metadata](https://ourworldindata.org/grapher/world-population-level-education.metadata.json). All six origin records had CC BY 4.0 and nonRedistributable false. Inspect the origins of [1167053](https://api.ourworldindata.org/v1/indicators/1167053.metadata.json), [1167058](https://api.ourworldindata.org/v1/indicators/1167058.metadata.json), [1167049](https://api.ourworldindata.org/v1/indicators/1167049.metadata.json), [1167056](https://api.ourworldindata.org/v1/indicators/1167056.metadata.json), [1167050](https://api.ourworldindata.org/v1/indicators/1167050.metadata.json) and [1167052](https://api.ourworldindata.org/v1/indicators/1167052.metadata.json). We divide the sum of the five groups with some schooling by the six adult groups together. We exclude under-15s and years after the 2020 base year. Earlier figures are reconstructions.
* Adapted from UNESCO Institute for Statistics (UIS), via World Bank, [World Development Indicators SE.ADT.LITR.ZS](https://data.worldbank.org/indicator/SE.ADT.LITR.ZS), adult literacy 15+, explicitly licensed CC BY 4.0 on that distribution. We select the latest observation in the ten years ending at each decade boundary and keep its year. No direct UIS download is bundled.
* Changes to both series include selection by ISO code, rounding percentages to four decimal places and reporting the extremes of the applicable national indicators. See [modern method](MODERN.md). Numerical country values are not estimates for individual localities.

For reproducibility use the committed extract and run `node scripts/knowledge/modern-access.mjs --check`. To review an update, save [the CSV](https://ourworldindata.org/grapher/world-population-level-education.csv) as `wic.csv` and [the WDI response](https://api.worldbank.org/v2/country/all/indicator/SE.ADT.LITR.ZS?format=json&per_page=30000) as `wblit.json` outside the repository. Check the licences again and run `node scripts/knowledge/modern-access.mjs extract DIR`. The inputs can be revised upstream. SHA-256 at retrieval was `bb5c873ac8487372c4543081f3d35e8e6c0aa778ef5cb02efce1acc2717677f4` and `beb5bd5bd311c0364f0d63d2b1c110252df28c99d895c9dd9cf856a419d65855` respectively.

### Internet context and cited documents, 27 December 2026

Adapted from **International Telecommunication Union (ITU), World Telecommunication/ICT Indicators Database** via World Bank, [World Development Indicators IT.NET.USER.ZS](https://data.worldbank.org/indicator/IT.NET.USER.ZS). That distribution specifies [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). WDI release 2026-12-16, retrieved 2026-12-27. No endorsement is implied. The bundled adaptation selects 143 country or territory codes from the existing area map, keeps 3,445 non-null annual observations for 2000–2025, and rounds percentages to one decimal place. The interface displays ranges and sample years. The figures never determine geographical knowledge.

To reproduce, save the [API response](https://api.worldbank.org/v2/country/all/indicator/IT.NET.USER.ZS?format=json&per_page=30000) outside the repository. Run `node scripts/knowledge/internet.mjs response.json > candidate.json` and compare against `data/knowledge/internet.json`. SHA-256 at retrieval was `f1eb38b9623c75f2e7e152e1b42425840436b6e6b3ce4935246d2632c69682a8` for the upstream JSON and `efb168b81b1dc358714d90c9945f0d3c668119a7a08b628c55f78a1016e7aeb6` for the extract. WDI revises past values.

The additions in `sources.json`, `legs.json`, `hubs.json`, `lineages.json` and `audiences.json` contain our own readings, coarse editorial locations and bibliographic pointers. The comparison files contain atlas output, our scoring and links. No scans, newspaper images, photographs, translations, TV material or proprietary media series are redistributed. See the [Library of Congress newspaper rights statement](https://www.loc.gov/collections/chronicling-america/about-this-collection/rights-and-access/) and the [Mitchell catalogue entry](https://www.loc.gov/item/05025256/). Other online articles and catalogues, including Papers Past, the Princeton Geniza Project, museum records and UNESCO photographs, remain external. Any new redistribution of their content needs its own rights review.

### Removed sources

We found no clear redistribution grant for the [original Barro–Lee schooling series](https://barrolee.github.io/BarroLeeDataSet/OUPProj.html), [CHAT receiver counts](https://www.nber.org/research/data/cross-country-historical-adoption-technology) or [1971 Soviet compilation](https://istmat.org/node/68928). This is an evidence gap, not a finding of infringement. [OWID 810782](https://api.ourworldindata.org/v1/indicators/810782.metadata.json) lists a copyright notice. Its 2020 figures were projections. The [old literacy composite](https://api.ourworldindata.org/v1/indicators/1271900.metadata.json) includes several licences and describes UIS differently from the [current UIS terms](https://databrowser.uis.unesco.org/terms-and-conditions). The old extract also mixed in Soviet ages 9–49. We replaced the whole extract and rebuilt all ranges. No receiver counts, Soviet tables or automatic downloads of the old sources are used. Previously published commits still contain the former files. Do not distribute those historical snapshots as a cleared release.

## Editions and reference points checked in the historical audit

- The [Cambridge article on Essex](https://doi.org/10.1017/S0268416024000183) and Chicago’s *History of Cartography* [II.1](https://press.uchicago.edu/books/HOC/HOC_V2_B1/Volume2_Book1.html) and [III.1](https://press.uchicago.edu/books/HOC/HOC_V3_Pt1/Volume3_Part1.html) carry non-commercial, no-derivatives terms. Follow the notices for each volume and illustration. The atlas records citations, facts and independent summaries. It does not include copies of the tables, plates, scans or translations.
- For the approximate modern reference point for Khānfū, credit [GeoNames, Guangzhou 1809858](https://www.geonames.org/1809858/), [CC BY](https://www.geonames.org/export/), rounded for the atlas. The [Pleshey entry](https://britishplacenames.uk/pleshey-essex-tl664145) helps locate the Essex court area. Both points are modern orientation aids. No historical boundary is derived from them.
- Credit ToposText for the rounded site coordinates of [Cyrene](https://topostext.org/place/328219PCyr) and [Olbia Pontica](https://topostext.org/place/467319UOlb). Its [data page](https://topostext.org/TT-downloads) requests attribution. The atlas does not include the ToposText gazetteer or copies of its texts.
- Bibliographic access, the right to redistribute a text or image and evidence for a claim require separate checks. A repository hosting scans may supply no licence for a modern translation. The [generated report](audits/VERIFICATION_REPORT.md) counts missing licence fields. Check the original edition, any embedded material and its credits before reuse.

## Historical Worldview and observer estimates

The [Worldview 2.0 source register](WORLDVIEW.md) distinguishes collection records, reproductions, translations and interpretations. World Through Their Eyes contributors provide the following original material.

- MIT covers drawing and projection code in `src/components/Worldview*.tsx` and `src/lib/worldview*.ts` together with the CSS and tests.
- CC BY 4.0 covers our catalogue in `data/worldviews.ts` and `data/worldviews2.ts`, the hand-composed angular sketch in `data/behaim.ts`, the documentation and our interface captures under `docs/audits/worldview-2/`. The project supplies paraphrases, short place labels, numeric observations and schematic illustrations. Historical sources retain their respective rights. We link to scans, the Taylor translation, modern reconstructions and scholarly figures. No scans, digitised facsimile textures, translated passages or image tiles from these resources ship with this mode.
- Both the modern view and the stretched Mediterranean use the atlas’s public-domain Natural Earth land layer. Babylon uses [Pleiades 893951](https://pleiades.stoa.org/places/893951) under CC BY 3.0 with the attribution above. Tenochtitlan uses the existing manual atlas point. Other comparison markers, the seven longitude controls and the catalogue search locations are rough editorial references. They are unsuitable for navigation.

The contact and modern bibliographies link the cited editions. The summaries and proposed timing windows are editorial work. The build reproduces the coarse land masks from the existing geometry and computes its own access scenarios. The statistics used by the app are credited above. No schoolbook plates or museum reproductions are shipped.

## Contributions

Contributions are accepted under the same terms as the part they change: MIT for software, CC BY 4.0 for original data and documentation. Contributors must not add material they cannot license on those terms, nor extended quotations from in-copyright texts, and must record the licence of any third-party item. If a contribution contains third-party material, mark it and its licence in the PR.

## Not legal advice

This describes the project's intent. It is not legal advice, and no lawyer has reviewed it.

### Historical Coverage 2.0

* The four additional coastal windows use the existing public-domain Natural Earth 1:10m land revision. The checksum, window bounds, clipping and rounding are in [refine_islands.py](../scripts/refine_islands.py). The shared land file drives rendering, clipping and hit testing.
* [Early schooling](../src/lib/knowledge/earlySchool.ts) contains editorial threshold dates derived from selected facts in OECD, *How Was Life? Global Well-being since 1820* (2014), ch. 5, table 5.5, p. 96, credited there to Clio-Infra ([OECD edition](https://www.oecd.org/content/dam/oecd/en/publications/reports/2014/10/how-was-life_g1g43e0f/9789264214262-en.pdf#page=98)). No table, chart or national data series is redistributed. OECD content retains its own terms.
* [Source records](../data/knowledge/sources.json) from kn-early-school through kn-hawaii-recent identify the works and locators for the [coverage audit](audits/HISTORICAL_COVERAGE_V2.md). The atlas supplies original bilingual summaries, geographic approximations and hypotheses under its existing CC BY 4.0 data licence. Third-party articles, maps, translations, photographs and scans are linked only and retain their original rights. The additional audience links reuse existing citations to Cadamosto and Brazilian decree 2054. The audit scripts use the project's MIT licence.

## Globalization 2.0

Original scenario annotations, bilingual summaries, audit tables and SVG charts follow the project's CC BY 4.0 terms. Scripts and application code use MIT. See the [source review](GLOBALIZATION.md) and [linked references](../data/knowledge/sources.json). No scans, newspaper images, translations of source passages, broadcasts or receiver series are bundled.

The optional [scenario generator](../scripts/knowledge/global-school.mjs) uses a user-supplied export of [Average years of schooling](https://ourworldindata.org/grapher/mean-years-of-schooling-long-run), indicator 809139, metadata updated 2023-07-17. Credit Jong-Wha Lee and Hanol Lee (2016), Human Capital in the Long Run, and Barro and Lee (2015), Projections of Educational Attainment, processed by Our World in Data. Only the historical estimates from 1870–1945 enter this analysis. No projections are used. CSV SHA-256 for the analysed version was `6104944de29cb135788b3924741fd91f2d959077049a2642719bd6b8ec670bf0`.

The earlier redistribution caution still applies. The repository includes only coarse editorial decisions after a minimum across countries and time and three assumed exposure thresholds. No underlying country series, school years or original tables are distributed. We make no claim to license the upstream material. Before republishing extracts, review the upstream terms separately. A separately obtained matching CSV can be checked with `node scripts/knowledge/global-school.mjs path/to/export.csv | diff - data/knowledge/global-school.json`. Build and runtime have no dependency on that export.

## Spatial Continuity

* [Natural Earth 1:110m Admin 0 countries v5.1.2](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson), [public domain](https://www.naturalearthdata.com/about/terms-of-use/). Retained Polygon and MultiPolygon coordinates, including holes, keyed by three-letter ISO_A3_EH values. No country names or sovereignty assumptions are displayed from this file. See the [de facto boundary policy](https://www.naturalearthdata.com/about/disputed-boundaries-policy/). SHA-256 6866c877d39cba9c357620878839b336d569f8c662d3cfab4cb1dbe2d39c977f.
* For stat-bands.json the attribution and restrictions of Globalization 2.0 above apply. The new editorial categories apply the same three thresholds to two consecutive estimates within one statistical unit. No years of schooling are distributed. Missing pairs use a separate code. For stat-series.json the WIC and World Bank/UIS credits and terms above apply. National ranges use the open extract, supplemented for omitted codes by the same CC BY 4.0 WIC export and adult denominator. No extra literacy series was imported.
* Offline regeneration from the three separately obtained, hash-checked files in the preceding entries and the committed access-open.csv is available with `node scripts/knowledge/spatial-data.mjs ne_110m_admin_0_countries.geojson mean-years-of-schooling-long-run.csv wic.csv`. No source downloads occur at runtime or build.
* [Research notes and locators](audits/SPATIAL_CONTINUITY.md) and source keys kn-cairo-dispatch, kn-lima-letter, kn-forks and kn-stat-map distinguish a newspaper, an archival catalogue, a site history and a geographic index. Only links, bibliographic metadata, authored summaries and editorial hypotheses were added for historical material. No scans, translations of passages or third-party map images are included. Rights in linked items remain with their holders.

## Observer atlas

The new bilingual annotations, original selections, interpretive drawings, documentation and screenshots in `docs/audits/observer-atlas/` and `docs/audits/worldview-context/` follow CC BY 4.0 for original material. Rendering, calculations and tests use MIT. Existing base-map and statistical attributions continue to apply.

- [Ebon and the six new readings](WORLDVIEW_CONTEXT.md) credit the island coordinate to GeoNames contributors under CC BY. The centre was rounded and a small click mask added. No scan or third-party drawing was bundled.
- [Local reports](LOCAL_REPORTS.md) and [continuity](LOCAL_CONTINUITY.md) document scope and reuse. Entries kn-pacific-mail, kn-pacific-cover, kn-overland-route and kn-school-philadelphia cite Smithsonian National Postal Museum and Library of Congress catalogue records. Only bibliographic details, links, facts and original commentary are used. External publications and reproductions retain their own rights.
