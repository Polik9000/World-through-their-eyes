# Research workflow

```
Source discovery → Evidence extraction → Candidate claim → Verification → Human review (where applicable) → Published dataset
```

Everything below runs locally or in GitHub Actions with Node 20+ and Python 3 (standard library only). Nothing writes to the dataset without a human committing the result.

| Stage | Tool / artefact | Notes |
|---|---|---|
| Source discovery | `npm run research:probe` → `data/research/source-availability.json` | Which endpoints actually answer, today. Re-run before building an importer. |
| Bibliographic record | `data/sources.json` (`access`: exists / accessible / licence / urls / identifiers, only values you observed) | Deduplicate by author+title before adding; one record per work, not per edition. |
| Evidence extraction | `python3 -I scripts/research/passage.py <cts-urn> <ref> [--grep regex]` | Pulls a passage from the Perseus canonical TEI repositories (CC BY-SA). Output is for reading; the dataset stores paraphrases. |
| Place-name resolution | `npm run research:pleiades` → `data/research/pleiades-check.json` | Confirms every Pleiades id resolves and that its position matches the feature (tolerance 25 km). |
| Candidate claim | Contributor submits the *Historical claim* issue template, or edits `data/claims/*.json` | Candidates start `unreviewed`. |
| Date normalisation | [HISTORICAL_DATA_STANDARDS.md](HISTORICAL_DATA_STANDARDS.md) §2 | No year 0; separate event date, evidence date, bounds. |
| Geometry assignment | `features.json` with `geometryQuality`, `geometrySource`, `geometryMethod` | A point or route unless a defensible region exists. |
| Verification | batch file in `data/verification/` + `npm run research:apply` | [SOURCE_VERIFICATION_GUIDE.md](SOURCE_VERIFICATION_GUIDE.md) |
| Queue | `npm run research:queue` → `data/research/queue.json` | Unverified claims ranked by risk (interpretive classes, retrospective testimony, modern outlines, "secure" without a check), with the best known reading route per cited source. CI fails if the committed queue is stale. |
| Report | `npm run research:report` → `docs/audits/VERIFICATION_REPORT.md` | Levels by claim, source status, per-perspective progress, corrections, partial checks. |
| Validation | `npm run data:validate` (CI) | Schema, references, chronology, geometry, duplicate ids, verification rules. |
| Human review | PR review + `expert_reviewed` records | Required before any claim can be called expert-reviewed. |

## Importers: what exists and what does not

Implemented: Pleiades check (read-only), Perseus passage reader, source availability probe. **Not** implemented, on purpose: bulk import of historical claims. A text corpus can supply passages and names, but turning a passage into a claim needs a reader's judgement about perspective, date, class and geometry. Adding unreviewed claims in bulk would raise the numbers and lower the quality. See [RESEARCH_SOURCES.md](RESEARCH_SOURCES.md) for per-source availability, licences and what each could safely feed.

## Adding a perspective

1. Check source availability first (queue "readable now"). If the key primary sources are not accessible, do not add the perspective yet.
2. Write the perspective with an honest `existsFrom`/`existsTo` and an `existenceNote` stating what is and is not modelled.
3. Add claims only for passages you read; verify them in the same batch.
4. Add features as points/routes/coasts; avoid modern outlines.
5. Run the validator, the tests and the report; add the coverage statement to the PR.
