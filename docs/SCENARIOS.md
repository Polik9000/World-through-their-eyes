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

Role, year, literacy, information networks, hypothetical travel. Items are gated by `requires.networks` and `requires.literacy`; gated items are listed as *withheld* with the reason. A request the data cannot support (year outside the window, literacy the evidence does not cover, unknown network, unknown template) returns an explicit reason instead of an empty list.

## Roles not offered (6) and why

Mexica commoner; rural Moravia/Bohemia (no Czech source read); Venetian merchant; Islamic scholar with geographical literature; medieval Indian Ocean sailor; Han educated official. Each states what source work would be needed.

## Spatial rule

Only places with a sourced point, and coastline polylines, are drawn. Region outlines, seas and unlocated places are listed as "not drawn". Nothing is drawn as a radius.

## Comparison

Two roles, or a role against a documented individual perspective. Only the four evidence categories count; assumptions, gaps and hypotheses are not evidence. Wording is "named in both", never "known to both". Comparison across different periods returns a refusal.

## Honest limits

- Templates rest on a small number of texts; a template shows one author's or one scholar's reach, and says so.
- **A genuine evidence-based difference from changing role** (Red Sea mariner against Roman reader of Pliny, both at 80 CE): both name Berenike, Muziris, Sri Lanka, the Indian Ocean and South Asia, but by different kinds of evidence (the mariner through a handbook written by someone in the trade; the reader through Pliny's text). Only the mariner's template names Adulis, Aden, Barygaza, Rhapta, Nelkynda and Thina (the handbook); only the reader's names Coptos, Ocelis and China (Pliny and the Seres claim). This is a difference between two bodies of evidence, not a claim about what any individual knew.
- AI passage checks only; no expert review.
