# Historical data standards

These rules decide what may enter `data/` and what each field means. The validator (`scripts/lib/checks.mjs`) enforces everything that can be enforced mechanically; the rest depends on reviewers.

## 1. What a claim says

A claim states **what a perspective documented, believed or imagined about a place at a time** — never what was true. The atlas keeps these apart:

| Concept | Where it lives |
|---|---|
| The actual world | "Actual world" mode (modern reference geometry) |
| Documented knowledge | `knowledgeType` visited / reliable / indirect_report / mentioned |
| Incorrect belief | `knowledgeType: misconception` (a label relative to modern geography; the claim text must say what the source says, not only that it was wrong) |
| Mythological geography | `knowledgeType: legendary` on a `mythical` or `unlocated` feature |
| Explicit ignorance | `knowledgeType: documented_unknown` — only when a source says so |
| Absence of surviving evidence | **no claim**. Shown as "no surviving evidence". Never encoded as ignorance |
| Individual experience vs collective knowledge | `attribution` (below) and the perspective `type` |
| Information accessible but not necessarily known | `includeCommunity` view; always labelled `community_accessible` |

## 2. Time

Years are signed integers with **no year 0** (`-1` = 1 BCE, `1` = 1 CE). Do arithmetic with `addYears` / `yearsBetween`.

| Field | Meaning |
|---|---|
| `firstDocumentedYear` | The one hard start. The year the knowledge is attested *as dated by the evidence* (for retrospective testimony: the described event). The map uses this and nothing else as the start. |
| `earliestPossibleYear` | Terminus post quem. Before the documented start, shown only as "possible" when asked. An uncertainty bound, **never a start**. |
| `latestPossibleYear` | Terminus ante quem for *acquisition*: the knowledge was certainly held by this year although no record survives. Must be ≤ `firstDocumentedYear`. Between it and the documented start the claim is "held, not yet documented" (`inferred`). |
| `evidenceYear` | When the surviving evidence was composed. Defaults to `firstDocumentedYear`. |
| `retrospective` | `true` when the source describes a period much earlier than its own (a 2nd-century historian on 4th-century BCE events). Requires `evidenceYear` > `firstDocumentedYear`. The knowledge is dated to the described period; it is **not** assumed to have been held, continuously, by the author's contemporaries. |
| `persistence` | `assumed_continuous` (default): shown as in effect until `validUntilYear`, and the panel says that continuity after the last evidence is an assumption. `attested_period`: in effect only until `lastAttestedYear`, afterwards "attested earlier, no later evidence" (never "lost"). |
| `validUntilYear` + `endKind` | `corrected`, `superseded`, `attestation_ends`, or `knowledge_lost`. `knowledge_lost` needs evidence of loss, explained in `interpretationNotes`. **Do not invent dates of loss.** |

Mechanical checks: bounds ordering, retrospective consistency, supersession ordering, claims inside the perspective's lifetime, source dates (a source must not predate the claim it supports).

## 3. Whose knowledge

`attribution`: `personally_experienced`, `personally_documented`, `community_accessible`, `profession_accessible`, `collective_tradition`, `unsupported_assumption`. Defaults follow the perspective type. `subgroup` names the holder when the perspective is broader than the evidence (e.g. "Ptolemaic tradition", "Herodotus (own statement)").

Do not assume every Roman knew what Roman scholars wrote. A claim from a scholar belongs on the scholar's perspective, or on the civilisation with a `subgroup`. Conflicting beliefs in the same perspective and period are allowed and both are kept.

## 4. Dimensions

`dimensions` lists *which aspects* the claim concerns: existence, location, shape, extent, distance, direction, connectivity, accessibility, environment, culture, politics, cosmology. A person can know that a place exists, mistake its size and believe it joined to another continent: record those as separate claims with different dimensions rather than one score. The map still shows one primary class per place; the panel lists the aspects.

## 5. Geometry

Every feature has a `geometryQuality`:

| Quality | Meaning | Allowed use |
|---|---|---|
| `point` | A place | settlements, landfalls; disputed locations get `disputed: true` |
| `route` / `coastline` | Polyline through named, approximate positions | voyages; coasts seen from the sea |
| `approximate_region` | Deliberately coarse, project-drawn outline | when a region matters but no reliable boundary exists |
| `modern_reference` | Outline of today's country | only to *locate* a place; shown with a warning; avoid for visited/reliable knowledge |
| `schematic_circle` | Illustrative disc | no historical basis; flagged; to be replaced |

Rules: a documented visit to one port is a **point**, never a country. Inline geometry must state `geometrySource` and `geometryMethod`. Approximate shapes are drawn dashed. Historical political borders are a separate, optional layer and never imply knowledge. The validator prints how many features still use modern outlines or circles.

## 6. Verification status (per claim)

`unreviewed` → `source_located` → `locator_confirmed` → `passage_supports` → `expert_reviewed`. See [SOURCE_VERIFICATION_GUIDE.md](SOURCE_VERIFICATION_GUIDE.md). Never mark a claim verified because it is plausible. Never record an AI check as expert review. Never invent quotations, page numbers, URLs, DOIs or archival references: if you did not see it, leave it out.

## 7. Social groups and oral traditions

A social group never has one universal profile. Use `evidenceBasis` (`direct_evidence`, `scholarly_generalization`, `plausible_estimate`, `unknown`) and name the study behind a generalisation. Absence of writing is not limited knowledge. Do not publish culturally restricted traditional knowledge; use only material the community or an institution has made public, and cite it.

## 8. Licensing and attribution

Original data is CC BY 4.0 (see LICENSING.md). Record the licence of every third-party dataset or image you use (see [LICENSING.md](LICENSING.md)). Store paraphrases of passages (`passageNote`), not extended quotations from texts whose licence forbids it.
