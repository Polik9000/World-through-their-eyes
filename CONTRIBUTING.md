# Contributing

The rule: **no claim without a citation, and no certainty the source doesn't support.** When unsure, use `uncertain` or `disputed`, or leave it out.

## Add a claim
1. Make sure the perspective (`data/perspectives.json`) and feature (`data/features.json`) exist; add them if not.
2. Add the source to `data/sources.json` (`verification: "unreviewed"` until someone checks the edition).
3. Append the claim to `data/claims/<perspective>.json` (see README example). Give a specific `locator` (book/chapter/page/folio). Use `firstDocumentedYear` for the attested date, `earliestPossibleYear` only if there is a reason.
4. Run `npm run data:validate` and `npm test`. Fix every error; justify warnings in the PR.

## Add other things
- **Perspective:** `existsFrom`/`existsTo` must be defensible; individuals need `communityIds` and real lifespans; social groups need an explicit scope note and evidence categories.
- **Feature:** `country`, `circle`, `point` or `unlocated`; add a Pleiades id when one exists.
- **Event / transmission:** cite a source; transmissions need confidence.
- **Gallery map:** only public-domain or clearly licensed images; fill the `image.license`, `limitations` and `overlayPolicy` (use `none` unless properly georeferenced).
- **Reconstruction geometry:** must carry a `caveat` and citations; it is a modern interpretation.

## Validators catch
schema errors, duplicate ids/claims, unknown references, claims outside a perspective's existence, anachronistic citations, bad geometry, missing licences. They cannot catch a wrong fact — reviewers must.

## Never
Fabricate sources or page numbers; mix synthetic test data into `data/` (fixtures live in `tests/fixtures/` and are labelled); present a modern reconstruction as a historical map.

## Code
`npm test` and `npm run e2e` must pass; keep the engine (`src/lib`) free of UI imports; add tests for new rules.
