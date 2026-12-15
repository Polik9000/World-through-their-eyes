# Figure anchors: what rests on evidence in this repository

`src/lib/anchors.ts` decides whose perspective the map takes when a figure stands on a place. An anchor says: *the atlas holds this perspective's own records for this place in these years*. It is not a border and not the view of every inhabitant. The repository's claims record what a perspective **knew** about a place, not where its people **lived**, so only the claims below were accepted as support. Tests (`tests/unit/figure-local.test.ts`) enforce: point features within at most 50 km or one historical inline polygon, never a modern country outline, schematic circle or box; every anchor names claims of the same perspective; years start no earlier than the claim's `earliestPossibleYear`.

| Perspective | Place | Years | Claim | Source locator | Verification | Gap |
|---|---|---|---|---|---|---|
| rome | Rome (point, 50 km) | -509 to 476 | rome-italy-visited-20 | Strabo 6.4.2, 17.3.24 | passage_supports (AI-assisted) | No claim is attached to the feature "rome"; the claim is about Italy, dated 20 CE |
| han-china | han-core polygon | -202 to 220 | han-china-china-visited-80 | Han shu ch. 28 | none (unreviewed) | One coarse shape for the whole period; no feature or claim for Luoyang |
| egypt-new-kingdom | Thebes (30 km) | -1471 to -1070 | egypt-new-kingdom-thebes-egypt-reliable--1471 | Breasted ARE II §266 | passage_supports | One year attested |
| assyria | Assur (30 km) | -857 to -609 | assyria-assur-reliable--857 | Luckenbill ARA I §607 | passage_supports | One year attested |
| mexica | Tenochtitlan (30 km) | 1325 to 1521 | mexica-tenochtitlan-legendary-1325 | Codex Mendoza fol. 2r | passage_supports | Founding date is traditional |
| inca | Cusco (30 km) | 1438 to 1532 | inca-cusco-reliable-1532 | Garcilaso II.11; Cieza 1.92 | passage_supports | Provinces only attested as reports or tribute |

## Removed from the first version, and why

- **Modern outlines used as home or sphere:** Greece, Italy, Anatolia, Iberia, Gaul, Britain, Libya/Maghreb, Egypt, Levant (Rome, Greek); Mesopotamia, Persia, Arabia, Oxus region (Abbasid); Italy, Gaul, Britain, Germania, Ireland, Iberia (Latin Europe); Scandinavia, Iceland, Greenland (Norse); Nubia, Levant (New Kingdom, Assyria); Egypt, Mesopotamia. These features draw whole modern countries or boxes, and the claims on them record knowledge, not settlement. This is what put Rome in the Sahara (10E, 25N) in the year 100 and Greeks in Rome in -600.
- **Schematic circle:** Tarim Basin (Han sphere).
- **Cities without a supporting claim of that perspective:** Baghdad (Abbasid), Hangzhou, Yangzhou, Quanzhou, Chengdu and a free-hand Kaifeng circle (Song), Elephantine (Old Kingdom), the Society Islands (navigators), Athens-area Greece.
- **Provinces only reported or tributary:** Quito, Tumbes, Cajamarca (Inca); Tlatelolco (the same place as Tenochtitlan in practice, and independent until 1470).

Effect: a figure placed away from these few places gets no automatic perspective, and the map says so instead of showing a stand-in. To add an anchor, add a claim that supports the place and time first.
