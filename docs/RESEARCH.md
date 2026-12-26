# Research notes

Done from general knowledge of the field plus a partly interrupted web pass. Licence statements below are **not all verified against primary pages**; the status of each is stated.

## Existing projects (inspiration, not dependencies)
- **Old Maps Online / David Rumsey Map Collection / Wikimedia Commons** — historical map collections; mostly georeferenced raster overlays. This project deliberately avoids forced overlays of incompatible projections.
- **ORBIS (Stanford Geospatial Network Model of the Roman World)** — travel cost model; informs the idea of knowledge as distance/route, not area.
- **Pleiades** — gazetteer of ancient places; used for coordinates.
- **Pelagios / Recogito, World Historical Gazetteer** — linked places; candidate future identifiers.
- **Historical Atlas / Geacron / OpenHistoricalMap** — show *political* extent, not *knowledge*; different question.

## Data sources and licences
| Source | Use | Licence | Status |
|---|---|---|---|
| Natural Earth 50m | modern reference geometry | Public domain | Stated on naturalearthdata.com terms of use; downloaded and used |
| Pleiades | ancient place coordinates | CC BY 3.0 | Attribution shown in map footer; verify per record before bulk reuse |
| Wikimedia Commons images | gallery | per-file; chosen files report public domain | Licence name read from Commons API; **confirm on each file page** |
| Atlas bibliography | citations and passage checks | varies by edition, see [licensing](LICENSING.md) | [Current source and claim status](audits/VERIFICATION_REPORT.md) |

## Technology choices
MapLibre GL JS (BSD) with a blank style avoids tile providers and keys. Vite/React/TS for a static build. Shapely only offline.

## Not done
No georeferencing of historical maps; no scraping; no live verification of every edition cited. See ROADMAP.md.
