# World Through Their Eyes

An interactive atlas of **what people believed the world looked like** — not what it was. Pick a perspective (a civilization, a community, a social group, a single person, or all of them together), pick a year (BCE or CE), and see which parts of the world that perspective had documented knowledge of, and how.

> **Status: working MVP with a draft dataset.** Every claim carries a source and a locator, but source `verification` is `unreviewed` for all but one entry. Treat each claim as a lead to check against the cited work, not as settled fact. The app shows this in a banner.

## Run it

```bash
npm install
npm run dev          # builds data, serves http://localhost:5173
npm test             # data build + 48 unit/data tests
npm run build && npm run e2e   # production build + browser tests (Playwright)
npm run data:validate          # dataset validator only
```

Requires Node 20+. No API keys, no tile servers: the map uses a blank MapLibre style over local GeoJSON. Rebuilding the reference geometry (`scripts/build_geometry.py`) needs Python 3 with `shapely` and the Natural Earth files from `scripts/fetch_reference.sh`; the generated files are committed, so you normally don't need to.

## What you can do

| Mode | Shows |
|---|---|
| **Known world** | Modern shapes as a reference layer, coloured by the *kind* of knowledge the perspective documented (visited, reliable, indirect, mentioned, legendary, misconception, documented-unknown). Grey = *no surviving evidence* — never "didn't know". |
| **Reconstruction** | Separate geometry for how the perspective *imagined* a place (Ptolemy's stretched Indian Ocean, Columbus's Cipango). Always labelled a modern reconstruction with a caveat; never an authentic map. |
| **Actual world** | Modern reference geometry only. |
| **Transmission** | How knowledge moved between perspectives (e.g. Ptolemy → al-Idrisi → Latin Europe), with uncertainty. |
| **Compare** | Two perspectives/years side by side (synced) or overlaid. |

Also: timeline with BCE/CE input, play/pause with speed, event markers and prev/next; a **map gallery** of real historical maps (public-domain Commons images, never forcibly overlaid); search; light/dark theme; keyboard navigation; mobile bottom sheets; shareable URL state; English UI with a partial Czech dictionary.

## Perspectives in the MVP (11)

Ancient Greece · Roman Republic/Empire · Han China · Abbasid Caliphate · Latin Christian Europe · Norse North Atlantic · Medieval Latin peasants (social group, with explicit evidence categories) · Ptolemy · al-Idrisi · Columbus · an aggregate of all community perspectives. 255 claims, 76 features, 77 sources, 33 events, 14 transmissions, 6 gallery maps, 3 reconstruction geometries.

## Add data

Edit JSON under `data/`, then run `npm run data:validate`. See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/DATA_MODEL.md](docs/DATA_MODEL.md). A claim:

```json
{
  "id": "ptolemy-alexandria-visited-127",
  "perspectiveId": "ptolemy",
  "featureId": "alexandria",
  "knowledgeType": "visited",
  "firstDocumentedYear": 127,
  "confidence": "secure",
  "evidenceType": "primary_source",
  "citations": [{ "sourceId": "almagest", "locator": "Observations dated 127–141 CE" }],
  "description": "Ptolemy made his astronomical observations at Alexandria; there is no evidence that he travelled widely."
}
```

Years are signed integers (`-44` = 44 BCE); there is no year 0.

## Documents

[docs/RESEARCH.md](docs/RESEARCH.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/DATA_MODEL.md](docs/DATA_MODEL.md) · [docs/HISTORICAL_METHODOLOGY.md](docs/HISTORICAL_METHODOLOGY.md) · [ROADMAP.md](ROADMAP.md) · [CONTRIBUTING.md](CONTRIBUTING.md)

## Licences

Code: MIT (see `LICENSE`). The dataset under `data/` is covered by the same licence unless you decide on a separate data licence (e.g. CC BY 4.0) — not yet decided. Reference geometry: Natural Earth, public domain. Place coordinates: Pleiades, CC BY 3.0 (attributed in the map). Gallery images: Wikimedia Commons, reported public domain — licence names were read from the Commons API and should be confirmed on each file page before redistribution.
