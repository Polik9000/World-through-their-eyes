# Roadmap

Phase 5 status (what was and was not done) is in [docs/audits/PHASE_5_REPORT.md](docs/audits/PHASE_5_REPORT.md). Phase 4 status is in [docs/audits/PHASE_4_REPORT.md](docs/audits/PHASE_4_REPORT.md) and the geometry audit in [docs/audits/GEOMETRY_AUDIT.md](docs/audits/GEOMETRY_AUDIT.md). Phase 3 status is in [docs/audits/PHASE_3_REPORT.md](docs/audits/PHASE_3_REPORT.md) (Phase 2: [PHASE_2_REPORT.md](docs/audits/PHASE_2_REPORT.md)). Items below are **not done** unless stated.

**Data trust (highest priority)**
- Verify the remaining 181 unreviewed claims against editions (queue: `data/research/queue.json`, ranked by risk). Start with interpretive classes and "secure" claims.
- Expert review of the 369 passage-checked claims and all sources (none exist yet; workflow in [docs/EXPERT_REVIEW.md](docs/EXPERT_REVIEW.md)). Phase 5 passage-checked only 7 more claims against a target of 50.
- Maps still not added (Commons API was rate-limited in Phase 5; LoC item pages challenged): the maps not yet added (Kangnido, Da Ming Hun Yi Tu, Fra Mauro, Catalan Atlas, Cantino, Ulm Ptolemy); Maya, Taíno and Tasman perspectives (sources not yet read); Pleiades checks for the new approximate points (including the Phase 5 ports and Silk Road towns); further role scenarios (Moravia/Bohemia, Venetian merchant, Islamic scholar, Indian Ocean sailor, Han official, Mexica commoner) once sources are read.
- Re-verify each Commons image licence on its file page.
- ~~Owner decision on the dataset licence~~ Decided 2026-12-10: CC BY 4.0 for original data and documentation, MIT for software ([docs/LICENSING.md](docs/LICENSING.md)).

**Geometry**
- Replace the 31 modern country outlines used for visited/reliable knowledge and the 10 schematic circles with points, routes, coasts or defensible regions.
- Optional historical-borders layer (e.g. from a licensed historical dataset), never implying knowledge.
- Georeferenced overlays only where a projection allows, with distortion warnings.

**Coverage** (researched in [docs/EXPANSION_RESEARCH.md](docs/EXPANSION_RESEARCH.md); none added yet beyond Herodotus)
- Southern hemisphere, Africa, Americas, Pacific, South and Southeast Asia, Central Asia.
- More individuals, and social groups (sailors, merchants, women) with explicit evidence categories.
- Extend past 1600 CE and earlier than 800 BCE.

**Product**
- Journeys: add Pigafetta/Magellan, Zhang Qian, Humboldt and longer Ibn Battuta and Cook legs with sourced route geometry (Marco Polo exists, with straight connectors only); transmission-network upgrades; Evidence / Immersive / Historical display modes.
- Historical viewer: more maps (Ptolemy, Fra Mauro, Catalan Atlas) and georeferencing from collected control points, with distortion shown.
- Role scenarios: more templates (clergy, women, farmers) and per-claim links from the atlas to scenarios and chains. Done in Phase 5: five templates, engine, comparison.
- Knowledge chains: Pytheas, Ptolemy → al-Idrisi → Latin Europe, Polo → Fra Mauro, Arabic geography into Latin Europe. Done in Phase 5: three chains.
- Spatial accuracy: claim-specific geometry for Egypt, Mesopotamia, Levant, India, Iberia, Italy, Britain, Ferghana, Tarim, Guanahani; evidence / immersive / independent display modes; post-1803 content (surveying, polar, ocean-floor, aerial, satellite). Not started in Phase 5.
- Ptolemy catalogue reconstruction in its own coordinate space (Berggren & Jones tables); Waldseemüller from the Library of Congress IIIF service with provenance fields.
- Timeline extension toward 3000 BCE: only with data.
- Browser-based claim editor (design in the expansion doc).
- Offline PWA.
- Screen-reader pass on the map and viewer (axe-core runs in CI for the base map, journey mode, viewer, persona and story panels).
- Further translations (Czech is complete).
- World Historical Gazetteer sync once its API is reachable.
