# Phase 2 audit: baseline and findings

Written at the start of Phase 2 work and updated as findings were resolved. Baseline figures come from the repository README and tests as they stood before Phase 2; later figures are in [PHASE_2_REPORT.md](PHASE_2_REPORT.md).

## Baseline
| Item | Before |
|---|---|
| Perspectives / claims / features / sources | 11 / 255 / 76 / 77 |
| Tests | 48 unit/data tests; Playwright e2e script present, not in CI |
| Verification | source-level field only; one source above `unreviewed`; no claim-level record |
| Czech | partial dictionary |
| JS bundle | one ~1.3 MB chunk (354 KB gzip) |
| Geometry | modern country outlines and schematic circles for most places; no quality grading |
| Fog / globe / coverage statistics | none |

## Findings
| # | Finding | Severity | Resolution |
|---|---|---|---|
| 1 | Verification was per source, so a real book could "verify" a wrong claim | high | Per-claim verification object and levels; validator rules; UI badge. |
| 2 | Start of knowledge fell back to `earliestPossibleYear`, so possibility looked like knowledge | high | `firstDocumentedYear` is the only start; bounds are shown as `possible`/`inferred`. |
| 3 | Retrospective testimony (e.g. Pliny on Seres, 1st c. CE, via Virgil) dated to the evidence year | high | `retrospective` + `evidenceYear`. 16 claims tagged. |
| 4 | A claim by Pytheas had a `latestPossibleYear` after its documented start | medium | Fixed; validator now rejects the ordering. |
| 5 | Duplicate claim (Latin Europe, Mexico 1519) | medium | Removed. |
| 6 | Whole countries drawn for visits to single ports/coasts (Mexico, Brazil, Anatolia, east Africa, Venezuela) | high | Replaced by points, lines and an approximate region; `geometryQuality` added. 31 modern outlines and 15 circles **remain** and are flagged. |
| 7 | Passage checks found overreach: Pliny's Scandinavia size ("very large" vs unascertained), Canary Islands "visited" vs report, a Tyre visit that is personal testimony, locators missing chapter numbers | high | Corrected and recorded in `verification.corrections` (see VERIFICATION_REPORT.md). |
| 8 | Cattigara position differs 189 km from its Pleiades entry | low | Marked `disputed`; check is reproducible (`research:pleiades`). |
| 9 | Comparison treated "no evidence" on one side like ignorance | high | 11 explicit relations; absence never reported as ignorance. |
| 10 | `docs/DATA_MODEL.md` named fields that do not exist (`memberIds`, `scopeNote`) | low | Fixed. |
| 11 | e2e not in CI; Playwright pinned nowhere | medium | Playwright 1.63.0, CI job, readiness polling, Commons stubbed. |
| 12 | Dataset licence undecided | medium | **Resolved 2026-12-10:** the owner approved CC BY 4.0 (original data and documentation) and MIT (software); see LICENSING.md. |

## Not resolved in Phase 2
See the "not done" lists in PHASE_2_REPORT.md; the largest are 231 unreviewed claims, no expert review, remaining modern outlines/circles, and little global expansion.
