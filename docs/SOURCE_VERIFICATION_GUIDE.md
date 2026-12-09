# Source verification guide

A real source can still be cited incorrectly. Verifying that a book exists does not verify what the claim says about it. Verification is therefore recorded **per claim**, in the `verification` object, and separately per source.

## Levels (claims)

| Level | What was done | Who may record it |
|---|---|---|
| `unreviewed` | Nothing checked. Citation written from general knowledge. | default |
| `source_located` | The work exists and an edition or scan was found. | anyone |
| `locator_confirmed` | The cited book/chapter/page exists in an accessible edition. | anyone who opened it |
| `passage_supports` | The passage and its context were **read** and support the claim's perspective, date, place and classification. | AI assistant or human; `checkedBy` says which |
| `expert_reviewed` | A named, qualified human expert signed off. | `checkedBy: qualified_expert` + `reviewer` only |

`passage_supports` is not expert review. It means someone read the passage; the UI says "AI check, not expert" when the checker was an assistant.

## Procedure for one claim

1. **Find an edition.** Prefer an open edition or scan (see [RESEARCH_SOURCES.md](RESEARCH_SOURCES.md)). Use `python3 -I scripts/research/passage.py <urn> <ref>` for Perseus texts.
2. **Locate the passage by the edition's own numbering.** Translations number chapters differently from Latin/Greek sections (e.g. Pliny 4.96–97 is Bostock–Riley Book 4 ch. 27). Record both in the citation locator.
3. **Read the passage and its context**, not just the matching sentence. Separate the ancient author's words from translators' notes: a footnote giving a date or identification is **not** the source.
4. **Check each aspect** and record it in `checks`: `locator`, `passageSupportsClaim`, `perspective` (whose knowledge?), `date`, `place`, `classification` — each `confirmed`, `partial`, `not_supported` or `unchecked`.
5. **Correct the claim** if it overreaches (too broad, wrong date, wrong holder, wrong class) and list the change in `corrections`.
6. **Record uncertainty and competing interpretations** explicitly.
7. **Write `passageNote`** as your own paraphrase. Do not fabricate quotations; add `quote` to a citation only for text you copied from the edition.
8. **Fill `url`, `edition`, `checkedOn`, `checkedBy`.** The validator refuses a level above `unreviewed` without them.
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
