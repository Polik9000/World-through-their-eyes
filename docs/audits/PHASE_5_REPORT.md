# Phase 5 report: experiences and evidence

Branch `claude/new-session-llshao`, stacked on the merged Phase 4 (`8ac1728`). Figures come from `node scripts/metrics.mjs` and the commands listed at the end, run on 2026-12-10.

**Summary.** Two of the six priorities were delivered in substance: *Through Your Eyes 2.0* (role scenarios) and the *knowledge transmission explorer*, plus the design handoff, screenshots, an expert-review workflow and a small verification batch. The map, spatial-accuracy and journey priorities were **not delivered**. Sourcing for new maps was blocked by rate limiting (see "Blocked"), and the remaining items were not started. This report says which is which.

## Before / after

| | Phase 4 baseline | Now |
|---|---|---|
| Perspectives | 31 | 31 |
| Claims | 570 | 570 |
| `passage_supports` / `locator_confirmed` / unreviewed / `expert_reviewed` | 366 / 16 / 188 / 0 | 369 / 20 / 181 / 0 |
| Sources (`source_located` / `locator_checked`) | 108 (45 / 0) | 109 (45 / 3) |
| Features | 295 | 307 (+12: Berenike-area ports, Florence, Tana, Astrakhan, Urgench, Otrar, Almaliq, Thina) |
| Geometry quality | 31 modern outlines, 10 schematic circles | unchanged: 31, 10, plus 158 points, 98 unlocated, 7 approximate regions, 3 coastlines |
| Scenario templates / items / unsupported roles | 0 | 5 / 53 / 6 |
| Supported scenario combinations | 0 | 5 templates × their year windows × literacy and network choices; out-of-window, unsupported-literacy and unknown-network requests are refused with reasons |
| Knowledge chains / stages | 0 | 3 / 12 |
| Viewer maps / reconstructions | 5 / 0 | 5 / 0 (no change) |
| Journeys / segments | 5 / 83 | 5 / 83 (no change) |
| Timeline / claim span | 3000 BCE–2026 CE / 2480 BCE–1803 CE | unchanged |
| Unit tests | 199 (re-measured at `8ed67b7` and main `8ac1728`; the 170 in the first version of this table came from the stale header of `PHASE_4_REPORT.md`) | 245 |
| Browser checks | 92 (re-measured at main `8ac1728`; 74 was the same stale header figure) | 108 |
| Bundle | not re-measured at baseline | main 300 kB (95.8 kB gzip); ScenarioPanel 28.9 kB (8.4 gzip), ChainPanel 5.5 kB (2.0 gzip) lazy; `scenarios.json` 52 kB and `knowledge_chains.json` 10 kB load only when their panel opens |

## Implemented and tested

