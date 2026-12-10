# Design handoff context

For a designer or design-led redesign. This is a description of the working product as of Phase 5, not a design proposal. The visual layer is deliberately separable: evidence logic lives in `src/lib/*` (pure TypeScript with unit tests), and panels are presentation components that take data and callbacks. Restyling should not touch `src/lib`.

Screenshots are real captures of the built app (`node scripts/screenshots.mjs` regenerates them; 1440×900 desktop, 390×844 mobile): see [docs/screenshots/](screenshots/).

Regenerated 2026-12-10 after the corrective review. `docs/screenshots/MANIFEST.json` records, for each image, the deep link used, the final URL hash, and how many external requests (Wikimedia Commons images, map tiles) succeeded or failed.

| Image | Deep link | External images |
|---|---|---|
| desktop-atlas, mobile-atlas | `#p=latin-europe&y=1491&m=known` | none needed |
| desktop-journey | `#p=marco-polo&y=1280&m=journey&j=marco-polo-1271-1295&jt=1280` | none needed. `jt` is a year inside the journey's dates, not a fraction: the earlier link used `jt=0.5`, which is outside the journey and was invalid. |
| desktop-comparison | `#p=han-china&y=100&m=compare&b=rome&yb=100&lk=1&lay=side` | none needed |
| desktop-map-viewer | `#wm=wm-tupaia&wa=tup-otaheite` | **needs Wikimedia Commons images; in this capture 2 of 3 external requests failed, so the scanned map is missing or partial. Treat this image as showing layout only.** |
| desktop-scenarios, mobile-scenarios | `#sc=t~red-sea-merchant-mariner~70~unspecified~*~` (desktop adds `&scb=…roman-reader-pliny~80…`) | none needed |
| desktop-transmission-chain, mobile-transmission-chain | `#ch=tupaia-to-endeavour&chs=1`, `#ch=megasthenes-to-strabo&chs=3` | none needed |
| desktop-evidence-inspection | `#p=greek&y=-300&m=known&f=palibothra` | none needed |

Semantics a redesign must keep (changed in the corrective review):
- Scenario items split into documented evidence (never gated by a network or literacy choice) and conditional access (`information_access`, `uncertain_assumption`), with an informational `acquiredVia` note for how the author got the information. Selecting or disabling a network never removes documented facts about a named individual.
- Every comparison shows a "same period" or "cross-period" label, the two years, and the possible causes of a difference (surviving sources, roles, places, and historical change when cross-period). It must not say a difference is due to occupation.
- Chain stages have six certainty classes. `documented_attribution` (a later author names the origin, as Strabo names Megasthenes) must stay visually distinct from `documented` (the transfer itself is recorded).
- Zhao Rugua's dataset dates are 1225 (preface), life 1170-1231 (see `docs/audits/ZHAO_RUGUA_DATING.md`).

## 1. What the product is

An atlas of **who knew what, and how well that is evidenced**. It never says people "didn't know" a place; grey means *no surviving evidence in this dataset*. Every claim carries a verification level. The interface must keep evidence class, certainty and verification visible and distinct. Collapsing them into one score or one colour is the main design risk.

## 2. Modes (top bar, one map)

| Mode (`m=`) | Shows | State |
|---|---|---|
| `known` Known world | Modern reference shapes coloured by kind of knowledge (visited, reliable, indirect, mentioned, legendary, misconception, documented-unknown). | complete |
| `recon` Reconstruction | Separate geometry for how a perspective imagined a place; always labelled as a modern reconstruction. | complete (4 reconstructions) |
| `actual` Actual world | Modern reference only. | complete |
| `transmission` Transmission | Movements between perspectives (campaigns, routes) with uncertainty. | complete; the new knowledge-chain explorer is a **separate panel** (see below) |
| `compare` Compare | Two perspectives or years, side by side or overlaid, with a summary. | complete |
| `journey` Journey | A traveller's itinerary: stops, dashed connectors, presence and route certainty. | complete (5 journeys); no real route geometry, connectors are straight and labelled so |

Display modes **evidence / immersive / independent representations were not built** in Phase 5 (see report).

## 3. Panels and workflows

Header buttons open modal panels (lazy-loaded; each also has a URL):
- **Gallery** (map gallery of historical images, hot-linked).
- **Stories** (`st`, `ss`): 7 guided narratives.
- **Through your eyes** (`pe`, `peb`): the earlier evidence lookup (prototype; six categories).
- **Role scenarios** (`sc`, `scb`): Phase 5. Choose a researched role template, year, literacy, networks, hypothetical travel; read grouped evidence with basis, verification and citation badges; see an SVG evidence map; compare two roles or a role with a documented individual; read why unsupported roles are refused.
- **Knowledge chains** (`ch`, `chs`): Phase 5. Pick a chain, step through stages, each with certainty badge, medium, date, place, what was passed on, evidence, linked claims, limits.
- **Historical world viewer** (`wm`, `wa`): pan/zoom a real map image in its own space with numbered pins and cited annotations; optional second pane.
- **Coverage**, **About**, share-link button, theme, language (EN/CS).

