# Role scenarios (Through Your Eyes 2.0)

A scenario is **a researched template for a role in a place and period**, not a simulation of a person. It shows what surviving evidence says about people in that role and what information their role gave them access to. It never says what one person knew.

Data: `data/scenarios.json` (schema `schema/scenario.schema.json`, validated by section 13 of `scripts/lib/checks.mjs`). Engine: `src/lib/scenario.ts` (pure, deterministic, no randomness, no radii, no percentages, no generated biography). UI: `ScenarioPanel`, `ScenarioCard`, `ScenarioMap` (presentation only; all evidence logic is in the engine).

## Templates (5) and what they stand on

| Template | Window | Read |
|---|---|---|
| Greek-speaking merchant-mariner of Roman Egypt | 40–100 CE | The *Periplus of the Erythraean Sea*, McCrindle 1879 (Gutenberg 55054) |
| Roman reader of Pliny | 77–110 CE | Pliny, *Natural History* 6.24, 6.26 and an existing claim on the Seres |
| Florentine factor of the Bardi | 1335–1343 | Pegolotti's *Pratica della mercatura* in Yule (Cathay and the Way Thither) |
| Song inspector of foreign trade | 1200–1260 | Hirth & Rockhill's introduction (pp. 21, 35, 36, 39) and the Zhao Rugua claims |
| Mexica *pochteca* | 1428–1521 | The existing *pochteca* perspective's claims |

## Seven evidence categories (never merged)

named individual · comparable people · scholarly generalization · accessible information · user hypothetical · uncertain assumption · insufficient evidence. An item never moves from one category to another. `user_hypothetical` is created only by the engine from a template's allowed `hypotheticalTravel`; templates cannot contain it.

## Inputs and refusals

Role, year, literacy, information networks, hypothetical travel. Items are gated by `requires.networks` and `requires.literacy` only where they describe conditional access; gated items are listed as *withheld* with the reason. A request the data cannot support (year outside the window, literacy the evidence does not cover, unknown network, unknown template) returns an explicit reason instead of an empty list.

## Three kinds of access, kept apart

1. **How an author acquired information.** Recorded on an item as `acquiredVia` (informational; it never gates). Example: Pliny took the Sri Lanka account from a freedman of Annius Plocamus and the Sinhalese envoys; the Zhufan zhi preface says foreign merchants were questioned.
2. **How a hypothetical reader could reach the work.** `information_access` items. These alone (and `uncertain_assumption` items) may carry `requires.literacy` / `requires.networks`. A reader of Pliny needs literacy and the book, not contacts in the imperial administration.
3. **What a hypothetical person actually knew.** Never asserted. The scenario shows documented evidence, comparable people and generalisations, plus the stated gaps.

Documented facts about a named individual or about comparable people (`named_individual`, `comparable_individuals`, `scholarly_generalization`) never carry `requires`; the validator rejects it, and switching a network off never removes them.

## Temporal rules

- A template has `evidenceFrom`: the earliest year at which its source-derived items exist (for the Periplus the latest year of its 40-70 dating; for Pegolotti, 1340). Items may carry their own `validFrom`/`validTo` (an earlier dated event). No item appears before its start.
- Items linked to atlas claims appear only while every linked claim is `active` at the selected year (resolve semantics). Superseded, lapsed, ended, uncertain-only and not-yet-documented claims are withheld with a reason; claims superseded by an active claim are not drawn.
- Retrospective claims start at their `firstDocumentedYear` and are marked retrospective when `evidenceYear` is later.
- Hypothetical travel is rejected before the evidence for the place exists, and adds no knowledge.
- Zhao Rugua: the Song template starts in 1225, the preface date; see `docs/audits/ZHAO_RUGUA_DATING.md`.

## Roles not offered (6) and why

Mexica commoner; rural Moravia/Bohemia (no Czech source read); Venetian merchant; Islamic scholar with geographical literature; medieval Indian Ocean sailor; Han educated official. Each states what source work would be needed.

## Spatial rule

Only places with a sourced point, and coastline polylines, are drawn. Region outlines, seas and unlocated places are listed as "not drawn". Nothing is drawn as a radius.

## Comparison

Two roles, or a role against a documented individual perspective. Only the four evidence categories count; assumptions, gaps and hypotheses are not evidence. Wording is "named in both", never "known to both". Comparison across periods is allowed (for example the Florentine factor in 1340 against Marco Polo in 1298). Each comparison is labelled `same_period` (the two years are within 25 years of each other) or `cross_period`, with the years shown. A scenario that is unavailable (year outside its evidence window) is refused, which is a different thing from a cross-period comparison. A difference can come from what sources survive, from the roles, from different places and regions, and, across periods, from historical change. The tool lists these possible causes and never assigns one: it does not attribute a difference to occupation.

## Honest limits

- Templates rest on a small number of texts; a template shows one author's or one scholar's reach, and says so.
- **A genuine evidence-based difference from changing role** (Red Sea mariner against Roman reader of Pliny, both at 80 CE): both name Berenike, Muziris, Sri Lanka, the Indian Ocean and South Asia, but by different kinds of evidence (the mariner through a handbook written by someone in the trade; the reader through Pliny's text). Only the mariner's template names Adulis, Aden, Barygaza, Rhapta, Nelkynda and Thina (the handbook); only the reader's names Coptos, Ocelis and China (Pliny and the Seres claim). This is a difference between two bodies of evidence, not a claim about what any individual knew.
- AI passage checks only; no expert review.
