# Roadmap

Phase 3 status is in [docs/audits/PHASE_3_REPORT.md](docs/audits/PHASE_3_REPORT.md) (Phase 2: [PHASE_2_REPORT.md](docs/audits/PHASE_2_REPORT.md)). Items below are **not done** unless stated.

**Data trust (highest priority)**
- Verify the remaining 231 unreviewed claims against editions (queue: `data/research/queue.json`, ranked by risk). Start with interpretive classes and "secure" claims.
- Expert review of the 75 passage-checked claims and all sources (none exist yet).
- Han China: read the Shiji/Hanshu on Zhang Qian (ctext is reachable) before upgrading any Han claim.
- Re-verify each Commons image licence on its file page.
- Owner decision on the dataset licence ([docs/LICENSING.md](docs/LICENSING.md)).

**Geometry**
- Replace the 31 modern country outlines used for visited/reliable knowledge and the 15 schematic circles with points, routes, coasts or defensible regions.
- Optional historical-borders layer (e.g. from a licensed historical dataset), never implying knowledge.
- Georeferenced overlays only where a projection allows, with distortion warnings.

**Coverage** (researched in [docs/EXPANSION_RESEARCH.md](docs/EXPANSION_RESEARCH.md); none added yet beyond Herodotus)
- Southern hemisphere, Africa, Americas, Pacific, South and Southeast Asia, Central Asia.
- More individuals, and social groups (sailors, merchants, women) with explicit evidence categories.
- Extend past 1600 CE and earlier than 800 BCE.

**Product**
- Journeys: add Ibn Battuta and Pigafetta/Magellan with sourced route geometry (Marco Polo exists, with straight connectors only); transmission-network upgrades; Evidence / Immersive / Historical display modes.
- Historical viewer: more maps (Ptolemy, Fra Mauro, Catalan Atlas) and georeferencing from collected control points, with distortion shown.
- Persona prototype: authored role templates once sourced claims exist (merchants, clergy, women).
- Timeline extension toward 3000 BCE: only with data.
- Browser-based claim editor (design in the expansion doc).
- Offline PWA.
- Screen-reader pass on the map and viewer (axe-core runs in CI for the base map, journey mode, viewer, persona and story panels).
- Further translations (Czech is complete).
- World Historical Gazetteer sync once its API is reachable.
