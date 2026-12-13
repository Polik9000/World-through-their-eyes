# Phase 6 — atlas UX integration (draft)

Base: 29245381e16e9621c9e4c2b046aca0b67048bd18. Reference: the user-approved World-Through-Their-Eyes-final.zip, including Technicka-mapa.md and the final D/E prototype. This is a production adaptation, not a byte-for-byte import of the standalone HTML.

Implemented in the first integration commit: compact masthead, contextual perspective/year controls, discover/role/settings/layer dialogs, map-first layout, optional Thule question, progressive evidence reading, preserved deep-link schema and history, one journey clock, light/dark design tokens, Equal Earth overview using current generated GeoJSON (D3), keyboard/pointer zoom and pan, mobile fit, dynamic labels, approximate camera transfer to MapLibre.

Original research dataset, resolver, schema, production Vite configuration and asynchronous loaders are not replaced. Existing MapLibre continues to render the specialist modes. No historical claims or verification statuses are changed.

Open work before release: migrate and run browser regression tests for the changed navigation and both renderers; review remaining prototype changes to scenario/chain/gallery panels; integrate verified offline reproductions as separate assets (not the bundled base64); audit original image licence/annotation alignment; verify real mobile and keyboard accessibility. Fonts are system fallbacks in this draft; no font files redistributed. The local environment could not resolve github.com or install dependencies, so validation must be done through Actions or a checked-out repository. Do not merge before CI and visual review.

Second commit: legacy MapLibre E2E cases explicitly choose that renderer; navigation assertions now open the actual contextual menus, evidence assertions open the full record, and new overview tests exercise both renderers, history and mobile framing. Added four unit tests for winding, IDs, and camera conversion. Results remain pending CI; the first integration commit passed npm ci, dataset validation, unit tests and production build on GitHub Actions.
