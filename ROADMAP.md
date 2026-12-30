# Roadmap

Development branch snapshot, **30 December 2026**. The public beta follows the last deployment of the main branch.

The atlas is deployed and suitable for exploratory use. Software readiness and historical verification are separate: no claim has received qualified human expert review. The beta is a starting point for feedback, not a declaration that all historical data are correct or complete.

## Completed milestones

| Phase | Result |
|---|---|
| 1 — Atlas foundation | Interactive perspectives, timeline and map. |
| 2 — Evidence and accuracy | Per-claim verification, coverage distinctions, improved knowledge resolver. [Report](docs/audits/PHASE_2_REPORT.md) |
| 3 — Exploration | Journeys, annotated historical maps, stories and personal evidence lookup. [Report](docs/audits/PHASE_3_REPORT.md) |
| 4 — Global expansion | 31 perspectives, 570 claims, broader chronological and geographical coverage, overseas-territory geometry fix. [Report](docs/audits/PHASE_4_REPORT.md) |
| 5 — Research features | Five role scenarios, three knowledge chains, expert-review workflow, design handoff and licensing decision. [Report](docs/audits/PHASE_5_REPORT.md) |
| 6 — UX integration | Approved interactive design adapted into production; Equal Earth overview, contextual navigation, progressive evidence and mobile improvements. PRs #5–7 merged. [Report](docs/audits/PHASE_6_REPORT.md) |
| 7 — Beta preparation | Figure on the map, shared roles, Czech dataset overlay and usability fixes in PRs #8–11. Initial simulated-user and browser testing completed; real-user feedback and further validation remain open. [Audit](docs/audits/PERSONA_USABILITY_2026-12.md) |

## Observer atlas · under review

[Results, scripts and limitations](docs/audits/OBSERVER_ATLAS.md) · [Worldview selection](docs/WORLDVIEW_CONTEXT.md) · [Local audiences](docs/LOCAL_REPORTS.md)

- The branch adds twelve entry points into the live map, six interpretive drawings, local reports, and a separate list of evidence for other people. The statistical model stays opt-in.
- Prioritise local school records in West Africa, Belarus and Ethiopia. Review switches between national series, pressure-test finer changes away from the border and measure exclusions alongside improvements.
- Seek records after 1800 for Cape and Andean audiences. Track losses annually through the end of the proposed generation. Do not extend an interval solely to lower a discontinuity count.
- Check professional access to Latin sources, including Vinland, against actual circulation. Review the reach of printed works across Algeria and Iran. Seek community and specialist input for the Marshall Islands, Catawba and Bamum drawings.
- Repeat the test on new rural and coastal samples, with independent human assessment of historical plausibility. The current controls now form part of the regression suite.

## Current beta priorities

- Collect feedback from real visitors, students, educators and historians; distinguish observed real-user issues from simulated persona findings.
- Test the deployed interface on physical phones, including small screens and landscape, and conduct a screen-reader review.
- Fix reproducible usability and accessibility regressions before adding major features. Remaining items from the simulated-user audit include timeline event clustering, regional filtering in comparisons, and pattern cues in the legend.
- Keep promotional examples and screenshots consistent with the production interface. Use the existing evidence caveats; do not imply expert verification.
- Maintain data validation, regression tests and GitHub Pages deployment. The PR #10 report records 257 unit tests and 123 browser checks; use [Actions](https://github.com/Polik9000/World-through-their-eyes/actions) for current results.

## Historical research and trust — ongoing highest content priority

- Follow up the [historical integrity audit](docs/audits/HISTORICAL_INTEGRITY.md). Verify the claims awaiting passage-level checks in the risk-ranked [research queue](data/research/queue.json). The [current counts](README.md#evidence-and-verification) include claims with only a locator confirmed. Start with interpretive claims and claims labelled secure.
- Seek qualified human expert review of AI-assisted passage checks and other claims. Follow [the expert-review workflow](docs/EXPERT_REVIEW.md).
- Locate the sources marked unreviewed in the [generated verification report](docs/audits/VERIFICATION_REPORT.md). Improve precise locators, chronology, identification and the treatment of conflicting interpretations.
- Retain the distinction between absent evidence, documented ignorance, uncertainty, legends and misconceptions.
- Check approximate place coordinates (including Phase 5 ports and Silk Road towns) against appropriate gazetteers.
- Expand researched role templates only when sources support them: Moravia/Bohemia, Venetian merchants, Islamic scholars, Indian Ocean sailors, Han officials, Mexica commoners, clergy, women and farmers.
- Review historical image file pages and attribution before redistribution. The Commons API licence names have been rechecked, but offline reproduction import is not complete.

## Geography and coverage

- Replace remaining modern-country outlines and schematic circles with evidence-appropriate points, coasts, routes or defensible regions where possible. See [geometry audit](docs/audits/GEOMETRY_AUDIT.md).
- Improve claim-specific geography for Egypt, Mesopotamia, Levant, India, Iberia, Italy, Britain, Ferghana, Tarim and Guanahani.
- Extend coverage of Africa, the Americas, Pacific, southern hemisphere, Central Asia, South and Southeast Asia, including Maya, Taíno and Tasman perspectives when relevant sources have been read.
- Add more individuals and social groups with explicit evidence categories.
- Expand beyond the existing approximately 2480 BCE–2008 CE claim chronology only when evidence supports the expansion (including polar exploration, surveys, ocean-floor mapping, aerial and satellite knowledge).

## Future product work

These are candidates, not commitments or release blockers for the current beta.

- Extend the five existing journeys with Pigafetta/Magellan, Zhang Qian, Humboldt and additional Ibn Battuta/Cook legs; use sourced route geometry only where justified.
- Add knowledge chains for Pytheas, Ptolemy → al-Idrisi → Latin Europe, Polo → Fra Mauro and Arabic geography into Latin Europe.
- Add per-claim links from the atlas to relevant role scenarios and knowledge chains.
- Extend the historical map collection (Kangnido, Da Ming Hun Yi Tu, Fra Mauro, Catalan Atlas, Cantino, Ulm Ptolemy) with verified provenance and annotations.
- Reconstruct Ptolemy's catalogue in its own coordinate space from appropriate editions; investigate the Library of Congress IIIF Waldseemüller reproduction.
- Integrate optimized offline reproductions when licences, source identity and annotation alignment have been checked. Consider an offline PWA separately.
- Optional historical-border layer and carefully justified georeferenced overlays, with explicit distortion/knowledge caveats.
- Evidence, immersive and independent historical presentation improvements; a browser-based claim editor; further translations; World Historical Gazetteer synchronization when accessible.

## Standing decisions

- No claim is invented to fill a geographical or chronological gap.
- Historical research, source verification and user-interface improvements are tracked separately.
- Software is MIT; original data and documentation are CC BY 4.0 (owner decision, 10 December 2026). Third-party licences remain in force. [Licensing](docs/LICENSING.md)
- The public atlas is a living project. Prioritize user feedback and verified evidence over feature count.
