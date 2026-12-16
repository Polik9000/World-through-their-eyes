# Local perspective: reproduction, causes, results

## Reproduction before the change

Playwright drove the pre-change build (`scratchpad` script; screenshots `docs/screenshots/local-perspective/before-*.png`; after: `after-*.png`).

| Step | Observed (before) |
|---|---|
| Figure at Athens, 400 BCE | status `none`: Athens was not an anchor (anchors: Rome, Han, Thebes, Assur, Tenochtitlan, Cusco); header stayed on the previously chosen perspective |
| Figure moved Greece → Chicago / Oregon / Texas, 1400 | header stayed **Ancient Greece**; map greyed (`.stage.fig-stale`); empty-state "Not modelled at this date. Ancient Greece is only modelled for 800 BCE – 30 BCE" |
| Figure moved to China 1500 | same stale Greece |
| Figure moved to Mexico 1500 | switched to Mexica (an anchor) |

## Causes (both confirmed)

1. `src/App.tsx` stored the perspective in state and an effect only overwrote it when `figureAt` returned a `follow` perspective. With `status: 'none'` the old perspective survived (**state patched by effect, not derived**).
2. Two separate grey-outs: `.stage.fig-stale` dims the whole map when the figure has no match, and independently `resolveKnowledge` returned `exists: false` once the year left the stale perspective's `existsFrom/existsTo`, replacing the map with the "not modelled" empty state.
3. Perspectives exist only where the atlas has **claims** (31 perspectives), so there was nothing to follow in most of the world; anchors covered six small places.

## What changed

* Perspective is derived: `local:<zone>` per place/year/role/evidence (`src/lib/figure.ts`, `src/lib/local.ts`), every consumer receives a valid synthetic `Perspective`; nobody lived there → explicit `local:none` state with a reason and the nearest inhabited place; never the previous perspective.
* The grey-out class was removed; the empty state is reserved for documented perspectives.
* New settlement layer (`data/settlement/`), role-aware documented layer, separate reconstructed layer (`docs/LOCAL_PERSPECTIVE.md`).

## Where each check lives

Unit tests: `tests/unit/settlement.test.ts` (land sweep, examples from the brief), `tests/unit/figure-local.test.ts` (Greece → America → Asia, fixed place over time, 1 BCE/1 CE, strict vs reconstruction, roles, URL, panel states, compare of local perspectives). End-to-end: `tests/e2e/run.mjs` (real browser: Athens, Chicago, Beijing, Tenochtitlan 1300/1500/1530, Cusco, Cahokia, open sea, Hawaii 500, 1900, Sahara, evidence toggle, manual choice, compare, drag the pawn, phone 390×844).

## Still open

See "Known gaps" in `docs/LOCAL_PERSPECTIVE.md`.

---

# Review revision of PR #16: defects reproduced, fixed and verified

An external review found five groups of problems. Each was **reproduced on commit e818579 first** (regression tests in `tests/unit/review-regression.test.ts`: 14 of 19 failed on that commit; screenshots `docs/screenshots/local-perspective-review/before-*.png`), then fixed (`after-*.png`).

| # | Defect on e818579 (reproduced) | Fix |
|---|---|---|
| 1 | `locate()` treated the whole rectangle of every `island: true` region as land (`inIsle`): a person lived in open sea at -130°, -18° in 1500, in the Hawaii box at -157°, 20.2° in 1300, between Iceland and the Faroes, in the Coral Sea... The coarse land outline also lacks Samoa, Chuuk, Tuamotu atolls; the map shape of an island region without land fell back to its whole rectangle. | `data/settlement/islands.json` (32 approximate island masks, schema, validator); `isleAt`/`isLandOrIsle`; `locate()` needs land outline or island mask; per-island `settledFrom`; `nearestHabitable()` also tries island centres; `areaFeatures()` builds island regions from their islands and fails if none. |
| 2 | 6 anachronisms in the authored networks: `pacific-voyaging` (from -1500) included western Polynesia (settled -900), eastern Polynesia (800), Hawaii (1000), Aotearoa (1250); `indian-ocean` (-300) Madagascar (400); `north-european-exchange` (-1500) Iceland (870). | Network members have their own `from`/`to` and a `contact` level; runtime activity = network ∩ member ∩ area settlement; validator rejects any network linking an area before its settlement (all 16 networks checked); tests for all networks and for behaviour (a Samoan in 600 learns nothing of Hawaii). |
| 3 | `buildObserver()` ignored the figure's coordinates: two people of the same regional model 3000 km apart had an identical reconstruction. | `src/lib/reach.ts`: reach scale from way of life × role; areas graded by their distance to the figure; vast areas lowered a step; reach circle on the map; networks apply only when a member lies within reach; sweep test: a 6° move never flips more than 2 areas. |
| 4 | `claimAccessible()` credited 58 `personally_*` claims (one named person's experience) to every official or scholar as documented; modelled estimates carried an artificial first-attestation date and general surveys as citations. | `claimAccess()` returns `group` / `individual` / `none`: personal records are never documented knowledge of a typical person (hypothesis in reconstruction mode, absent in strict mode); estimates have no first-attestation date (`attestationDate()` is null) and no citations; background reading is listed separately; wording unified ("attested for the society", "recorded for one person only", "modelled estimate"). |
| 5 | The figure was moved automatically after 650 ms; `observerFromId()` ignored the zone's validity. | No auto-move: a card explains why and offers "move to the nearest inhabited place (N km)" with Undo; `observerFromId()` returns null outside the zone's years. |

## What was verified, and what was not

Verified: `npm run check` (data validation 0 errors; unit tests; tsc; build); the real app in Chromium (desktop 1280×800 and phone 390×844) through the e2e suite and the screenshots in `docs/screenshots/local-perspective-review/`; the old build was run side by side for the "before" screenshots.

Not verified: historical accuracy of any estimate (no expert review), the island coordinates (rounded from general geography, `unreviewed`), the reach scales (conservative heuristics without a source), and any link as `attested` (none is marked). Positions use coarse area polygons; the reach circle is not clipped to land.

## CI follow-up: pawn covered by overlays (run 49639478476)

**Symptom.** GitHub CI e2e 163/164: "the pawn is not trapped by the no-perspective card: it can be dragged out of an unsettled place" failed (locally it passed).
**Cause.** The figure panel (absolute, bottom-left) and the no-perspective card (absolute, top-centre) are drawn over the map. In Hawaii 500 the pawn sits ~3 px above the default panel top at 1280x800, so with slightly taller text (different fonts on the runner) the panel covered the pawn and swallowed `mouse.down`. On a 390x844 phone the card covered the pawn completely. This was a real usability bug, not only a flaky test.
**Fix.** `src/lib/useAvoidPawn.ts` moves the panel to the right / the card to the bottom when they would overlap the pawn; the card ignores pointer events except on its buttons; on phones the card is compacted. The test assertions were not weakened: it still requires the pawn not to be covered and `fg=` to change after the drag; waiting is now on that condition instead of a fixed delay. New checks cover larger text, 1280x720 / 1366x768 / 1024x700 and a 390x844 phone.
**Verification (local).** The new checks fail on the previous commit (39/47 in the focused section) and pass on the fix; 7 repeated focused runs 47/47; 2 full e2e runs 173/173; unit 318/318; research queue/report regenerate with no diff, twice.
