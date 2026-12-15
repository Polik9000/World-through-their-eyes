# Local perspective of the figure / Místní perspektiva panáčka

English first, česky níže. / Both versions describe the same model.

## English

### The idea

Place the figure anywhere in the world, pick a year, and the atlas shows the world as a **historically informed local inhabitant** of that place and time could have known it. It does not show the nearest famous traveller, and it never keeps the previous perspective when the place changes. The perspective is **derived** from place + year + role + evidence mode (`src/lib/figure.ts`); it is not stored and not patched by an effect, which is what caused the old bugs (see `docs/audits/LOCAL_PERSPECTIVE_REPORT.md`).

### Three separate layers

| Layer | Question | Data | Code |
|---|---|---|---|
| 1. Settlement and culture | Whose people lived here, in this year? | `data/settlement/{areas,zones,networks,uninhabited}.json` | `src/lib/settlement.ts` (`locate`) |
| 2. Documented knowledge | What do surviving sources say this society knew? | existing `data/claims/*` | `src/lib/resolve.ts`, gated by role in `src/lib/local.ts` (`claimAccessible`) |
| 3. Informed estimate | What would an ordinary local person *probably* have known? | derived from layer 1 (areas, adjacency, exchange networks) | `src/lib/local.ts` (`buildObserver`) |

Layer 1 knows nothing about knowledge; layer 2 is untouched by the model; layer 3 never writes into layer 2 and is marked as an estimate everywhere.

### Layer 1: settlement

* 95 **areas** (hand-drawn coarse polygons, clipped to the land mask at build time; modern borders are not used), each with phases of economy. Areas whose phases start after year -3000 (Hawaii 1000 CE, Aotearoa 1250 CE, Iceland 870 CE, Madagascar 400 CE, Eastern Polynesia 800 CE, ...) are "not yet settled" before that.
* 159 **named zones** (Mexica, Inca, Mississippian Cahokia, Athens, ...; certainty `core`, `probable`, `uncertain`; precedence; successor links such as Mexica → Nahua under New Spain) plus 153 **generic regional zones** generated per area and phase (`certainty: uncertain`, flagged *general regional model*). Zones overlap; when two named societies have equal standing the figure is `ambiguous` and the UI offers both. Near a transition the panel says so.
* 6 narrow **uninhabited** regions: Antarctica, the Greenland ice sheet, Arctic Svalbard, early Remote Melanesia, early Lesser Antilles and Bahamas. Deserts (the Sahara!) are inhabited. Open sea has no local perspective; the figure hops to the nearest habitable place with a message when dropped there.
* Model range **-3000 … 1800**. Beyond it the app says "outside the model" instead of inventing a perspective.
* A sweep test (`tests/unit/settlement.test.ts`) checks every land point on a 2° grid in eight years: it resolves or is explicitly uninhabited.

### Layer 3: estimates, tiers and roles

Each society has a **home** ring (its own areas), an **adjacent** ring (areas touching the home areas), and the **exchange networks** (16: Silk Roads, Indian Ocean, Mesoamerican, Andean, ...) that touch it. Rings give tiers:

| Role | home | adjacent | network core | network extended |
|---|---|---|---|---|
| Ordinary inhabitant | probable | hypothetical | – | – |
| Merchant or traveller | probable | probable | probable | hypothetical |
| Official | probable | probable | hypothetical | – |
| Scholar or reader | probable | hypothetical | hypothetical | – |

A trade route is **not** knowledge of the whole route: networks give at most `hypothetical` for the extended ring. Documented claims are gated by role the same way (a community-accessible claim reaches everyone; profession-bound claims reach non-commoners or people living near the place; collective traditions reach officials and scholars, or people living near the place; personal-experience and personally documented claims reach officials and scholars only). Documented claims withheld for a role are counted and explained in the panel.

Estimates are synthetic claims with `isReconstruction: true`, `evidenceType: reasoned_inference`, status `reconstructed` and a tier. They are excluded from `coverageStats`, from the evidence lists and citations of the record view, and from "documented only" mode. Compare mode works between reconstructed perspectives: any entry that rests on an estimate is flagged, drawn lighter and dashed, and listed under its own relation, never as shared documented knowledge.

