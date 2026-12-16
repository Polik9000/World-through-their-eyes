# Data model

Authoritative schemas: `schema/*.schema.json`. Files in `data/`:

| File | Entity | Key fields |
|---|---|---|
| `perspectives.json` | who is looking | `type` (civilization, community, social_group, individual, aggregate), `existsFrom`/`existsTo`, `communityIds` (individuals), `members` (aggregates), `description`, `existenceNote` |
| `features.json` | places | geometry spec: `country` / `circle` / `point` / `inline` / `unlocated`; `geometryQuality`, `geometrySource`, `geometryMethod`, `disputed`; optional Pleiades id; `modernName` |
| `claims/<perspective>.json` | what they knew | see below |
| `sources.json` | bibliography | `author`, `title`, `kind`, dates, `verification` (`unreviewed` / `source_located` / `locator_checked` / `expert_reviewed`), `access` (observed availability, licence, URLs), `suggestedEdition` |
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
| `firstDocumentedYear` | the one hard start: when the knowledge is attested (for retrospective testimony, the described period) |
| `earliestPossibleYear` / `latestPossibleYear` | uncertainty bounds only; never a start. Between `latestPossibleYear` and the start a claim is "held, not yet documented" |
| `retrospective`, `evidenceYear` | source describes an earlier period than its own composition |
| `persistence`, `lastAttestedYear` | `assumed_continuous` (default) or `attested_period` |
| `validUntilYear`, `endKind` | end of validity: corrected / superseded / attestation_ends / knowledge_lost (needs justification) |
| `attribution`, `subgroup` | whose knowledge: personally_experienced … unsupported_assumption |
| `dimensions` | existence, location, shape, extent, distance, direction, connectivity, accessibility, environment, culture, politics, cosmology |
| `verification` | per-claim level (unreviewed → source_located → locator_confirmed → passage_supports → expert_reviewed), `checkedBy`, `checkedOn`, `url`, `edition`, `passageNote`, `checks`, `corrections`, `competingInterpretations` |
| `citations` | ≥1 `{sourceId, locator}`; locator must be specific (book/page/section) |
| `supersedes`, `transmissionId` | replacement and provenance links |

**Social groups** must use evidence categories `direct_evidence`, `scholarly_generalization`, `plausible_estimate` or `unknown` in `evidenceBasis`, so inference is never passed off as testimony.

**Absence:** a feature with no claim is *no surviving evidence* (grey). Only an explicit `documented_unknown` claim says the perspective knew that it did not know.

## Validation (`scripts/lib/checks.mjs`)
JSON-schema; unique ids; referential integrity; claims inside the perspective's existence period; individuals only within lifetimes; citation presence and locators; evidence-kind vs `evidenceType`; anachronism (claim year before the source's date); supersession consistency; duplicate claims; geometry ring closure and coordinate ranges; aggregate membership; gallery-map licence fields. Errors fail the build; warnings are reported.

Full semantics of the temporal, attribution, geometry and verification fields: [HISTORICAL_DATA_STANDARDS.md](HISTORICAL_DATA_STANDARDS.md). Generated, not hand-edited: `public/data/geometry.json` (inline + modern geometry merged by `build-data`), `data/research/queue.json`, `docs/audits/VERIFICATION_REPORT.md`.


## Phase 3 additions
- **Journey** (`data/journeys.json`, `schema/journey.schema.json`): an itinerary of stops and segments for one individual. Stop `presence` is `attested_present`, `route_inferred`, `reported` or `rumour`; every stop points at claims of the same traveller. Segments have `routeCertainty` (documented / inferred / illustrative), `timingKind` and optional geometry; a segment without geometry says so and is drawn as a dashed connector.
- **World map** (`data/world_maps.json`, `schema/world_map.schema.json`): annotations in normalised image coordinates (0–1, origin top-left) on a gallery map from `maps.json`. `identification` is `label_legible`, `inferred_from_position`, `disputed` or `no_modern_equivalent`; each annotation has a citation. `transformPolicy` is always `none`.
- **Story** (`data/stories.json`, `schema/story.schema.json`): steps hold framing text and an app state; each step must point at claims, a map annotation or a persona, and the validator checks they exist and agree with the step year.
- The persona engine (`src/lib/persona.ts`) has no data file: it regroups resolved claims by `evidenceBasis` and attribution.

## Phase 5 additions

- `data/scenarios.json` (schema `schema/scenario.schema.json`): `templates` (role, region, validity window, inputs: networks, literacy, hypothetical travel; institutions; mobility and education evidence; assumptions; `items` each with a `category` from seven evidence categories, a `basis`, citations, `verification`, optional `requires` gates only on `information_access` and `uncertain_assumption` items, optional `validFrom`/`validTo`, optional informational `acquiredVia`; template-level required `evidenceFrom` and optional `defaultYear`; hypothetical travel entries may carry `validFrom`), `unsupportedRoles`, `suggestedComparisons`. Validated by section 13 of `scripts/lib/checks.mjs`. See [SCENARIOS.md](SCENARIOS.md).
- `data/knowledge_chains.json` (schema `schema/knowledge_chain.schema.json`): `certaintyClasses` and `chains[].stages[]` (`from`, `to`, `medium`, years, place, `carries`, `certainty`, `evidence`, `claimIds`, `limits`). Validated by section 14. See [KNOWLEDGE_CHAINS.md](KNOWLEDGE_CHAINS.md).
- Build outputs `public/data/scenarios.json` and `public/data/knowledge_chains.json` (git-ignored); `atlas.json` gains `scenarioIndex` and `chainIndex`.
- URL parameters `sc`, `scb` (scenario sides) and `ch`, `chs` (chain, stage).

## Settlement layer (`data/settlement/`)

`areas.json` (coarse polygons + economy phases), `zones.json` (named societies: `id`, bilingual `name`, `from`/`to` (no year 0), `certainty`, `areaIds` or `polygons`, `precedence`, optional `successorOf`, `documentedPerspectiveId`, `roleDocumented`, `refs` to `sources.json`), `networks.json` (exchange networks: core and extended areas), `uninhabited.json`. Generic regional zones are generated at build for every area phase. Reconstructed knowledge is generated at run time as synthetic claims (`Claim.recon`, status `reconstructed`, tier `probable|hypothetical`) and is never stored in `claims/`. See `docs/LOCAL_PERSPECTIVE.md`.
