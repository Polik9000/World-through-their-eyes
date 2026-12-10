# Expert review workflow

No claim, source, scenario item or knowledge-chain stage in this dataset is expert-reviewed. Phase 5 prepared the workflow below; it did not perform any review, and no review has been invented.

## What counts

`expert_reviewed` means a **named, qualified human** read the cited passage in an edition and signed off. The validator already refuses the level unless `checkedBy` is `qualified_expert` (claims, scenario items). AI passage checks (`checkedBy: ai_assistant`) stay at `passage_supports` and are labelled "AI check, not expert" in the interface.

## Steps

1. **Choose items.** `npm run research:queue` ranks unverified claims by risk. For expert review, prefer passage-checked claims that are interpretive (documented-unknown, misconception, legendary), `secure` claims, and every scenario item and chain stage that is graded `inferred` or `plausible_access`.
2. **Open an "Expert review" issue** (template in `.github/ISSUE_TEMPLATE/expert-review.yml`). The reviewer states name, affiliation, qualification for the period and language, the edition read, and the outcome.
3. **A maintainer checks the qualification.** The issue alone changes nothing.
4. **Record the review** as a batch file in `data/verification/` with, per claim, a `verification` object:

   ```json
   { "level": "expert_reviewed", "checkedBy": "qualified_expert", "reviewer": "Name, affiliation",
     "checkedOn": "YYYY-MM-DD", "edition": "…", "passageNote": "…", "checks": { … }, "uncertainty": "…" }
   ```

   then `node scripts/research/apply-verification.mjs data/verification/<batch>.json`.
5. **Corrections** the expert asks for go in the same batch (`set`) and are listed in `corrections`, exactly as for AI checks.
6. **Scenario items and chain stages** are edited directly in `data/scenarios.json` and `data/knowledge_chains.json` (a stage records its evidence and a `limits` text; a reviewed stage keeps its certainty class unless the expert shows the class was wrong). The validator checks ids and evidence; it cannot check the expert, so a maintainer must.
7. **Run** `npm run data:validate`, `npm test`, `npm run research:report`.

## What must not happen

- Marking anything `expert_reviewed` from a generated, anonymous or unverifiable review.
- Letting an expert's sign-off on one passage raise the level of sibling claims.
- Quoting an expert in the app without their consent (the issue template asks for it).
