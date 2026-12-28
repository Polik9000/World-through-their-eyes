# Architecture

Static single-page app; no backend, no paid services.

```
data/*.json  ──(scripts/build-data.mjs: normalise + validate)──▶ public/data/atlas.json ──▶ browser
Natural Earth ──(scripts/build_geometry.py, shapely)──▶ public/data/{modern_geometry,land,borders}.json
features (inline geometry) + modern_geometry ──(build-data)──▶ public/data/geometry.json (generated, git-ignored)
research/*.mjs|py ──▶ data/research/*.json, docs/audits/VERIFICATION_REPORT.md; data/verification/*.json ──(research:apply)──▶ data/claims, sources
```

- **Stack:** Vite 6, React 18, TypeScript, MapLibre GL JS (blank style, local GeoJSON), Vitest, Ajv, Python/shapely for one-off geometry.
- **Data is the product.** `data/` is hand-editable JSON validated against `schema/`. `npm run dev|test` always rebuild `atlas.json`; the build fails on any validation error.
- **Engine (`src/lib/resolve.ts`)** is a pure function `resolveKnowledge(index, perspectiveId, year, opts)` returning, per feature, the active claims, the strongest knowledge class, and whether the perspective exists at that year. No UI or map code inside, so it is unit-tested directly. Claims resolve to states (active / inferred / possible / lapsed / ended / future) from `firstDocumentedYear` and the uncertainty bounds; `compareResolutions` yields 11 explicit relations and never reads absence of evidence as ignorance. Aggregates resolve over member perspectives. `stats.ts` computes coverage statistics (documented features, grid, over time). `transmission.ts` does the same for knowledge flows.
- **Years (`years.ts`):** signed integers, no year 0; `toAstronomical`/`fromAstronomical` convert for sliders and arithmetic.
- **Map layer (`MapView.tsx`):** one GeoJSON source with `promoteId`; colour/pattern come from MapLibre *feature-state*, so scrubbing the timeline updates state, not geometry. Labels are DOM markers with greedy collision removal. Reconstruction geometry lives in a separate source and is styled distinctly.
- **State:** URL hash (`urlstate.ts`) holds perspective, year, mode, compare settings — links are shareable.
- **UI:** `App.tsx` composes Timeline, PerspectivePanel, Legend, InfoPanel, SearchBox, Gallery, About. Below 900px the sidebar and info panel become bottom sheets.
- **i18n:** `src/i18n/` dictionaries with English fallback.
- **Loading.** MapLibre has a separate bundle. The atlas loads its core JSON on startup. The Czech translation, journeys, stories, annotations, scenarios, knowledge chains and historical map diagrams can trigger further requests to the same host. Gallery reproductions use external URLs.
- **Synthetic fixtures** live only in `tests/fixtures/` and are never imported by the app or the data build.
- **Fog / globe:** `MapView` hides base land under fog and switches projection with `setProjection` (MapLibre 5).
- **CI:** `.github/workflows/ci.yml` validates data, runs unit tests, builds, installs Chromium, runs Playwright e2e and checks that the committed research queue/report are reproducible.

## Local perspective of the figure

`src/lib/settlement.ts` (who lived here: `locate`, `candidatesAt`, `cultureStrip`, `nearestHabitable`), `src/lib/local.ts` (`buildObserver`: role-gated documented claims plus labelled estimates, a synthetic `Perspective` with id `local:<zone>`), `src/lib/figure.ts` (`figureAt`, `figureChangeYears`). `App.tsx` derives the perspective from place, year, role and evidence mode instead of storing it. Data: `data/settlement/*.json` → `scripts/lib/settlement.mjs` (adjacency, generic regional zones, knowledge-area geometry clipped to land) → `public/data/settlement.json` and area features in `geometry.json`. See `docs/LOCAL_PERSPECTIVE.md`.

## Knowledge model

`src/lib/knowledge/` decides how an estimate arises, travels, lasts and ends ([method](KNOWLEDGE_DIFFUSION.md)). `buildObserver` first collects what the person had at first hand (`firstHand`: surroundings, networks, contacts, documented claims) and then adds what outlived its source: living memory (`memory.ts`, `lineage.ts`) and records (`records.ts`). `graph.ts` searches directed trade links within uninterrupted settlement intervals, `neighbours.ts` decides who lived next door, `schooling.ts` reads one bounded decade of statistical inputs from 1950. All functions are pure and deterministic, and compiled networks and neighbours are cached per dataset.

The data in `data/knowledge/` are imported by the engine and bundled with it, so code and assumptions always come from the same release. `settlement.json` is unchanged. `withKnowledgeSources` adds the references of the model to the bibliography when the data load. `scripts/lib/knowledge.mjs` validates the files during `npm run data:validate`. A test or an analysis can pass another model in the context (`LocalCtx.model`).

