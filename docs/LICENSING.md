# Licensing

Decision recorded 2026-12-10: the repository owner approved CC BY 4.0 for the project's original historical dataset and original documentation, and MIT for the software.

| Part | Licence | Files |
|---|---|---|
| Software: `src/`, `scripts/`, `tests/`, `.github/`, build configuration | MIT | `LICENSE` |
| Original historical dataset: the project's own structure, paraphrases, classifications, notes, scenario and chain texts, verification records (`data/**` apart from the exclusions below, and the `public/data/**` files built from it) | **CC BY 4.0** | `LICENSE-CC-BY-4.0.txt` |
| Original documentation: `README.md`, `CONTRIBUTING.md`, `ROADMAP.md`, `docs/**` (including audits), the screenshots in `docs/screenshots/`, `docs/audits/atlas-review/` and `docs/audits/knowledge-model/` as captures of the project's own interface | **CC BY 4.0** | `LICENSE-CC-BY-4.0.txt` |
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
| Schooling, literacy and radio by country (`data/knowledge/modern-countries.csv`, and the regional ranges in `modern-access.json` computed from it) | An extract of whole decades for the countries the model needs. Not covered by our CC BY grant. **Schooling** (1,708 values): Our World in Data after Barro and Lee (2015) and Lee and Lee (2016). The processing by Our World in Data is CC BY 4.0. The original data can be downloaded freely, but carries the notice “2021 by Robert J. Barro and Jong-Wha Lee” and no open licence. **Literacy** (608 values): Our World in Data after UNESCO (CC BY 3.0 IGO), Buringh and van Zanden (CC BY 4.0) and van Zanden et al. (CC BY 4.0). **Radio** (639 values): the CHAT dataset of Comin and Hobijn (2009), published by the NBER without a stated licence. Credit these authors and check their terms before you reuse the figures elsewhere. |
| Literacy in the Soviet republics (`data/knowledge/soviet-literacy.csv`) | Fifty figures typed in from a census table printed in Moscow in 1971. Cite the volume. |
| Basemap tiles | None; the atlas draws from bundled geometry. |

## Historical Worldview and observer estimates

The schematic plates are original SVG drawing code in `src/components/WorldviewPlates.tsx`. Their catalogue in `data/worldviews.ts` contains original descriptions, locators and external links. The beta does not bundle third-party scans. Modern comparison uses the existing Natural Earth mask and, where specified, Pleiades points with the attribution above.

The contact and modern bibliographies link the cited editions. The summaries and proposed timing windows are editorial work. The build reproduces the coarse land masks from the existing geometry and computes its own access scenarios. The figures on schooling, literacy and radio are an extract with the terms listed above. No schoolbook plates or museum reproductions are shipped.

## Contributions

Contributions are accepted under the same terms as the part they change: MIT for software, CC BY 4.0 for original data and documentation. Contributors must not add material they cannot license on those terms, nor extended quotations from in-copyright texts, and must record the licence of any third-party item. If a contribution contains third-party material, mark it and its licence in the PR.

## Not legal advice

This describes the project's intent. It is not legal advice, and no lawyer has reviewed it.
