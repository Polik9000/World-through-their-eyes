# Phase 2 report

Figures were taken from the build on 2026-12-09. "Tested" means covered by an automated test that passed in this session (106 unit/data tests, 40 browser checks); nothing was tested on real mobile devices or with assistive technology.

## Before / after
| | Before | After |
|---|---|---|
| Perspectives | 11 (4 civilisations, 3 individuals, 2 communities, 1 social group, 1 aggregate) | 12 (4 civilisations, 4 individuals, 2 communities, 1 social group, 1 aggregate) |
| Claims | 255 | 264 (1 duplicate removed, Herodotus +10, others re-pointed) |
| Features | 76 | 79 |
| Sources / events / transmissions / gallery maps / reconstructions | 77 / 33 / 14 / 6 / 3 | unchanged |
| Time span of claims | — | 440 BCE – 1520 CE (perspectives span 800 BCE – 1600 CE) |
| Claims with passage-level check | 0 | 32 (`passage_supports`); 1 `locator_confirmed`; 231 `unreviewed`; **0 expert-reviewed** |
| Unit/data tests | 48 | 106 |
| E2E | script, not in CI | 40 checks, in CI |
| Czech | partial | complete (test-enforced) |
| JS | 1 chunk, ~1.3 MB | app 237 kB + MapLibre 1,056 kB (gzip 76 + 286 kB) |

Features by geometry quality: 23 points, 3 coastlines, 3 approximate regions, 31 modern reference outlines, 15 schematic circles, 4 unlocated (the rest of the 79 are not graded, unlocated/mythical).

## Implemented and tested
- Claim-level verification model, validator rules, UI badges, AI-never-expert rule (unit + e2e).
- Corrected temporal semantics: bounds vs start, inferred/possible/lapsed states, retrospective testimony, persistence, end kinds (unit tests in `resolve-temporal`).
- Comparison relations and summary panel; absence never read as ignorance (unit + e2e).
- Inline geometry and quality grading; dashed approximate outlines; geometry build (data validation + e2e check for Anatolia).
- Coverage panel and statistics (unit + e2e); fog-of-war toggle (e2e); globe toggle (e2e: toggles without console errors).
- Perspective filter; Czech translation completeness; verification-batch applier (`verification.test.ts`).
- CI workflow: validate, test, build, Chromium e2e, reproducibility check of the research queue and report. **Not yet executed on GitHub** (nothing has been pushed); the same steps passed locally.

## Implemented, not (or only lightly) tested
- Visual quality of the globe and fog on real devices; mobile layout beyond the overflow and bottom-sheet checks.
- Czech wording quality (completeness tested, language not reviewed by a native speaker).
- Accessibility (no axe run, no screen-reader pass).
- Research scripts against live services (they ran once; no mocked tests): Pleiades check, probe, Perseus reader.

## Partial
- Verification: 32 of 264 claims checked at passage level, only against Godley's Herodotus, Bostock–Riley's Pliny and Perseus's Virgil. Most claims remain unreviewed.
- Geometry: 3 approximate regions and several points/lines replaced the worst cases; 31 modern outlines and 15 circles remain, flagged in-app and by the validator.
- Global expansion: one new individual (Herodotus). Coverage is still Eurasia/Mediterranean-centred.
- Statistics: documented-feature counts and a coarse grid only. A "% of Earth known" figure is deliberately not computed.

## Researched, not implemented
New civilisations, Polynesian and Andean/Mesoamerican perspectives, social-group exploration, claim editor, transmission-network upgrades, PWA — see [../EXPANSION_RESEARCH.md](../EXPANSION_RESEARCH.md).

## Blocked or unverified
- Expert review: needs human reviewers.
- Dataset licence: needs the owner's decision.
- World Historical Gazetteer (404), Gallica (403): not usable from this environment. Library of Congress timed out (unverified).
- Han/Zhang Qian verification: ctext is reachable but the Shiji passage was not read, so Han claims stay unreviewed.

## Findings from verification (examples)
Pliny's Scandinavia size was overstated; the Canary Islands expedition was recorded as visited though the passage reports it indirectly; the Seres date rests on Virgil, not Pliny; Herodotus's Tyre visit is his own testimony. Details: [VERIFICATION_REPORT.md](VERIFICATION_REPORT.md).

## Honesty notes
- The verified share (32/264, 12%) is low on purpose; claims were only upgraded after reading the passage, and several were corrected rather than confirmed.
- `passage_supports` was done by an AI assistant reading public-domain editions. It is not scholarly review.
- Counts of claims per perspective are not a measure of historical knowledge; they reflect what has been entered and checked.
