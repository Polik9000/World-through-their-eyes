# World Through Their Eyes

An interactive atlas of **what people believed the world looked like** — not what it was. Pick a perspective (a civilization, a community, a social group, a single person, or all of them together), pick a year (BCE or CE), and see which parts of the world that perspective had documented knowledge of, and how.

> **Status: working atlas with a partly verified draft dataset.** Every claim carries a source and a locator. Verification is recorded **per claim**: of 307 claims, 75 had their passage read in an accessible edition (`passage_supports`, an AI-assisted check, **not** expert review), 1 has a confirmed locator, and 231 are still `unreviewed`. No claim has been reviewed by a human expert. Treat unreviewed claims as leads to check, not settled fact. See [docs/audits/VERIFICATION_REPORT.md](docs/audits/VERIFICATION_REPORT.md) [docs/audits/PHASE_2_REPORT.md](docs/audits/PHASE_2_REPORT.md) and [docs/audits/PHASE_3_REPORT.md](docs/audits/PHASE_3_REPORT.md).

## Run it

```bash
npm install
npm run dev          # builds data, serves http://localhost:5173
npm test             # data build + unit/data tests
npm run e2e:install            # once: Chromium for Playwright
npm run build && npm run e2e   # production build + browser tests (Playwright)
npm run data:validate          # dataset validator only
npm run research:queue         # regenerate the verification queue
npm run research:report        # regenerate docs/audits/VERIFICATION_REPORT.md
npm run research:probe         # which research sources are reachable today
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
| **Journey** | A traveller's itinerary (Marco Polo, Ibn Battuta, Faxian, Xuanzang, Cook) as stops and dashed connectors, with presence and route certainty shown separately from what the source claims. No real route geometry is drawn. |

Plus panels: **Historical maps** (Hereford, al-Idrisi, Waldseemüller in their own image space, with cited annotations; never warped onto a modern map), **Through your eyes** (an evidence lookup, not a simulation of ordinary people: it sorts documented claims into individual, collective, community-access, scholarly, estimate and unknown categories, shows each claim's verification level, and says when the data cannot support a combination or a comparison) and **Stories** (guided walks built only from verified data).

Also: timeline with BCE/CE input, play/pause with speed, event markers and prev/next; a **map gallery** of real historical maps (public-domain Commons images, never forcibly overlaid); search; light/dark theme; keyboard navigation; mobile bottom sheets; shareable URL state; English and Czech UI (complete dictionaries, enforced by a test). New in Phase 5: **Role scenarios** (five researched roles, seven separate evidence categories, a deterministic engine, a two-scenario comparison, refusals with reasons; see `docs/SCENARIOS.md`) and **Knowledge chains** (three chains with a certainty class and evidence per stage; see `docs/KNOWLEDGE_CHAINS.md`), an expert-review workflow (`docs/EXPERT_REVIEW.md`), a design handoff (`docs/DESIGN_HANDOFF_CONTEXT.md`) and a report that says what was *not* done (`docs/audits/PHASE_5_REPORT.md`). New in Phase 4: 17 more perspectives (Zhang Qian, Faxian, Xuanzang, Zhao Rugua, Ibn Battuta, Mexica, Inca, Egypt, Assyria, Tupaia, Cook, Humboldt and others), 570 claims in all, four more journeys, two more historical maps, three more stories, and a geometry fix so that modern overseas territories no longer colour historical regions (see `docs/audits/PHASE_4_REPORT.md`). New in Phase 2: per-claim verification badges, a coverage panel (documented features over time and a coarse grid, deliberately not a "% of the Earth known" figure), a fog-of-war toggle, a compare summary, a perspective filter, dashed outlines for approximate shapes, and an optional globe projection.

## Perspectives (31)

Civilizations and political entities (Ancient Greece, Roman Republic/Empire, Han China, Abbasid Caliphate, Latin Christian Europe, Norse North Atlantic, Old and New Kingdom Egypt, Assyria, Mexica, Inca) · communities and social groups (medieval Latin peasants, the pochteca, Society Islands navigators, Song maritime China) · 15 individuals (Ptolemy, al-Idrisi, Columbus, Herodotus, Marco Polo, Pigafetta, Zhang Qian, Faxian, Xuanzang, Zhao Rugua, Ibn Battuta, Harkhuf, Tupaia, James Cook, Humboldt) · an aggregate of all community perspectives. 570 claims (369 passage-checked by an AI assistant, 20 locator-confirmed, 181 unreviewed, **0 expert-reviewed**), 307 features, 109 sources, 33 events, 14 transmissions, 8 gallery maps, 5 viewer maps, 5 journeys, 7 stories, 5 role scenarios, 3 knowledge chains.

Known limits: 31 features still draw a modern country outline and 10 are schematic circles (both labelled in the app and flagged by the validator); narrower coverage (coastal, point) is drawn narrower or as an outline only, and the Greek Okeanos is an independent diagram, never an Earth region; coverage is Eurasia-centred; Americas, Pacific and early Egyptian perspectives exist but rest largely on outside observers; no claim is expert reviewed. See [docs/audits/PHASE_2_REPORT.md](docs/audits/PHASE_2_REPORT.md).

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

[docs/RESEARCH.md](docs/RESEARCH.md) · [docs/RESEARCH_WORKFLOW.md](docs/RESEARCH_WORKFLOW.md) · [docs/SOURCE_VERIFICATION_GUIDE.md](docs/SOURCE_VERIFICATION_GUIDE.md) · [docs/HISTORICAL_DATA_STANDARDS.md](docs/HISTORICAL_DATA_STANDARDS.md) · [docs/RESEARCH_SOURCES.md](docs/RESEARCH_SOURCES.md) · [docs/LICENSING.md](docs/LICENSING.md) · [docs/EXPANSION_RESEARCH.md](docs/EXPANSION_RESEARCH.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/DATA_MODEL.md](docs/DATA_MODEL.md) · [docs/HISTORICAL_METHODOLOGY.md](docs/HISTORICAL_METHODOLOGY.md) · [ROADMAP.md](ROADMAP.md) · [CONTRIBUTING.md](CONTRIBUTING.md)

## Licences

Software: MIT (`LICENSE`). Original historical dataset and original documentation: **CC BY 4.0** (`LICENSE-CC-BY-4.0.txt`). Third-party material keeps its own licence and is not relicensed; see [docs/LICENSING.md](docs/LICENSING.md). Reference geometry: Natural Earth, public domain. Place coordinates: Pleiades, CC BY 3.0 (attributed in the map). Gallery images: Wikimedia Commons, reported public domain — licence names were read from the Commons API and should be confirmed on each file page before redistribution.
Test vykonavatele.
