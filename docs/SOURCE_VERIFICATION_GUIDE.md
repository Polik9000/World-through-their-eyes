# Source verification guide

A real source can still be cited incorrectly. Verifying that a book exists does not verify what the claim says about it. Verification is therefore recorded **per claim**, in the `verification` object, and separately per source.

## Levels (claims)

| Level | What was done | Who may record it |
|---|---|---|
| `unreviewed` | Nothing checked. Citation written from general knowledge. | default |
| `source_located` | The work exists and an edition or scan was found. | anyone |
| `locator_confirmed` | The cited book/chapter/page exists in an accessible edition. | anyone who opened it |
| `passage_supports` | A located passage read in context supports the stated core claim. See the individual checks for its limits. | AI assistant or human; `checkedBy` says which |
| `expert_reviewed` | A named, qualified human expert signed off. | `checkedBy: qualified_expert` + `reviewer` only |

`passage_supports` is not expert review. It means someone read the passage; the UI says "AI check, not expert" when the checker was an assistant.

## Sources, intermediaries and partial checks

A source status describes an edition. `source_located` records a usable bibliographic witness, `locator_checked` a location checked in it. Neither grants passage support to other uses of the same book. An unreviewed original can appear alongside a checked intermediary. Cite both and name the witness actually consulted in `verification.edition`. Distinguish the words attributed to the author from later commentary. An edition key or a URL alone cannot establish that relationship.

- An abstract supports a statement about the abstract. A catalogue can establish a shelfmark or a curator’s description. Neither alone warrants a claim about a manuscript inscription, a disputed itinerary or the argument of a whole article.
- Record OCR as OCR. Check the surrounding section, translation and printed pagination. If an uncertain digit, a proper name or a marginal note changes the result, inspect the scan or another witness. Otherwise narrow or reopen the claim.
- Require confirmed locator and passage support, an edition and at least one located source. Date, holder, place and classification may be partial only if the residual uncertainty is explicit and the claim has been narrowed. An unsupported modern location is allowed only when the feature is explicitly `unlocated` and the note explains why. Leave a disputed identification unmapped.
- Use `locator_confirmed` when the passage or catalogue record has been located but core support is incomplete. Use a lower level if even the locator cannot be established. Correct the fields shown on the map too. Downgrading alone does not hide a record.
- IDs are stable references. Read the current feature, class and dates from the fields, never by parsing a legacy ID. Apply batches in chronological order. A later check can supersede an earlier one. Its date may mark a reappraisal of retained evidence, so consult the batch method and correction history.

## Procedure for one claim

1. **Find an edition.** Prefer an open edition or scan (see [RESEARCH_SOURCES.md](RESEARCH_SOURCES.md)). Use `python3 -I scripts/research/passage.py <urn> <ref>` for Perseus texts.
2. **Locate the passage by the edition's own numbering.** Translations number chapters differently from Latin/Greek sections (e.g. Pliny 4.96–97 is Bostock–Riley Book 4 ch. 27). Record both in the citation locator.
3. **Read the passage and its context**, not just the matching sentence. Separate the ancient author's words from translators' notes: a footnote giving a date or identification is **not** the source.
4. **Check each aspect** and record it in `checks`: `locator`, `passageSupportsClaim`, `perspective` (whose knowledge?), `date`, `place`, `classification` — each `confirmed`, `partial`, `not_supported` or `unchecked`.
5. **Correct the claim** if it overreaches (too broad, wrong date, wrong holder, wrong class) and list the change in `corrections`.
6. **Record uncertainty and competing interpretations** explicitly.
7. **Write `passageNote`** as your own paraphrase. Do not fabricate quotations; add `quote` to a citation only for text you copied from the edition.
8. **Fill `url`, `edition`, `checkedOn`, `checkedBy`.** Record the actual access route and distinguish the original edition from its digital copy.
9. **Level rule:** `passage_supports` requires `checks.passageSupportsClaim: confirmed`. If only part of the claim is supported, either narrow the claim until it is fully supported, or record `locator_confirmed`.

## Batches

Record checks as a batch file in `data/verification/<date>-<topic>.json` (what was read, from which edition, claim-by-claim records and any field corrections) and apply it with `npm run research:apply -- data/verification/<batch>.json`. The batch is the audit trail; `npm run research:queue` and `npm run research:report` regenerate the queue and the report.

## Typical findings (from the first batch)

- A claim summarised a passage as "very large" where the source says "magnitude as yet unascertained".
- A claim said "visited" where the source reports information, not a visit.
- A start date came from a different cited source (Virgil) than the one being read (Pliny).
- A date or identification was in the translator's footnote, not in the ancient text.
- A statement of one author's ignorance had been attached to a whole civilisation.

## Expert review

Not performed on anything yet. To record it, a qualified human reviewer sets `verification.level: expert_reviewed`, `checkedBy: qualified_expert`, `reviewer` (name or ORCID), `checkedOn`, `url`. The validator rejects any other combination.
