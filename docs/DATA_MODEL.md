# Data model

Authoritative schemas: `schema/*.schema.json`. Files in `data/`:

| File | Entity | Key fields |
|---|---|---|
| `perspectives.json` | who is looking | `type` (civilization, community, social_group, individual, aggregate), `existsFrom`/`existsTo`, `communityIds` (individuals), `memberIds` (aggregates), `description`, `scopeNote` |
| `features.json` | places | geometry spec: `country` / `circle` / `point` / `unlocated`; optional Pleiades id; `modernName` |
| `claims/<perspective>.json` | what they knew | see below |
| `sources.json` | bibliography | `author`, `title`, `kind`, dates, `verification` (`unreviewed` / `locator_checked` / `expert_reviewed`), `suggestedEdition` |
| `events.json` | timeline markers | year, label, perspectives, optional source |
| `transmissions.json` | knowledge flows | from/to perspective, route, years, `confidence`, citations |
| `maps.json` | gallery | image provider/file/licence, projection, `limitations`, `overlayPolicy` |
| `historical_geometry.json` | reconstructions | geometry, `caveat` (required), citations |

## Claim

| Field | Meaning |
|---|---|
| `knowledgeType` | visited · reliable · indirect_report · mentioned · legendary · misconception · documented_unknown |
| `confidence` | secure · probable · uncertain · disputed (qualitative only — no fake percentages) |
| `evidenceType` | primary_source · contemporary_map · secondary_academic · archaeological_evidence · modern_reconstruction · reasoned_inference · speculative_illustration · insufficient_evidence |
| `coverage` | full · partial · coastal · point · local |
| `firstDocumentedYear` | earliest year the knowledge is *attested* (what the engine uses) |
| `earliestPossibleYear` | earliest year it *could* have been known — shown as "possibly known" before attestation |
| `validUntilYear` | when it was lost/superseded, if so |
| `citations` | ≥1 `{sourceId, locator}`; locator must be specific (book/page/section) |
| `supersedes`, `transmissionId` | replacement and provenance links |

**Social groups** must use evidence categories `direct_evidence`, `scholarly_generalization`, `plausible_estimate` or `unknown` in `evidenceBasis`, so inference is never passed off as testimony.

**Absence:** a feature with no claim is *no surviving evidence* (grey). Only an explicit `documented_unknown` claim says the perspective knew that it did not know.

## Validation (`scripts/lib/checks.mjs`)
JSON-schema; unique ids; referential integrity; claims inside the perspective's existence period; individuals only within lifetimes; citation presence and locators; evidence-kind vs `evidenceType`; anachronism (claim year before the source's date); supersession consistency; duplicate claims; geometry ring closure and coordinate ranges; aggregate membership; gallery-map licence fields. Errors fail the build; warnings are reported.
