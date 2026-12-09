# Research sources: availability, licences, decisions

Availability was probed on 2026-12-09 with `npm run research:probe` (results in `data/research/source-availability.json`). "Reachable" means the endpoint answered from the build container; it says nothing about completeness or text quality. Licences below are what each project states generally; **check the specific item** before reusing it.

| Source | Probe | Use | Licence (general) | Decision |
|---|---|---|---|---|
| Pleiades (gazetteer of ancient places) | reachable | place ids, coordinates | CC BY 3.0 | Used: ids on features, `research:pleiades` check (13/14 agree within 25 km; Cattigara differs by 189 km, a known identification dispute). Bulk import not done. |
| Perseus canonical Greek/Latin TEI (GitHub) | reachable | passage reading | CC BY-SA | Used: `passage.py`; 23+ claims checked against Godley's Herodotus, Bostock–Riley's Pliny, Virgil. Do not copy translations into the dataset. |
| Perseus Hopper reader | reachable | HTML reading | CC BY-SA | Fallback only. |
| Internet Archive | search API reachable | scans of older editions | varies per item | Link only; verify item rights before linking a scan as "free". |
| Project Gutenberg / Gutendex | reachable | public-domain English texts | PD (US) | Candidate for further translations; unused so far. |
| Wikisource | reachable | transcriptions | CC BY-SA | Candidate; transcription quality varies. |
| Chinese Text Project (ctext) | API reachable | Chinese classics (e.g. Shiji) | site terms, varies | **Researched only.** Needed for Zhang Qian / Han claims; not read yet, so no Han claims were upgraded. |
| Wikimedia Commons | reachable | gallery images, metadata | per file | Used for the map gallery (per-file licence recorded). |
| David Rumsey Map Collection | reachable | historical map scans | CC BY-NC-SA for most | Candidate for georeferencing; NC term conflicts with an undecided dataset licence. Not used. |
| World Historical Gazetteer | API path returned 404 | places | CC BY | **Blocked** for automated use; endpoint to be re-checked. |
| Gallica (BnF) | 403 to automated clients | manuscripts, maps | varies | **Blocked** from this environment. |
| Library of Congress | timed out | maps | mostly PD | **Unverified**; re-run the probe. |
| Natural Earth | not probed (already vendored) | modern outlines | public domain | Used as `modern_reference`. |

## Importer decisions
- **Gazetteers**: read-only check implemented; no automatic overwrite of coordinates.
- **Texts**: passage reader only. Claims are never generated from text automatically.
- **Maps**: no georeferencing implemented. Gallery images are shown unmodified with limitations stated.
- **Anything flagged unverified or blocked above** must not be described as supported in the UI or README.