### Modes and reliability

* **Probable reconstruction** (default): documented + probable + hypothetical, visually separated (documented solid colours; estimates purple and dashed, hypothetical lighter and patterned).
* **Documented only**: only claims that have a source. The persona stays; the map shows the documented part (possibly nothing), and the panel explains that grey is not ignorance.
* Reliability (low / medium / higher, never "certain") rises with a core zone that has documented records and falls for generic regional models.

### Sources

Sources named for areas, zones and networks are general surveys (`data/sources.json`, kind `secondary_academic`, verification `unreviewed`). **No passage or page was checked**; they show where a reader can start, they do not state any individual claim. The panel says so.

### Known gaps (honest list)

* Polygons are coarse; borders inside overlapping societies are approximate; many zones are `probable` with a single general survey.
* The Sahara, Amazon, Siberia, central Africa and much of Australia use generic or continent-scale zones with high uncertainty; Aboriginal Australia is modelled in five very large regional zones.
* Colonial transitions are staged for the Americas (Mexico 1521, Peru 1532, New France/British colonies, the United States 1776+), Cape, Sydney; elsewhere (West Africa 1800 range, South Asia, Southeast Asia) the transition is simplified.
* Tiers are a model, not a measurement. No expert has reviewed zones or ring assumptions.
* The model ends in 1800; 1800–present is not modelled.

### Adding a place

Edit the generators' output files under `data/settlement/` (`areas.json`, `zones.json`, ...), run `npm run data:build` (validation checks bilingual names, years ≠ 0, ring closure, source ids, no individuals as documented perspectives) and `npm test` (the sweep catches gaps).

## Česky

### Myšlenka

Umístěte panáčka kamkoli na světě, zvolte rok a atlas ukáže svět tak, jak ho mohl znát **historicky informovaný místní obyvatel** toho místa a doby. Neukazuje nejbližšího slavného cestovatele a při změně místa si nikdy neponechá předchozí perspektivu. Perspektiva se **odvozuje** z místa + roku + role + režimu dokladů; neukládá se a nepřepisuje ji žádný efekt (příčinu starých chyb popisuje `docs/audits/LOCAL_PERSPECTIVE_REPORT.md`).

### Tři oddělené vrstvy

1. **Osídlení a kultura**: čí lidé zde v daném roce žili (`data/settlement/*`, `src/lib/settlement.ts`).
2. **Doložené znalosti**: co o znalostech této společnosti říkají dochované prameny (stávající `claims`, filtrované rolí).
3. **Informovaný odhad**: co by obyčejný místní člověk *pravděpodobně* znal (domovská oblast, sousedé, výměnné sítě).

### Úrovně a role

Domácí oblast je „pravděpodobná“, sousední a vzdálené sítě „hypotetické“; obchodník dosáhne dál než obyčejný obyvatel. Obchodní cesta **neznamená** znalost celé trasy. Odhady jsou označené jako modelované, nejsou záznamem, nemají citace a v režimu „Pouze doložené“ zcela mizí. Znalosti celé společnosti se nepřisuzují každému obyvateli: filtruje je zvolená role.

### Režimy

* **Pravděpodobná historická rekonstrukce** (výchozí): doložené + pravděpodobné + hypotetické, vizuálně oddělené (odhady fialově a čárkovaně).
* **Pouze doložené**: jen znalosti s pramenem; persona zůstává, šedá neznamená nevědomost.

### Pokrytí a mezery

95 oblastí, 159 pojmenovaných společností, 153 obecných regionálních modelů, 16 výměnných sítí, 6 úzce vymezených neobydlených oblastí (Sahara je obydlená). Model pokrývá roky -3000 … 1800; za nimi atlas hlásí, že je mimo model. Polygony jsou hrubé; zdroje u odhadů jsou obecné přehledy bez zkontrolovaných pasáží; Austrálie, Amazonie, Sibiř a střední Afrika jsou modelovány velmi hrubě; žádný odborník zóny ani předpoklady neposuzoval.