Core atlas workflow: choose perspective(s) in the left list → set year on the timeline → read the map → click a place → **evidence inspection** in the right panel (claims at that year, knowledge type, confidence, citations with locators, verification badge "AI check, not expert").

## 4. Component inventory (`src/components`)

MapView (MapLibre canvas, blank style, local GeoJSON) · PerspectivePanel · Timeline (BCE/CE input, play, event markers) · InfoPanel (evidence inspection, bottom sheet on mobile) · Legend · CompareSummary · JourneyPanel · Gallery · WorldMapViewer · PersonaPanel · ScenarioPanel / ScenarioCard / ScenarioMap · ChainPanel · StoryPanel · CoveragePanel · About · SearchBox · CosmologyDiagram. Modal panels share the `.modal` / `.modal-body` shell.

## 5. Navigation and URL state

All state is in the hash (`src/lib/urlstate.ts`, round-trip tested): `p y m f c pos b yb lk lay j jt jv js wm wa pe peb sc scb ch chs st ss`. Scenario sides encode as `t~template~year~literacy~networks~travel` (`*` = template defaults) or `p~perspective~year`. Stale or malformed values are clamped or explained, never a crash.

## 6. Data the UI reads (`public/data/`, built from `data/`)

`atlas.json` (perspectives, features, sources, claims, events, transmissions, maps, indexes) · `geometry.json` · `journeys.json` · `worldmaps.json` · `stories.json` · `scenarios.json` · `knowledge_chains.json` · `modern_geometry.json` (tracked). The three newest files load only when their panel opens.

## 7. Responsive behaviour

Breakpoint 900 px: sidebar and info panel become bottom sheets; compare goes single column; panel grids go single column. Below 600 px chain stages and definition lists stack. A Phase 5 bug (a long `<select>` widening the persona/scenario modal on 390 px) was fixed with `min-width: 0` grids and is now covered by e2e (the check measures the modal's own `scrollWidth`, because the modal clips and the document check missed it).

## 8. Tokens (`src/styles.css`)

Dark (default) and light themes through CSS variables on `[data-theme]`: `--bg --panel --panel2 --line --text --muted --accent --accent-ink --route --focus --warn --halo --ok --shadow`. Headings use a serif stack (Iowan Old Style, Palatino, Georgia); body uses the system sans at 14 px / 1.45. Knowledge-kind and verification colours are set in `src/lib/palette.ts` / `styles.ts` (not all are CSS variables yet; a redesign should centralise them). Chain certainty colours (`--kc`) and scenario map colours (`--sc-*`) are new in Phase 5 and carry a **second, non-colour cue** (dashed border for gaps, text label for every class).

## 9. Accessibility

axe-core runs in e2e on the base map, journey mode, viewer, persona, scenarios and chains panels (no serious/critical violations). Modals trap focus start, close on Escape, buttons carry names, map markers are keyboard-focusable in journeys, reduced-motion is honoured. Not done: a full screen-reader pass of the map canvas itself, and colour-contrast review of every knowledge colour on both themes.

## 10. Loading, empty and error states

- Atlas load failure: message with retry-free reload (basic).
- Lazy panels: "Loading" status then content; data errors show an alert with the error text.
- Viewer image: loading, error (with source link and retry), and aspect-mismatch refusal; pins appear only after the image loads.
- Empty perspective/year: explanatory empty state, never a blank map.
- Scenarios: refusals carry reasons; chains: unknown id lists the real chains.

## 11. Known issues and limits

- 31 features still draw modern country outlines (labelled "modern reference outline") and 10 are schematic circles; the validator warns. Phase 5 did not reduce these.
- Gallery and viewer images are hot-linked from Wikimedia Commons; if Commons is down the viewer shows its error state. Licences were read from the Commons API in an earlier phase and should be re-confirmed per file.
- The top bar is crowded on mid-width screens (nine buttons); a redesign should group the panel launchers.
- Mobile scenario map is a small SVG; labels are minimal.
- No route geometry for journeys.
- The Czech UI is complete; dataset text is English only.
- All verification is AI-assisted; zero claims are expert-reviewed.

## 12. Complete vs prototype

| Area | Status |
|---|---|
| Atlas modes, timeline, compare, journeys, stories, viewer | Complete as designed in Phases 1–4. |
| Role scenarios | Complete engine and UI for 5 researched roles; small evidence base; map is functional, not polished. |
| Knowledge chains | Complete engine and UI for 3 chains; small evidence base. |
| Through your eyes (older persona lookup) | Prototype, kept for continuity. |
| Display modes (evidence / immersive / independent) | Not built. |
| Georeferenced overlays | Not built; the viewer never warps images. |
| New authentic maps, Ptolemy reconstruction | Not built (sourcing blocked, see report). |
