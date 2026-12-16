# World Through Their Eyes

**What did people in the past know about the world — and what did they only imagine?**

World Through Their Eyes is an interactive historical atlas of documented geographical knowledge, beliefs and misconceptions. Explore the world through the perspectives of civilizations, communities, travellers and historical individuals, from ancient Egypt to the early nineteenth century.

**[Explore the atlas →](https://polik9000.github.io/World-through-their-eyes/)** · English / Čeština · Desktop and mobile · Free to explore

> **Public beta — research dataset in progress.** The atlas is available to explore, but it is not an authoritative historical reference. Every claim has a source and locator; the quality and extent of verification vary. No claim has been reviewed by a qualified human expert. Feedback and corrections are welcome.

## Preview

Rome and Han China compared in the same year (100 CE). Coloured areas show kinds of documented evidence; grey means the dataset holds no relevant evidence, not that people did not know the place. A second preview shows Marco Polo's documented journey on a phone.

<p>
  <img src="docs/readme/compare-rome-han-100ce.jpg" alt="Atlas comparing Han China and Rome in 100 CE side by side on two maps, with the timeline at the bottom" width="640">
  <img src="docs/readme/journey-marco-polo-mobile.jpg" alt="Marco Polo's journey across Eurasia on a phone-sized atlas screen" width="190">
</p>

In the atlas, open **Discover → Start here** for a ready-made Rome and Han China comparison or the Marco Polo journey. The screenshots are real captures of the atlas in its working-version state.

## Explore

- **Choose a perspective and year:** compare geographical knowledge across societies and centuries. Move the timeline or play it to see the documented record change.
- **Place a figure on the map:** drop the figure anywhere, pick a year and a role (ordinary inhabitant, merchant or traveller, official, scholar or reader). The perspective is derived automatically: the atlas shows who lived there (a settlement and culture layer covering the inhabited world from 3000 BCE to 2026 CE), what surviving sources document that society knowing, and, in the default *probable reconstruction* mode, clearly marked **estimates** of what an ordinary local person probably knew. *Documented only* mode removes every estimate. Where nobody lived (open sea, ice, a place before its settlement) there is no perspective and the app offers the nearest inhabited place; it never keeps a previous perspective. Estimates are a model, not records: see [docs/LOCAL_PERSPECTIVE.md](docs/LOCAL_PERSPECTIVE.md) (English and Czech) for method, tiers, sources, coverage and known gaps. *(Česky: panáček se kamkoli na světě a v libovolném roce automaticky stane místním obyvatelem; odhady jsou vždy označené a režim „Pouze doložené“ je odstraní.)*
- **Inspect the evidence:** select a place for a short explanation, uncertainty, source references and the full research record. Copy a link or citation to revisit the evidence.
- **Compare perspectives:** see two perspectives side by side or as an overlay, at the same or different dates.
- **Follow journeys:** explore Marco Polo, Ibn Battuta, Faxian, Xuanzang and James Cook through documented stops and schematic connectors.
- **Discover historical maps, stories and knowledge chains:** inspect annotated reproductions in their original image space and explore how information was recorded and transmitted.
- **Choose a map view:** Equal Earth overview, detailed MapLibre map and globe; light and dark themes; shareable deep links; Czech and English interface and dataset translations.

### What changes after 1800?

Open the figure details to compare **access by role**, **no access** and **additional access** to selected reports. Try a scholar in Philadelphia in 1791, then the same place in 2026. The post-1800 layer models regional populations in five periods. Its travel scales and news channels are uncertain reconstructions. The separate historical claim corpus still ends in the early 19th century.

V podrobnostech panáčka vyzkoušejte změnu přístupu ke zprávám. Po roce 1800 atlas pracuje s obecnými regionálními scénáři. Režim „Pouze doložené“ tak může zobrazit prázdnou mapu. [Výsledky, zdroje a omezení](docs/audits/FIGURE_2026.md).

## How to read the map

| Mode | What it shows |
|---|---|
| Known world | Documented categories of knowledge: visited, reliable, indirect, mentioned, legendary, misconception and documented-unknown. |
| Reconstruction | Labelled modern reconstructions or independent cosmological diagrams, not authentic maps. |
| Actual world | Modern reference geography, not historical political borders. |
| Transmission | Evidence and uncertainty about how information moved. |
| Compare | Two perspectives or periods, side by side or overlaid. |
| Journey | Documented stops and schematic connectors, not reconstructed exact routes. |

**Grey does not mean ignorance.** It means the selected dataset has no relevant evidence for that place and perspective at that time. The coloured areas show different kinds of evidence, not territory controlled by a civilization or a precise boundary of what everyone knew. Approximate, coastal and local geometries are distinguished where the evidence allows.

The figure combines three separate layers (settlement, documented knowledge, labelled estimates); estimates are never presented as records, and they are not a reconstruction of a real person's mind. Five researched role templates keep documented facts, conditional access, hypotheses and missing evidence separate. Where the required evidence is absent, the atlas explains the limitation instead of generating an answer. Estimates depend on where exactly the figure stands (reach scaled by way of life and role), never include places before they were settled or linked, never treat open sea as land, and never present one named person's record as what a typical person knew. Details: `docs/LOCAL_PERSPECTIVE.md`. / Odhady závisí na přesné poloze panáčka, nezahrnují místa před jejich osídlením, otevřené moře není pevnina a záznam o jednom člověku se nevydává za znalost typického člověka.

## Dataset at a glance

Snapshot from 16 December 2026.

| Content | Count |
|---|---:|
| Perspectives (including the aggregate perspective) | 31 |
| Historical claims | 570 |
| Geographical features | 307 |
| Atlas sources | 154 |
| Settlement areas / dated information channels | 95 / 36 |
| Historical events | 33 |
| Transmission records | 14 |
| Historical map gallery entries / annotated viewer maps | 8 / 5 |
| Journeys / guided stories | 5 / 7 |
| Researched role scenarios / knowledge chains | 5 / 3 |

The current claim chronology extends approximately from 2480 BCE to 1803 CE. Coverage is uneven; selecting a year within the timeline does not imply that relevant claims exist for that year.

### Evidence and verification

| Claim verification level | Claims |
|---|---:|
| Passage checked with AI assistance | 369 |
| Locator confirmed only | 20 |
| Unreviewed | 181 |
| Expert reviewed | 0 |

An AI-assisted passage check does not guarantee every aspect of a claim is established by its source. Dates, place identification, classification and scope can remain uncertain. The verification record describes the individual checks and limitations. **201 claims still await passage-level verification** (including the 20 locator-confirmed claims).

The dataset is Eurasia-centred, with more limited evidence for Africa, the Americas and the Pacific. Some geographical shapes are approximate modern outlines or schematic circles. Historical reproductions are currently loaded from external Wikimedia Commons URLs and may fail to load. The Czech dataset text is a translation overlay; consult the cited original editions for research.

See the generated [verification report](docs/audits/VERIFICATION_REPORT.md), [historical methodology](docs/HISTORICAL_METHODOLOGY.md), [research workflow](docs/RESEARCH_WORKFLOW.md) and [expert-review guide](docs/EXPERT_REVIEW.md).

## Development

Requires Node.js 20+. No API keys or basemap tile service are needed. The atlas uses React, TypeScript, Vite, MapLibre GL and D3 Geo over local GeoJSON. Historical map images are external; the rest of the map does not require a tile server.

```bash
npm ci
npm run dev               # builds data and starts the development server
npm run check             # data validation, unit tests and production build
npm run e2e:install       # install Chromium once
npm run e2e               # browser checks against the production build
npm run research:queue    # regenerate the passage-verification queue
npm run research:report   # regenerate the verification report
```

The PR #10 verification report recorded 257 passing unit tests and 123/123 browser checks. GitHub Actions runs data validation, tests, production build and accessibility checks; consult the current [CI runs](https://github.com/Polik9000/World-through-their-eyes/actions) for the latest commit.

Generated reference geometry is committed. To rebuild it, use Python 3, Shapely and the Natural Earth files obtained by `scripts/fetch_reference.sh`, then run `python3 scripts/build_geometry.py` followed by `python3 scripts/refine_islands.py` and `npm run data:build`. See [architecture](docs/ARCHITECTURE.md).

## Feedback and contributions

Found an inaccurate claim, translation, missing source or confusing interaction? Please [open an issue](https://github.com/Polik9000/World-through-their-eyes/issues/new). Include the shareable atlas URL, the perspective and year, what you expected, and a relevant source or screenshot if possible.

Historical corrections and contributions are especially welcome. Edit JSON under `data/`, preserve identifiers and cite precise source locators. Years are signed integers (−44 = 44 BCE); there is no year zero. See [CONTRIBUTING.md](CONTRIBUTING.md), [data model](docs/DATA_MODEL.md) and [historical data standards](docs/HISTORICAL_DATA_STANDARDS.md).

## Project status and documentation

The main atlas, redesigned interface and initial beta usability fixes are in production. Public feedback, real-device and screen-reader testing, and scholarly review remain ongoing work.

- [Roadmap](ROADMAP.md)
- [Phase 6 integration and review](docs/audits/PHASE_6_REPORT.md)
- [Simulated-user usability audit](docs/audits/PERSONA_USABILITY_2026-12.md)
- [Role scenarios](docs/SCENARIOS.md) and [knowledge chains](docs/KNOWLEDGE_CHAINS.md)
- [Research sources](docs/RESEARCH_SOURCES.md), [source verification guide](docs/SOURCE_VERIFICATION_GUIDE.md) and [licensing](docs/LICENSING.md)

## Licences

Software: [MIT](LICENSE). Original historical data and documentation: [CC BY 4.0](LICENSE-CC-BY-4.0.txt). Third-party materials keep their own licences and are not relicensed. Natural Earth reference geometry is public domain; Pleiades coordinates retain CC BY 3.0. The gallery's eight Wikimedia Commons images are recorded as seven public-domain files and one CC0 file; check the original file page and attribution before reuse. See [licensing and attribution](docs/LICENSING.md).

Credit original data and documentation to **World Through Their Eyes contributors**, link this repository and the licence, and identify any changes.
