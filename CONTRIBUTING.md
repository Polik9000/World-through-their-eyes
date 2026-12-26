# Contributing

The rule: **no claim without a citation, and no certainty the source doesn't support.** When unsure, use `uncertain` or `disputed`, or leave it out.

## Add a claim
1. Make sure the perspective (`data/perspectives.json`) and feature (`data/features.json`) exist; add them if not.
2. Add the source to `data/sources.json` (`verification: "unreviewed"` until someone checks the edition).
3. Append the claim to `data/claims/<perspective>.json` (see README example). Give a specific `locator` (book/chapter/page/folio). Use `firstDocumentedYear` for the attested date, `earliestPossibleYear` only if there is a reason.
4. Run `npm run data:validate` and `npm test`. Fix every error; justify warnings in the PR.

## Verification
Verification is per claim and says what was actually done: see [docs/SOURCE_VERIFICATION_GUIDE.md](docs/SOURCE_VERIFICATION_GUIDE.md). New claims start `unreviewed`. To raise a level, read the passage in an accessible edition, record it in a batch file under `data/verification/`, and apply it with `npm run research:apply`. Never invent quotations, page numbers, URLs or DOIs. AI-assisted checks are `passage_supports` at most and are labelled as such; `expert_reviewed` is only for a named qualified human reviewer.

## Attribution policy
A claim belongs to whoever held the knowledge. A scholar's text goes on the scholar's perspective (or a civilisation with a `subgroup`), not on everyone in the civilisation. Use `retrospective` when a source describes an earlier period than it was written. See [docs/HISTORICAL_DATA_STANDARDS.md](docs/HISTORICAL_DATA_STANDARDS.md).

## Geometry guidelines
Prefer a point (a port, a landfall) or a route over a region. Use `inline` geometry with `geometrySource`/`geometryMethod` and the right `geometryQuality`. Modern country outlines are for locating places only and trigger a validator warning when used for visited/reliable knowledge; do not add new ones. Disputed identifications get `disputed: true`.

## Corrections
Found an error? Use the *Correction* issue template, or fix it in a PR: change the claim, add an entry to its `verification.corrections` explaining what changed and why, and keep the old reading in `competingInterpretations` if scholars still hold it. Do not silently delete claims; if one is wrong or a duplicate, say so in the PR.

## Add other things
- **Perspective:** `existsFrom`/`existsTo` must be defensible; individuals need `communityIds` and real lifespans; social groups need an explicit scope note and evidence categories.
- **Feature:** `point`, `inline`, `unlocated` (avoid new `country`/`circle`); add a Pleiades id when one exists and run `npm run research:pleiades`.
- **Event / transmission:** cite a source; transmissions need confidence.
- **Gallery map:** only public-domain or clearly licensed images; fill the `image.license`, `limitations` and `overlayPolicy` (use `none` unless properly georeferenced).
- **Reconstruction geometry:** must carry a `caveat` and citations; it is a modern interpretation.

## Licensing of contributions
Software you contribute is MIT. Original data and documentation you contribute is CC BY 4.0. Do not submit material you cannot license on those terms; mark any third-party material and its licence, and keep quotations short and cited. See [docs/LICENSING.md](docs/LICENSING.md).

## Validators catch
schema errors, duplicate ids/claims, unknown references, claims outside a perspective's existence, anachronistic citations, bad geometry and missing required map credits. Reviewers must check historical support and each edition’s reuse terms separately.

## Never
Fabricate sources or page numbers; mix synthetic test data into `data/` (fixtures live in `tests/fixtures/` and are labelled); present a modern reconstruction as a historical map.

## Code
`npm test` and `npm run e2e` must pass (run `npm run e2e:install` once for Chromium); keep the engine (`src/lib`) free of UI imports; add tests for new rules.

Translations: `src/i18n/en.ts` is the source; `cs.ts` must have every key (a unit test enforces it).
