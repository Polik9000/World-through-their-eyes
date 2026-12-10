# Phase 4 report: global knowledge expansion

Figures come from `node scripts/metrics.mjs` and the commands below, run on 2026-12-09. Final checks on the committed state: `npm run data:validate` 0 errors (4 warnings), `npm test` 170 passed, `npm run build` OK, `npm run e2e` 74/74 passed. `npm run research:queue` and `npm run research:report` were run (queue: 204 of 570 claims awaiting passage-level verification; 366 passage-checked, 16 locator-confirmed, 188 unreviewed). **No claim is expert-reviewed.** Every check below is an AI reading of a named edition, recorded as `checkedBy: ai_assistant`. Seven research subagents read sources and staged data; I re-checked their quotation anchors against the downloaded texts (every package: all anchors found), validated and merged the data myself. I did not re-read each passage.

Phase 4 was stacked on the Phase 3 branch because Phase 3 (PR #2) is not merged into `main`.

> **Correction (2026-12-10):** the 1242 date for Zhao Rugua below is superseded. See [ZHAO_RUGUA_DATING.md](ZHAO_RUGUA_DATING.md). The 170 unit tests and 74 browser checks in this header predate the corrective phase; at the merged state they are 199 and 92.

## Before / after
| | Phase 3 head | Now |
|---|---|---|
| Perspectives | 14 (6 individuals) | 31 (15 individuals, 9 civilizations, 4 communities, 2 social groups) |
| Claims | 307 | 570 (+263) |
| Passage-checked (`passage_supports`) | 75 | 366 |
| `locator_confirmed` / unreviewed | 1 / 231 | 16 / 188 |
| Knowledge types visited / reliable / indirect / legendary / misconception | 137 / 64 / 51 / 9 / 18 | 253 / 121 / 110 / 19 / 22 |
| Places (features) | 117 | 295 (147 points, 96 unlocated) |
| Modern country outlines / schematic circles | 31 / 15 | 31 / 14 |
| Sources (source_located) | 79 (6) | 108 (45) |
| Journeys / segments | 1 / 30 | 5 / 83 |
| Viewer maps | 3 | 5 |
| Stories | 4 | 7 |
| Unit tests / browser checks | 150 / 74 | 170 / 74 |

## New perspectives by region
- **East and Central Asia:** Zhang Qian (individual, 15 claims; Shiji 123 in Hirth 1917), Faxian (24; Legge), Xuanzang (17; Beal), Zhao Rugua (40; Hirth and Rockhill, a compiler who never travelled) and Song-dynasty maritime China (8).
- **Africa and the Indian Ocean:** Ibn Battuta (41; Lee's 1829 translation of an abridged epitome), Egypt in the Old Kingdom (8) and New Kingdom (19), the explorer Harkhuf (6), Assyria (12). Egyptian and Assyrian claims reach back to 2480 BCE; they come from royal inscriptions (Breasted, Luckenbill) and record royal claims only.
- **Americas:** Mexica (8), Inca (14) and the pochteca (5). Colonial documentation is flagged on each perspective. No Maya or Taíno perspective: their sources were not read.
- **Oceania:** the Society Islands navigators (3), Tupaia (12) and, from outside, James Cook (22). Tupaia's knowledge is recorded only as Cook's mediated report. No archaeological or oral-tradition claims were added.
- **Early modern:** James Cook (first voyage) and Alexander von Humboldt (8). No Dutch or Tasman perspective: the Heeres text was not found.
- **Before 800 BCE:** Old and New Kingdom Egypt, Harkhuf and Assyria (see above). No Mesopotamian world-map claims.

## Individuals added
Zhang Qian, Faxian, Xuanzang, Zhao Rugua, Ibn Battuta, Harkhuf, Tupaia, James Cook, Humboldt (nine). Each individual's claims carry the source's own presence statement (`visited`) only where the passage states it; otherwise `reliable` or `indirect_report`. Seven Xuanzang claims rest on Beal's introduction and notes, not the main text, and are marked `locator_confirmed`.

## Verification of previously unreviewed claims
About 52 existing claims were checked at passage level: nine Han claims (Hirth), one Cortés claim, 14 on Strabo (Hamilton-Falconer), 27 across Caesar, Tacitus, Thucydides, Herodotus, Pliny, Seneca, the Res Gestae and Dio, and the rewritten Greek Gaul claim. 366 − 75 = 291 claims moved to `passage_supports` in total, most of them in the new packages.

### Corrections (claims changed because the text said something different)
- `han-persia-indirect-zq`: Anxi lies west of the Yuezhi, not of Daxia; re-pointed to a new Anxi feature.
- `han-china-oxus-region-visited--126`: re-pointed to Kangju and the duplicated Bactria text removed. `han-china-persia-visited--115`: re-pointed, and its date flagged as unattested.
- `greek-sri-lanka-indirect_report--325`: Onesicritus gives 5,000 stadia, smaller than Eratosthenes' 8,000, not "a very large figure".
- `greek-britain-indirect_report--325`: Strabo 2.4.1 has Pytheas going over Britain on foot; "circumnavigation" is not in it.
- `greek-india` and `greek-palibothra`: Strabo 2.1.9 calls Megasthenes one of the liars about India, so "reliable" is flagged; the Palmibothra passage names the Prasii, not the Mauryans.
- `rome-meroe-visited-62`: Seneca NQ 6.8 never names Meroë; a Pliny citation was added and "passed Meroë" removed. Several Roman claims lost dates that no cited passage gives.
- `rome-arabia`: Gallus stopped two days short of the aromatic region (Strabo 16.4.24).
- `rome-ireland` / `rome-thule` (Tacitus): the Agricola 24 events fall in AD 82, not 84. The year was left (the id encodes it) and flagged.
- `latin-europe-east-africa-coast-visited-1498`: no longer says the coast was visited "for the first time"; it was already known through Indian Ocean trade and visited by Ibn Battuta in the 1330s.
- `latin-europe-tenochtitlan-visited-1519`: historical name corrected to Temixtitan.
- Disagreements between sources are kept, not resolved: Res Gestae 26 (Mariba reached, Germany pacified to the Elbe) against Strabo 16.4.24 and 7.1.4.

## Geometry (see GEOMETRY_AUDIT.md)
The overseas-territory bug (Greece 300 BCE colouring French Guiana) is fixed at the geometry level: declared home/exclude boxes, a build failure on undeclared stray components, a Massalia point plus an indirect-report Gaul claim, Okeanos moved to a schematic ring in reconstruction space, coverage-aware drawing (coastal band, point marker) and spatial regression tests. Circles fell from 15 to 14; modern outlines are still 31 and are labelled as such. Reducing them further was not done in this phase.

## Journeys, maps, stories
- Journeys: Ibn Battuta 1342–1347 (Delhi to Hormuz), Faxian 399–414, Xuanzang 629–642, Cook 1768–1770. No segment has route geometry; intermediate dates are mostly interpolated and say so.
- The Cook leg from Ra'iatea to New Zealand crosses the antimeridian. Journey maths uses continuous longitude; the drawn route is split at +/-180 into two connected pieces (flat and globe), and the traveller marker is wrapped. The line is still a straight placeholder, and the panel says so.
- Viewer maps: the Babylonian World Map (CC0 photo; cuneiform illegible, so pins are inferred from Horowitz's description) and Tupaia's chart (public domain; six labels read from the image, identifications from Eckstein and Schwarz). Planned but **not done**: Kangnido, Da Ming Hun Yi Tu, Fra Mauro, Catalan Atlas, Cantino, Ulm Ptolemy (Commons rate limits and no readable open source).
- Stories added: one coast with three reports (Ibn Battuta, Zhao Rugua, Portugal), Inca roads and records, an envoy and a pilgrim at Bactria.

## Methods
Sources came from Internet Archive full texts, Project Gutenberg, Perseus TEI and LacusCurtius. Claim texts were anchored to short exact phrases from the saved text (anchors are checked by `merge.py --check-only`, kept outside the repo). A claim is `passage_supports` only when the passage and its context were read in a named edition and support the perspective, date, place and classification; partial support is `locator_confirmed` with a note. Translator footnotes are not treated as the ancient author's words. Retrospective claims are dated to the period described, with `evidenceYear` the composition year.

## Unsuccessful attempts and gaps
- ctext.org (Cloudflare and an API key), Wikimedia and Wikisource APIs (HTTP 429), Gallica (403) and WHG (404) could not be used.
- Not read, so not used: Landa, Pané, Durán, Zorita, Bernal Díaz, Tasman, Hawkesworth, the Amarna letters, Piankhi and Taharqa, Thutmose III's lists, Ramesses III's Sea Peoples texts, the Lingwai daida directly.
- Codex Mendoza manuscript scans have no usable text; the Mendoza claims rest on Berdan and Anawalt's commentary. Florentine Codex OCR is poor, so only short anchors were used.
- The 13 new Zhao Rugua points and the approximate points in the Inca, Mexica, Ibn Battuta and Faxian packages were not all checked against Pleiades.
- Persona role profiles with researched evidence were not added; the engine still only regroups claims.
- Horowitz (Eisenbrauns, Winona Lake, 1998, ISBN 0-931464-99-4) was checked against the Internet Archive scan's title page. Two new sources (`horowitz-1998`, `eckstein-schwarz-2018`) are not cited by any claim, which is why the validator reports 4 warnings, not 2.

## Remaining biases
The new material is built on translations made between 1829 and 1917 from texts that are themselves often retellings. Written sources over-represent courts, officials and merchants. Pre-Columbian and Oceanian knowledge is seen through colonial or outside observers. Non-European coverage is still thin next to the Mediterranean, and there are still 204 claims waiting for a passage-level check.

## Remaining uncertain geometry
31 modern country outlines (partial coverage still colours the whole outline), 14 schematic circles (the Indian Ocean at 2,600 km and Guanahani at 260 km are the weakest), and the coastal band width of 0.7° is a visual convention.

## Temporal coverage
Claims now span 2480 BCE to 1803 CE (Humboldt). The coverage grid range is now derived from the data (claim dates and modelled perspective periods), so Cook and Humboldt (1769-1803) are inside it; the panel shows the app timeline, claim dates and modelled periods separately. Dense coverage is still 400 BCE to 1600 CE.

## Corrective review (before merge)
Corrected: coverage-aware rendering in all modes and overlay comparison; Okeanos moved to an independent diagram; guanahani/indian-ocean/atlantic geometry; geometry staleness guard; Zhao Rugua re-dated to 1242 (information collected 1242-1258); Roman claim year 84 to 82 for Ireland; Massalia and Kangju historical names; Greek India claim reclassified as indirect report (Strabo 2.1.9 on Megasthenes); Horowitz metadata; persona categories (individual / collective / community access / scholarly / estimate / unknown), verification shown, unavailable personas not comparable, "home" relabelled as a place lookup, no claim to simulate ordinary people; journeys time-aware (later claims not shown as acquired, retrospective label, reached is not known), malformed `j/jt/js` links clamped, deep link with `jt` but no year synced; Cook antimeridian rendering; map viewer loading/error/retry/source link, annotations only after a successful load, aspect check, pointer-cancel; data-derived coverage range.
Spot-check of high-risk claims (Inca/Mexica retrospective claims, Egyptian royal-inscription claims, Tupaia): one concrete error found and fixed, `tupaia-boscawen-keppel-islands-visited-1769` is now `indirect_report` because Cook only says Tupia had been at "most" of the islands there. All checked retrospective claims already carry `retrospective: true`. Reminder: an exact quotation anchor shows the passage exists, not that it supports the whole claim; levels stay source located / locator confirmed / passage supports (AI check) / expert reviewed, and no claim is expert reviewed.
Not verified in this pass: image licences were not re-read (a Commons API call returned nothing); no local image copies were made. Real Commons loading is not covered by the offline e2e suite (realistic-aspect PNG fixtures plus an aborted-request failure test).
Non-blocking limitations: Cook leg dates are ship's days; Lee's Muharram 734 / 1332 disagreement is recorded on the Ibn Battuta Delhi claim; Tzinacantlan 1486 is assigned and flagged; two sources are uncited (validator warnings).
