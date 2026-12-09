# Licensing

| Part | Licence | Status |
|---|---|---|
| Source code (`src/`, `scripts/`, tests, workflows) | MIT (`LICENSE`) | Decided |
| Dataset (`data/**`, `public/data/**`) | **Not yet decided** | Owner decision needed |
| Documentation | follows the code unless stated | Undecided; treat as MIT until the owner says otherwise |

## Dataset licence: recommendation, not a decision
The claims are the project's own paraphrases and structure, but they describe publicly known historical facts and cite third-party works. Recommended: **CC BY 4.0** (attribution, reuse allowed), with the licences below honoured for third-party parts. Alternatives: CC0 (maximal reuse) or CC BY-SA (share-alike; compatible with Pleiades and Perseus). This needs the repository owner's explicit choice; until then `meta.licensing` in `public/data/atlas.json` says so and no one should assume a dataset licence.

## Third-party material in or used by the repo
- **Natural Earth** outlines: public domain.
- **Pleiades** identifiers/coordinates: CC BY 3.0 — attribute "Pleiades".
- **Perseus** texts: read at build-research time only; not redistributed. CC BY-SA applies if any text is copied.
- **Wikimedia Commons** images: hot-linked in the gallery, each with its own licence/author recorded in `maps.json`.
- **MapLibre GL** (BSD-3), **React** (MIT), other npm dependencies: see `package-lock.json`.
- Basemap tiles: none; the atlas draws from bundled geometry.

Contributors submit under the licences above; they must not add material they cannot relicense, nor extended quotations from in-copyright texts.
