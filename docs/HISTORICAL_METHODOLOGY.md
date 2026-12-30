# Historical methodology

> For the point-specific rules, limits and experiments see [Observer atlas](audits/OBSERVER_ATLAS.md), [audiences](LOCAL_REPORTS.md) and [living memory](LOCAL_CONTINUITY.md). A pin excludes unauthorised professional and personal leads from the map unless a separate pathway supports the destination. An aggregate society can still show those leads as hypotheses.

1. **Knowledge is not geography.** The atlas records what a perspective *documented*, with the type of knowledge and the evidence for it. The modern outline is a reference layer only.
2. **Absence of evidence ≠ ignorance.** Unmarked land is "no surviving evidence". "Documented unknown" is a separate, explicit class.
3. **Claims, not regions.** Every statement is a dated claim with a citation and locator; the map is computed from claims at the chosen year.
4. **Attested vs possible.** Knowledge appears at the first *documented* year; an earlier "possibly known" state is drawn only when a claim sets `earliestPossibleYear`, and a "held, not yet documented" state only when `latestPossibleYear` is set. Bounds are uncertainty, never a start. Retrospective testimony is dated to the period described, with the evidence date kept separately. Continuity after the last evidence is an explicit assumption (`persistence`), not a fact. Full rules: HISTORICAL_DATA_STANDARDS.md.
5. **Confidence is qualitative** (secure / probable / uncertain / disputed). No numeric probabilities, because none could be defended.
6. **Reconstructions are modern.** Geometry for how a perspective imagined the world (Ptolemy's Indian Ocean, Columbus's Cipango) is separate, labelled, caveated, and never shown as an authentic map. Real maps live in the gallery and are not overlaid when projections are incompatible.
7. **Social groups** (e.g. peasants) rest mostly on scholarly generalisation; each claim states whether it is direct evidence, generalisation, estimate, or unknown.
8. **Individuals** are selectable only within their lifetimes; their knowledge builds on a community perspective (`communityIds`) plus personal claims.
9. **Place names** are the perspective's own historical names, with modern equivalents shown separately.
10. **Review status.** An edition can be located while a particular use of it remains unverified. A mediated passage can support a narrow claim while the original work still awaits inspection. See the [verification guide](SOURCE_VERIFICATION_GUIDE.md) and [current counts](audits/VERIFICATION_REPORT.md).
11. **Known weaknesses:** modern country shapes are poor stand-ins for ancient regions; modern observations are sparse and cannot be projected into earlier centuries, non-Western and oral traditions are under-represented.


## Reading a historical conception of space

[Historical Worldview 2.0](WORLDVIEW.md) attaches a reading to a particular map, surviving copy or passage. Each detail records the type of evidence and a separate description of how the atlas drew it. For example, an island can be plainly present on a globe while its position on our sketch remains an estimate. A disputed modern identification gets a question mark. A symbolic feature can have no modern pin.

A date on the selector refers to a work. The dates of the event described, surviving copy and text can differ. The catalogue search uses a small radius for convenience. Neither proximity nor an estimated transmission route establishes access to a work. These readings sit outside the historical claim counts and verification grades. An omission in either the source or our selective illustration does not establish ignorance.

## Phase 2 additions
- **Verification is per claim** and graded; AI checks never count as expert review (SOURCE_VERIFICATION_GUIDE.md).
- **Geometry honesty:** shapes carry a quality grade; modern outlines and schematic circles are labelled and counted, approximate shapes are dashed.
- **Comparison:** explicit relations (e.g. `only_a`, `a_explicit_unknown`); a feature known to one side and without evidence on the other is *not* reported as the other side's ignorance.
- **Statistics:** counts of documented features per perspective over time. No "percentage of Earth known": that number would depend on arbitrary area weighting and on which features happen to be modelled.

## Estimates of a local person's knowledge

Estimates (probable / hypothetical) come from settlement, neighbouring areas and exchange networks. They are not evidence of any source's statement, carry only general-survey references marked `unreviewed`, are excluded from coverage statistics and citations, and are removed by the *Documented only* mode. Whole-society documented knowledge is not credited to every inhabitant: role gating applies. See `docs/LOCAL_PERSPECTIVE.md`.
