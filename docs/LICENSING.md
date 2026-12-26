# Licensing

Decision recorded 2026-12-10: the repository owner approved CC BY 4.0 for the project's original historical dataset and original documentation, and MIT for the software.

| Part | Licence | Files |
|---|---|---|
| Software: `src/`, `scripts/`, `tests/`, `.github/`, build configuration | MIT | `LICENSE` |
| Original historical dataset: the project's own structure, paraphrases, classifications, notes, scenario and chain texts, verification records (`data/**` apart from the exclusions below, and the `public/data/**` files built from it) | **CC BY 4.0** | `LICENSE-CC-BY-4.0.txt` |
| Original documentation: `README.md`, `CONTRIBUTING.md`, `ROADMAP.md`, `docs/**` (including audits), the screenshots in `docs/screenshots/` and `docs/audits/atlas-review/` as captures of the project's own interface | **CC BY 4.0** | `LICENSE-CC-BY-4.0.txt` |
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
| Basemap tiles | None; the atlas draws from bundled geometry. |

## Editions and reference points checked in the historical audit

- The [Cambridge article on Essex](https://doi.org/10.1017/S0268416024000183) and Chicago’s *History of Cartography* [II.1](https://press.uchicago.edu/books/HOC/HOC_V2_B1/Volume2_Book1.html) and [III.1](https://press.uchicago.edu/books/HOC/HOC_V3_Pt1/Volume3_Part1.html) carry non-commercial, no-derivatives terms. Follow the notices for each volume and illustration. The atlas records citations, facts and independent summaries. It does not include copies of the tables, plates, scans or translations.
- For the approximate modern reference point for Khānfū, credit [GeoNames, Guangzhou 1809858](https://www.geonames.org/1809858/), [CC BY](https://www.geonames.org/export/), rounded for the atlas. The [Pleshey entry](https://britishplacenames.uk/pleshey-essex-tl664145) helps locate the Essex court area. Both points are modern orientation aids. No historical boundary is derived from them.
- Credit ToposText for the rounded site coordinates of [Cyrene](https://topostext.org/place/328219PCyr) and [Olbia Pontica](https://topostext.org/place/467319UOlb). Its [data page](https://topostext.org/TT-downloads) requests attribution. The atlas does not include the ToposText gazetteer or copies of its texts.
- Bibliographic access, the right to redistribute a text or image and evidence for a claim require separate checks. A repository hosting scans may supply no licence for a modern translation. The [generated report](audits/VERIFICATION_REPORT.md) counts missing licence fields. Check the original edition, any embedded material and its credits before reuse.

## Historical Worldview and observer estimates

The schematic plates are original SVG drawing code in `src/components/WorldviewPlates.tsx`. Their catalogue in `data/worldviews.ts` contains original descriptions, locators and external links. The beta does not bundle third-party scans. Modern comparison uses the existing Natural Earth mask and, where specified, Pleiades points with the attribution above.

The contact and modern bibliographies link the cited editions. The summaries and proposed timing windows are editorial work. The build reproduces the coarse land masks from the existing geometry and computes its own access scenarios. It ships no OECD tables, schoolbook plates or museum reproductions.

## Contributions

Contributions are accepted under the same terms as the part they change: MIT for software, CC BY 4.0 for original data and documentation. Contributors must not add material they cannot license on those terms, nor extended quotations from in-copyright texts, and must record the licence of any third-party item. If a contribution contains third-party material, mark it and its licence in the PR.

## Not legal advice

This describes the project's intent. It is not legal advice, and no lawyer has reviewed it.
