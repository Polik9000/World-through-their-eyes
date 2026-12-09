# Phase 3 report

Figures were taken from the build on 2026-12-09 (`node scripts/metrics.mjs`, `npm run build`). "Tested" means covered by an automated check that passed in this session: **150 unit/data tests** and **74 browser checks** (including axe-core scans of the base map, journey mode, historical viewer, persona panel and story card). Nothing here has been reviewed by a historian; no claim is expert-reviewed.

## Before / after
| | Before (start of Phase 3) | After |
|---|---|---|
| Perspectives | 12 (4 individuals) | 14 (6 individuals: + Marco Polo, + Antonio Pigafetta) |
| Claims | 264 | 307 (+33 Polo, +10 Pigafetta) |
| Claims with passage-level check | 32 | 75 (`passage_supports`; 231 still `unreviewed`; **0 expert-reviewed**) |
| Knowledge types (visited / reliable / indirect / legendary / misconception) | 112 / 51 / 48 / 8 / 17 | 137 / 64 / 51 / 9 / 18 |
| Features | 79 | 117 (38 new places, all with a stated approximate position) |
| Features by geometry quality | 23 points, 31 modern outlines, 15 schematic circles | 59 points, 31 modern outlines, 15 schematic circles (unchanged) |
| Sources | 77 (3 source_located) | 79 (6 source_located: + Polo, Pigafetta, Yule's notes) |
| Journeys / segments | 0 / 0 | 1 / 30 |
| Historical maps with annotations | 0 | 3 (11 annotations) |
| Stories | 0 | 4 (18 steps) |
| Persona engine | none | pure engine, 8 unit tests (+1 URL test) |
| Unit/data tests | 106 | 150 |
| Browser checks | 40 | 74 |
| JS | app 237 kB + MapLibre 1,056 kB | app 272 kB + MapLibre 1,056 kB; panels split out (Story 3 kB, Viewer 7 kB, Persona 7 kB); journeys, world maps and stories are separate lazy JSON files (25 / 10 / 7 kB) |
| `atlas.json` | — | 489 kB |

The app chunk grew by about 35 kB (about 11 kB gzip) because Journey mode is wired into the main map.

## Implemented and tested
- **Journey mode** with a structured route model: itinerary (stops, segments) kept apart from knowledge (claims); stop presence (attested present / route-inferred / reported / rumour); segment route certainty and timing kind; validator rules; playback with an `approximate` flag; deep links; lazy loading. Reference journey: **Marco Polo, 1271–1295**, 30 stops and 30 segments, 33 claims read against Yule's translation (Gutenberg #10636/#12410). **No segment has geometry**: legs are dashed straight connectors whose dash pattern encodes certainty, never presented as real routes. Disputed episodes (Yangzhou, Xiangyang) are off-route and marked disputed.
- **Historical world viewer**: Hereford, al-Idrisi (south at top) and Waldseemüller (1507). Each is shown in its own normalised image space with pan, zoom (buttons, wheel, keyboard), cited annotations, a modern-equivalent field, and a four-way identification label (legible label / inferred from position / disputed / no modern equivalent). Side-by-side comparison of two maps. No warping or georeferencing: `transformPolicy` is `none` and the validator requires the gallery entry to say no overlay. Pin positions were checked visually against copies fetched from the same `Special:FilePath` URLs the app requests (same file sizes or aspect ratios as the declared dimensions: Hereford 600×678, Idrisi 1280×1395 ratio, Waldseemüller 1920×1063); they were not checked in the running app, because a sandbox browser could not load Commons images.
- **Through Your Eyes persona prototype**: pure engine (`src/lib/persona.ts`), five evidence categories (direct, community, scholarly generalisation, plausible estimate, known unknown), unsupported combinations reported as unavailable with a reason (outside the period, aggregate, no evidence), home-place lookup, two-persona comparison, deep links.
- **Explore History**: four stories built only from existing claims, annotations and personas. The validator rejects missing claims, claims of another perspective, claims that start after the step year and text-only steps.
- **New individual: Antonio Pigafetta** (10 claims, 7 places, passage-checked against the 1874 translation). The Canary water-tree marvel is recorded as a report he repeats, not a visit.
- **Discovery**: perspective filters by kind with claim counts; first-visit intro with three ways in.
- **Deep links**: `j`, `jt`, `jv`, `js` (journeys); `wm`, `wa` (maps); `pe`, `peb` (personas); `st`, `ss` (stories). Phase 2 links still decode (tested). The existing share button copies the current URL.
- **Accessibility**: axe-core serious/critical scans of the base map, journey mode, viewer, persona panel and story card all pass. One contrast failure found during the journey work (`opacity` on past stops) was fixed. Keyboard operation of the viewer is tested for zoom only.
- **Performance**: journeys, world maps and stories are separate lazy-loaded files; three panels are lazy chunks.
- **i18n**: every new UI string exists in English and Czech (parity test-enforced). Story texts and map annotations are English only.

## Implemented, not (or only lightly) tested
- Drag-panning and wheel-zooming in the viewer (pointer events) were not exercised in the browser tests; keyboard zoom and deep links were.
- Image loading from Wikimedia in the viewer: the e2e suite stubs Commons with a 1 px image, so annotation alignment was checked by drawing the pins on downloaded copies, not in the app. In a one-off run without the stub, the images did not load in the sandbox browser (rate limiting or proxy), so in-app alignment is unverified.
- Mobile layout of the story card and intro card was not screenshotted.

## Partial
- **Continued claim verification.** All 43 new passage checks are on the new Polo and Pigafetta claims. The 231 previously unreviewed claims are untouched; the research queue was regenerated but not worked through.
- **Content.** Two new individuals and 43 new claims, concentrated on Latin-European travellers. This is far short of the target of six collective perspectives and five individuals.
- **Geometry.** New places are all points (59 of 117 features), but the 31 modern country outlines and 15 schematic circles that Phase 2 flagged are **unchanged**; the validator still warns about both. Positions of new points are approximate and not checked against Pleiades or GeoNames.
- **Persona templates.** The engine regroups claims by evidence quality only. There are no authored templates for roles (merchant, woman, clergy) because the atlas holds no sourced claims for them.
- **Stories.** Four stories, all anchored in Latin Europe and the Hereford/Idrisi/Waldseemüller maps.
- **Discovery.** Kind filter, claim counts and an intro exist. "Related" and "featured" content lists do not.

## Researched, not implemented
- A second journey for Pigafetta/Magellan: the Gutenberg text is read and a chronology table exists (1519–1522), but the translation has no chapter numbers and sea routes would need geometry that we do not have; it is only represented as claims and a story.
- Georeferencing Waldseemüller from its printed graticule (possible in principle; no control points collected).
- Ptolemy's world map, Fra Mauro and the Catalan Atlas as further viewer maps (sources are in `data/sources.json`, unreviewed).

## Blocked or unverified
- Every new passage check is by an AI reader and recorded as `passage_supports`, never expert review. Locators for Pigafetta are the opening words of a passage because the edition is unnumbered.
- The Yule edition numbers locators for Polo; manuscript traditions diverge, and whether Polo reached China is debated (recorded in the perspective note).
- Image licences are read from the Commons API and must be confirmed on each file page.
- CI has not run on GitHub (see the pull request).

## Not started
- New collective perspectives for Africa, the Americas, Oceania and South/Southeast Asia (no sources have been read for them; inventing them would be fabrication).
- Timeline extension toward 3000 BCE: no data exists for it, so the range was not widened. The coverage panel still reports 800 BCE–1600 CE honestly.
- A transmission-explorer upgrade beyond the Phase 2 version.
- Display modes (Evidence / Immersive / Historical) beyond the existing Known / Reconstruction / Actual modes.
- Offline PWA, claim editor, expert-review workflow.

## Honesty notes
- Marco Polo's perspective records what the book says. "Visited" is used only where the text states the author's presence; the same book's route descriptions are `reliable` with presence not asserted.
- Segment times are editorial or interpolated unless the passage dates them; each carries a timing kind and an uncertainty.
- A feature's position in the viewer is the position on an image, not a longitude and latitude. Hereford is marked symbolic.
- The research queue and verification report were regenerated; reproducibility is checked in CI.
