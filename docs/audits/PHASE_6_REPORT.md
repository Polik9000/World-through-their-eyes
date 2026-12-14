# Phase 6 — atlas UX integration and beta handoff

## Current status (14 December 2026)

**Phase 6 implementation is merged; Phase 7 beta preparation is substantially complete.** This report preserves the chronological implementation and review notes below; their references to pending tests and draft status describe earlier commits, not the current branch.

- PR #5 merged on 13 December after independent review and follow-up corrections in PRs #6–7.
- PR #8 added the map figure, shared role lenses and the Czech dataset translation overlay; PR #9 addressed initial simulated-persona usability findings; PR #10 corrected issues found during promo recording and completed further usability fixes.
- PR #11 fixed the mobile title layout and was merged on 14 December. Application baseline for this documentation update: `7d897c3e77787ab7b217b070a785262fd17930e3`.
- PR #10 reported 257 passing unit tests and 123/123 browser checks. PR #11's pre-merge CI succeeded ([run 49236436949](https://github.com/Polik9000/World-through-their-eyes/actions/runs/49236436949)). The main-branch deployment of the PR #11 merge succeeded ([deployment 49312188948](https://github.com/Polik9000/World-through-their-eyes/actions/runs/49312188948)); its CI had passed validation, unit tests and build, with browser checks still in progress at the time of this documentation review ([run 49312188697](https://github.com/Polik9000/World-through-their-eyes/actions/runs/49312188697)).
- The current dataset contains 31 perspectives, 570 claims, 307 features and 111 sources. The generated verification report records 369 passage-support checks (AI-assisted), 20 locator-confirmed claims, 181 unreviewed claims and no expert-reviewed claims. The passage-verification queue contains 201 claims.
- The beta does not depend on importing all prototype assets. Offline historical reproductions, remaining prototype-only refinements, physical-device and screen-reader testing, real-user usability feedback and expert historical review remain open. The five simulated personas were not real human participants.

See [the roadmap](../../ROADMAP.md) and [the usability audit](PERSONA_USABILITY_2026-12.md) for the remaining work. This update changes documentation only; it is not a new independent test execution or historical verification pass.

## Implementation and review history

Base: 29245381e16e9621c9e4c2b046aca0b67048bd18. Reference: the user-approved World-Through-Their-Eyes-final.zip, including Technicka-mapa.md and the final D/E prototype. This is a production adaptation, not a byte-for-byte import of the standalone HTML.

Implemented in the first integration commit: compact masthead, contextual perspective/year controls, discover/role/settings/layer dialogs, map-first layout, optional Thule question, progressive evidence reading, preserved deep-link schema and history, one journey clock, light/dark design tokens, Equal Earth overview using current generated GeoJSON (D3), keyboard/pointer zoom and pan, mobile fit, dynamic labels, approximate camera transfer to MapLibre.

Original research dataset, resolver, schema, production Vite configuration and asynchronous loaders are not replaced. Existing MapLibre continues to render the specialist modes. No historical claims or verification statuses are changed.

Open work before release: migrate and run browser regression tests for the changed navigation and both renderers; review remaining prototype changes to scenario/chain/gallery panels; integrate verified offline reproductions as separate assets (not the bundled base64); audit original image licence/annotation alignment; verify real mobile and keyboard accessibility. Fonts are system fallbacks in this draft; no font files redistributed. The local environment could not resolve github.com or install dependencies, so validation must be done through Actions or a checked-out repository. Do not merge before CI and visual review.

Second commit: legacy MapLibre E2E cases explicitly choose that renderer; navigation assertions now open the actual contextual menus, evidence assertions open the full record, and new overview tests exercise both renderers, history and mobile framing. Added four unit tests for winding, IDs, and camera conversion. Results remain pending CI; the first integration commit passed npm ci, dataset validation, unit tests and production build on GitHub Actions.

Third integration commit: scenario template changes preserve the requested year and expose an explicit supported-year action; role comparison offers an opt-in shared year; the first evidence item appears before optional network/travel settings; the gallery links to the annotated map viewer; Czech perspective categories and relationship cues are improved. This does not yet include offline reproductions, a complete i18n catalogue migration, or a full visual recreation of every advanced panel. Second commit's dataset validation, unit tests and production build completed successfully in Actions; browser tests were running at the time of this commit.

## Independent review (Claude)

Checked out `chatgpt/phase-6-atlas-ux` at 08f2648; `npm ci`, `tsc --noEmit`, 249 unit tests, dataset build and production build pass locally.

- **Blocker (fixed):** at 390 px width the projection switcher (`.map-tools`) overlapped the Equal Earth zoom bar (`.world-nav`) and intercepted its clicks, so "Whole world" could not be pressed on mobile. This made the browser suite (and the GitHub `verify` job on 08f2648) fail. The switcher now sits at the top of the map in overview on narrow screens. Browser suite: 119/119 pass.
- **Projection check:** `forProjection` winding normalisation leaves no feature in `geometry.json` covering more than a hemisphere except the Indian Ocean box (1.5 sr, plausible); atlas geometry is not mutated.
- **Still open (not release-ready):** PR text lists unfinished items: advanced-panel parity, i18n catalogue migration (Czech strings are inlined via `document.documentElement.lang` checks in PerspectivePanel, World and ScenarioPanel instead of the catalogue), verified historical reproductions and attribution review, and visual review on real mobile/desktop. A first-visit intro e2e check failed once in a run that crashed on the overlap, then passed; treat as possibly flaky.

## Follow-up pass (Claude)

- **i18n:** all inline Czech/English pairs in `App.tsx`, `World.tsx`, `PerspectivePanel.tsx` and `ScenarioPanel.tsx` now use catalogue keys (`p6…` in `src/i18n/en.ts` and `cs.ts`); the existing key-parity and placeholder tests cover them. Czech "Přehled" was used for both the overview button and the projection switcher; the switcher is now "Přehledová mapa".
- **Layout (visual review, 1440×900 and 390×844, screenshots in `docs/screenshots/phase6/`):** the earlier mobile fix moved the projection switcher over the perspective title; the Equal Earth zoom bar now sits top-left of the map instead (it also collided with the Legend toggle on desktop), and the geometry credit moved bottom-left so the switcher no longer hides it. Browser suite 119/119.
- **Image licences:** the licence names of all 8 Commons-hosted map images in `data/maps.json` were re-read from the Commons API and match (7 public domain, 1 CC0 by Gary Todd). Images are still hot-linked from Commons, never redistributed. Importing offline reproductions needs the approved prototype's assets and a rights decision from the project owner; not done here.
- **Not done:** advanced-panel parity with the prototype (the approved zip is not in the repo or available to this session) and testing on a real phone or screen reader.

### Panel parity with the approved prototype (Claude)

Compared `zdroj/src` of the approved zip with the production components. Ported: Story "Open atlas" button; calmer timeline and journey transport glyphs and localised BCE/CE; chain panel with collapsed historical context and per-stage medium; gallery with catalogue labels (it was English-only), collapsed details, and an image retry state; map camera now also syncs after programmatic moves, and a restored camera is no longer overridden by the existing selection. Deliberately not ported: the five embedded base64 reproductions (offline plates) and `plates.json`, pending an owner decision on rights and repository size; the prototype's `displayNames`, role-pair header, scenario-panel disclosures and `MapGuard`, which depend on prototype-only files and are listed as follow-ups.
