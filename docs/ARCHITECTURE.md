# Architecture

Static single-page app; no backend, no paid services.

```
data/*.json  ──(scripts/build-data.mjs: normalise + validate)──▶ public/data/atlas.json ──▶ browser
Natural Earth ──(scripts/build_geometry.py, shapely)──▶ public/data/{modern_geometry,land,borders}.json
```

- **Stack:** Vite 6, React 18, TypeScript, MapLibre GL JS (blank style, local GeoJSON), Vitest, Ajv, Python/shapely for one-off geometry.
- **Data is the product.** `data/` is hand-editable JSON validated against `schema/`. `npm run dev|test` always rebuild `atlas.json`; the build fails on any validation error.
- **Engine (`src/lib/resolve.ts`)** is a pure function `resolveKnowledge(index, perspectiveId, year, opts)` returning, per feature, the active claims, the strongest knowledge class, and whether the perspective exists at that year. No UI or map code inside, so it is unit-tested directly. Aggregates resolve over member perspectives. `transmission.ts` does the same for knowledge flows.
- **Years (`years.ts`):** signed integers, no year 0; `toAstronomical`/`fromAstronomical` convert for sliders and arithmetic.
- **Map layer (`MapView.tsx`):** one GeoJSON source with `promoteId`; colour/pattern come from MapLibre *feature-state*, so scrubbing the timeline updates state, not geometry. Labels are DOM markers with greedy collision removal. Reconstruction geometry lives in a separate source and is styled distinctly.
- **State:** URL hash (`urlstate.ts`) holds perspective, year, mode, compare settings — links are shareable.
- **UI:** `App.tsx` composes Timeline, PerspectivePanel, Legend, InfoPanel, SearchBox, Gallery, About. Below 900px the sidebar and info panel become bottom sheets.
- **i18n:** `src/i18n/` dictionaries with English fallback.
- **Performance:** ~1.3 MB JS (354 KB gzip), atlas JSON loaded once; no network after load except gallery images. Code-splitting MapLibre is a roadmap item.
- **Synthetic fixtures** live only in `tests/fixtures/` and are never imported by the app or the data build.
