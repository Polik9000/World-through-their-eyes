# Local perspective: reproduction, causes, results

## Reproduction before the change

Playwright drove the pre-change build (`scratchpad` script; screenshots `docs/screenshots/local-perspective/before-*.png`; after: `after-*.png`).

| Step | Observed (before) |
|---|---|
| Figure at Athens, 400 BCE | status `none`: Athens was not an anchor (anchors: Rome, Han, Thebes, Assur, Tenochtitlan, Cusco); header stayed on the previously chosen perspective |
| Figure moved Greece → Chicago / Oregon / Texas, 1400 | header stayed **Ancient Greece**; map greyed (`.stage.fig-stale`); empty-state "Not modelled at this date. Ancient Greece is only modelled for 800 BCE – 30 BCE" |
| Figure moved to China 1500 | same stale Greece |
| Figure moved to Mexico 1500 | switched to Mexica (an anchor) |

## Causes (both confirmed)

1. `src/App.tsx` stored the perspective in state and an effect only overwrote it when `figureAt` returned a `follow` perspective. With `status: 'none'` the old perspective survived (**state patched by effect, not derived**).
2. Two separate grey-outs: `.stage.fig-stale` dims the whole map when the figure has no match, and independently `resolveKnowledge` returned `exists: false` once the year left the stale perspective's `existsFrom/existsTo`, replacing the map with the "not modelled" empty state.
3. Perspectives exist only where the atlas has **claims** (31 perspectives), so there was nothing to follow in most of the world; anchors covered six small places.

## What changed

* Perspective is derived: `local:<zone>` per place/year/role/evidence (`src/lib/figure.ts`, `src/lib/local.ts`), every consumer receives a valid synthetic `Perspective`; nobody lived there → explicit `local:none` state with a reason and the nearest inhabited place; never the previous perspective.
* The grey-out class was removed; the empty state is reserved for documented perspectives.
* New settlement layer (`data/settlement/`), role-aware documented layer, separate reconstructed layer (`docs/LOCAL_PERSPECTIVE.md`).

## Where each check lives

Unit tests: `tests/unit/settlement.test.ts` (land sweep, examples from the brief), `tests/unit/figure-local.test.ts` (Greece → America → Asia, fixed place over time, 1 BCE/1 CE, strict vs reconstruction, roles, URL, panel states, compare of local perspectives). End-to-end: `tests/e2e/run.mjs` (real browser: Athens, Chicago, Beijing, Tenochtitlan 1300/1500/1530, Cusco, Cahokia, open sea, Hawaii 500, 1900, Sahara, evidence toggle, manual choice, compare, drag the pawn, phone 390×844).

## Still open

See "Known gaps" in `docs/LOCAL_PERSPECTIVE.md`.