- **Role scenarios.** Five researched templates (Red Sea merchant-mariner of Roman Egypt, Roman reader of Pliny, Florentine factor of the Bardi, Song inspector of foreign trade, Mexica *pochteca*); sources actually read (Periplus in McCrindle, Pliny at Perseus, Pegolotti in Yule, Hirth & Rockhill's introduction, existing passage-checked claims). Seven separate evidence categories; pure deterministic engine; evidence map; two-scenario comparison; comparison with a documented individual; refusals with reasons; deep links; Czech and English. 25 unit tests plus e2e (panel, axe, deep-linked comparison, out-of-period refusal, mobile overflow). See `docs/SCENARIOS.md`. A real, evidence-based difference from changing role is documented there.
- **Knowledge chains.** Three chains with per-stage certainty classes and evidence, a gap stage in each, and an explorer panel with stage stepping, evidence inspection, "show in atlas", deep links, Czech and English. Validation rejects unknown ids, evidence-less documented stages and evidence on gap stages. Unit and e2e tests (including axe and mobile). See `docs/KNOWLEDGE_CHAINS.md`. Two chains show a documented flow of specific geographical information (Tupaia to the Endeavour's list and chart; Megasthenes to Strabo's India), and a third a documented text-to-text transfer (Zhou Qufei to Zhao Rugua).
- **Verification.** Seven Periplus claims read in McCrindle: three raised to `passage_supports` (Rhapta, East African coast, Thina), four to `locator_confirmed` with explicit partial checks. All AI-assisted, none expert.
- **Expert-review workflow:** `docs/EXPERT_REVIEW.md` and an issue template. No review was performed.
- **Design handoff and screenshots:** `docs/DESIGN_HANDOFF_CONTEXT.md`, `docs/screenshots/` (desktop atlas, mobile atlas, journey, comparison, map viewer, scenarios desktop and mobile, chain desktop and mobile, evidence inspection), reproducible with `node scripts/screenshots.mjs`.
- **Bug found by visual inspection and fixed:** on 390 px the persona and scenario modals overflowed horizontally (a long `<select>`); the old document-level overflow check could not see it because the modal clips. The check now measures the modal.

## Partly done, or tested incompletely

- Scenario evidence rests on a handful of texts per template; a template shows one author's or scholar's reach. Scenario items are AI-checked at best; the `named_individual` categories come from single authors.
- The comparison UI lists evidence differences but offers no filters or export.
- Chains are not yet linked from claims or the map: a claim does not show "part of chain X".
- Visual quality of the scenario evidence map was checked at desktop and mobile only by screenshot, not with users.
- Verification: only 7 claims were advanced, against a target of 50.

## Researched but not implemented

- A Ptolemy catalogue reconstruction (Britain or wider). Stevenson's and Berggren & Jones's coordinate tables were identified as sources but no table was transcribed.
- Moving the Waldseemüller map to the Library of Congress IIIF service (a known tile URL answers, with LoC's rights statement "free to use and reuse unless a Rights Advisory"). The viewer only supports Commons today, and the existing annotations were placed on the Commons image, so a switch needs re-checking every pin.

## Not started

- Claim-specific geometry and the spatial audit (Egypt, Mesopotamia, Levant, India, Iberia, Italy, Britain, Ferghana, Tarim, Guanahani); comparison terminology review beyond the scenario comparison; display modes (evidence / immersive / independent); post-1803 content (19th–20th century surveying, polar, ocean-floor, aerial and satellite mapping); early Mesopotamian traditions.
- New journeys (Pigafetta, further Ibn Battuta, Cook extensions, Humboldt, Zhang Qian).
- Passage checks beyond the seven above; the other 43 of the 50 targeted.
- Further chains (Pytheas, Ptolemy to al-Idrisi to Latin Europe, Polo to Fra Mauro).

## Blocked by evidence

- **Rural Moravia/Bohemia and other ordinary-person roles** (Mexica commoner, Venetian merchant, Islamic scholar with geographical literature, medieval Indian Ocean sailor, Han educated official): no source for each was read, so a template would have been invented. They are listed in the app as "Roles not offered", with the missing work stated.
- **Arrian claims (5)**: no open full text was reachable in the sandbox, so they stay unverified.
- **Chain evidence**: how Tupaia received his far-island knowledge, whether Strabo read the *Indica* himself, and who Zhou Qufei's informants were are not recorded in anything read; the chains show these as gaps.

## Blocked by technical or licensing limits

- **Wikimedia Commons API** returned HTTP 429 for every metadata request during this session (retested at the end). Image files load, but licence, size and description of Kangnido, Da Ming Hun Yi Tu, Fra Mauro, Catalan Atlas, Cantino and the Ulm Ptolemy could not be read, so none was added. Licences are not assumed.
- **Library of Congress**: search worked at first, then item pages returned a bot-challenge page and the search API a 503. LoC holds none of the six priority maps in any case (it does hold Waldseemüller 1507, which is already in the atlas). I did not try to bypass the challenge.
- **Gallica** returned 403. **David Rumsey** images are CC BY-NC-SA, unsuitable for redistribution here.
- **Dataset licence** is unchanged and still needs the owner's decision.

## Methods and honesty notes

- Scenario and chain text paraphrases sources; no quotations are fabricated. Pages and sections cited are those read. McCrindle's and Hirth's commentary was not treated as the ancient or Song author's words.
- Several scenario locators were corrected during review (Hirth page attribution; Pliny's Loeb versus Perseus numbering).
- `named in both` is used instead of "known to both"; a gap is never turned into "didn't know".
- Pronouns: the anonymous Periplus author is referred to without gendered pronouns.

## Final checks (committed state)

Commands run: `npm run data:validate`, `npm test`, `npm run build`, `npm run e2e`, `npm run research:queue`, `npm run research:report`. Results on the committed state: `data:validate` 0 errors, 3 warnings (the same three as before: two polygons without anchors, 31 modern outlines, 10 schematic circles); `npm test` 237 passed (15 files); `npm run build` OK; `npm run e2e` 105/105; research queue 201 of 570 claims awaiting passage-level checks; research report 369 passage-checked, 20 locator-confirmed, 181 unreviewed.


## Corrective review before merge (2026-12-10)

Work on the same branch and PR. Nothing from the Phase 5 roadmap was added.

### 1. Zhao Rugua

The Phase 4 date of 1242 (and existence 1200-1260) came from Hirth and Rockhill's inference from an Abbasid-caliph passage. Kolnin (2018) and Zaitsev and Kolnin (2021) give life 1170-1231 and a preface dated 4 Oct 1225. All 40 claims, the perspective, the source record, the story, the Song scenario and the Zhou Qufei chain were corrected; claim ids are unchanged. 1225 is the completion date of the book, not the acquisition date of each fact, and the surviving text comes from the *Yongle dadian* and Qing editions, so later additions cannot be ruled out. Full audit: [ZHAO_RUGUA_DATING.md](ZHAO_RUGUA_DATING.md). The Chinese originals were not read, and nothing here is expert review.

### 2-3. Scenario access and time

Three notions are now kept apart: how the author acquired the information (`acquiredVia`, informational), how a reader could reach the work (`information_access`, the only items that may be gated), and what a person knew (never asserted). `requires` was removed from all named-individual and comparable-people items; the validator now rejects it. The Roman reader of Pliny needs literacy only. The Florentine and Red Sea templates lost the gates on documented facts; the Song template was rewritten around the preface and epitaph. Each template has an `evidenceFrom` year, linked claims must be `active` at the selected year, hypothetical travel before the evidence is rejected, and superseded or lapsed claims are withheld with a reason. Eleven new regression tests cover this.

### 4. Comparison

The documentation wrongly said cross-period comparison is refused. The engine allows it (Pegolotti 1340 against Polo 1298) and this is kept: each comparison now carries a `same_period` / `cross_period` label, the years, and the possible causes (surviving sources, roles, places, historical change when cross-period). An unavailable scenario (year outside its evidence window) is still refused, which is a different case.

### 5. Chains

A new class `documented_attribution` covers a later author naming an origin without showing access or transmission. The three Megasthenes-to-Strabo stages use it and the gap stays. In the Zhao chain, the preface makes the questioning of foreign merchants documented (informants unnamed), and Kolnin's youth suggestion is a speculative stage.

### 6. Baseline discrepancy

Measured by checking out `8ed67b7` and main `8ac1728` in clean worktrees: **199 unit tests (13 files) and 92 browser checks (92/92 passed)**, identical at both commits. The earlier "170 / 74" were the figures in the header of `PHASE_4_REPORT.md`, written before the corrective review (the differences, 29 unit tests and 18 browser checks, match the regression tests that review added); the Phase 5 baseline row had used that stale header. No test was lost: there are no skipped, `only` or `todo` tests in either commit (grep found only the words in expectations), and Phase 5 added 38 unit tests (199 to 237) and 13 checks (92 to 105). This phase added 8 unit tests and 3 checks.

### 7. Design handoff

Updated; screenshots regenerated. The journey screenshot used `jt=0.5`, which is a year outside the journey, and is now `jt=1280`. `docs/screenshots/MANIFEST.json` records external request success; only the map-viewer image depends on Commons, and 2 of its 3 external requests failed in this capture.

### 8. Validation (this commit)

`data:validate` 0 errors, 3 warnings (unchanged). `npm test` 245 passed. `npm run build` OK. `npm run e2e` 108/108. `research:queue` 201/570 awaiting passage-level verification; `research:report` 369 passage-checked, 20 locator-confirmed, 181 unreviewed, 0 expert-reviewed.

### Remaining limitations and merge blockers

- No claim is expert reviewed. The dataset licence was approved by the owner after this review: CC BY 4.0 for original data and documentation, MIT for software, third-party material untouched ([../LICENSING.md](../LICENSING.md)).
- The Zhao Rugua text was not read in Chinese; later insertions into the Zhufan zhi cannot be shown or excluded.
- Roles other than five templates remain unsupported; large map, journey and 50-passage items from the first brief are still not done.
- The map-viewer screenshot has no external images in this environment.
- Blocking merge: a reviewer's approval of PR #4. The licence decision is made. No technical blocker is known.