`explain.ts` answers why a place is or is not on the map. It searches other years and occupations with the same engine. The searches are generators and `KnowledgeStory.tsx` runs them in slices of 8 ms after the figure and the timeline have stopped, to reduce interference with movement. `npm run knowledge:compare` and `npm run knowledge:sensitivity` load two or more versions of the engine through Vite and measure the development queries on a common dataset and the sensitivity to assumptions. See the [independent audit](audits/PR24_INDEPENDENT_AUDIT.md) for the separate external probes.

## Data versions and return visits

The production Vite build emits each dataset as `assets/<content hash>/<name>.json`.
The browser resolves these paths through `src/lib/dataUrl.ts`. Unversioned
`data/` URLs remain available for research links and development. This prevents
an older cached settlement file without epochs or information channels from
reaching the observer calculation after an upgrade. Incompatible settlement
data triggers the loading error and retry control before the map renders.

A bare address or `#/` restores the primary perspective and year from
`wtte-view-v1` in local storage. A placed figure also retains its map coordinates,
role, manual choice, evidence and information access. These are atlas coordinates.
No device location is requested. Links with a state use their own values.
A subsequent bare visit resumes that view. Playback, panels, comparison and
selected features do not reopen. Clearing site data resets the saved view.
With storage disabled the atlas still works via URLs.

When MapLibre cannot initialize WebGL, the atlas retains Known world or
Compare in SVG. Modes that require WebGL return to Known world with an
explanation. Historical Worldview uses its own SVG renderer. Reload to try
WebGL again.

## Observer and historical map data

1. The build [validates local contacts](../scripts/lib/contacts.mjs) and compiles dated directions into the settlement channels. It then [partitions the land mask](../scripts/lib/modern.mjs) for coarse contemporary region locators. The runtime has no download or third-party API dependency for either calculation.
2. The [observer](../src/lib/local.ts) resolves role and access before ranking claims. Dated network links, explicitly authored contact directions and continental awareness are independent inputs. Their read-only outputs never seed more contacts. See [contact rules](CONTACTS.md) and the [figures behind the time after 1800](MODERN.md).
3. [Knowledge profiles](../src/lib/knowledgeProfile.ts) classify the subject and support of the same selected statement. The reader retains the verification and citations of that statement. Reconstructed features have no first attestation. [The observer matrix](../scripts/research/observer-matrix.mjs) uses the application resolver against generated data.
4. The overview keeps the global land mask, broad awareness and local detail in separate drawing passes. MapLibre tiles the active geometry and retains a separate geographic index for uncoloured places. Paired views share a camera. The hash key `bf=1` selects the record on side B.
5. [Historical Worldview 2.0](WORLDVIEW.md) loads the catalogue and its SVG renderer on demand. The atlas passes the existing figure result and selection to `Worldview`. A bounded catalogue lookup can suggest a document. Only the explicit visit and role controls change the observer. The ten-date work selector leaves the atlas year intact. `WorldviewMaps` owns camera state and renders an independent comparison for each work. `WorldviewPlates` draws the diagrams. `worldviewGeometry.ts` handles longitude intervals, the orthographic globes, ring widths and camera bounds. Historical drawing units never enter the resolver, settlement mask or route model.

## Comparison state

[comparison.ts](../src/lib/comparison.ts) adapts the primary atlas fields and the second lens to the same viewer type. Each edit, copy or swap is one state transition. Linking a field adopts the active editor's value, then works in both directions. The bottom timeline drives A and any linked year. The B date control can detach B. The side used for a selected record is independent of the open editor.

[resolveViewer.ts](../src/lib/resolveViewer.ts) derives a separate local context per side. It passes exact positions to the same figure resolver as the single map. Region-only queries omit the position. The selected side supplies the explanation context, including classic versus experimental mode, access and local choice. The shared camera frames the union of features and pins.

| Setting | A | B |
|---|---|---|
| Source or regional ID | `p` | `b` |
| Year | `y` | `yb` |
| Longitude, latitude | `fg` | `fgb` |
| Manual choice | `fgp` | `fgpb` |
| Role | `rl` | `rlb` |
| Access | `access` | `accessb` |
| Evidence | `ev` | `evb` |
| Experimental diffusion | `kd` | `kdb` |

The fragment keeps `lk` for linked dates, `lay` for layout, `f` for the selected feature and `bf` for its side. Optional `sync` names linked fields from the allowlist in comparison.ts. Legacy links lacking B settings inherit A's settings once, without inheriting A's coordinates. New links explicitly encode B defaults, including `kdb=0`. Language and theme remain device preferences. Bare visits restore only the primary view as before.
