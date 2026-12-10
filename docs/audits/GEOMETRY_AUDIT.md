# Geometry audit: overseas territories and coverage (Phase 4)

## The bug

Selecting Ancient Greece in 300 BCE highlighted French Guiana and other French overseas territories.
`data/features.json` defined `gaul` as the modern states `FRA, BEL, LUX`. The Natural Earth 1:50m country polygon for
`FRA` includes Guadeloupe, Martinique, French Guiana, Réunion and Mayotte, so the generated MultiPolygon in
`public/data/modern_geometry.json` carried them. Two further faults sat behind it: the only Greek evidence for Gaul is the
colony of Massalia plus reports about the Celts, yet the whole region was marked *visited*; and the claim's `coverage`
field (`coastal`, `point`, `local`) only reduced opacity and never changed the shape drawn.

## What was audited

Every feature built from modern country polygons (31 `countries` features) was checked for polygon components lying more
than 6° from the main body, which is how overseas territories and remote islands show up.

| Feature | Unrelated components found | Resolution |
|---|---|---|
| gaul (FRA, BEL, LUX) | French Guiana, Guadeloupe, Martinique, Réunion, Mayotte, Corsica | `home` box [-5.5, 41.2, 9.8, 51.2] plus `exclude` for Corsica |
| iberia (ESP, PRT) | Canary Islands, Madeira, Azores | `home` box [-10.5, 35.5, 4.6, 44.2] (Balearics stay) |
| scandinavia (NOR, SWE, DNK, FIN) | Svalbard, Jan Mayen | `home` box [4, 55, 32, 72] |
| japan | Ryukyu, Bonin, Hokkaido (not Japanese in the periods covered) | `home` box [128, 30, 146, 41.7] |
| india (IND, PAK, BGD, NPL) | Andaman and Nicobar Islands | `exclude` box |
| greater-antilles-other (JAM, PRI) | none: deliberately two islands | `allowDisjoint: true` |
| britain, denmark, netherlands, usa and all others | none (Natural Earth 1:50m already separates these territories) | no change |

The Netherlands and the USA are not features in this atlas. Britain (GBR) and Denmark (DNK) carry no overseas parts in
the 1:50m data. Greenland is its own feature.

The "actual world" borders layer (`borders.json`) deliberately shows modern states and is unchanged.

## Fixes

1. `scripts/build_geometry.py` supports `home` (keep components inside a box), `exclude` (drop components inside a box)
   and `allowDisjoint`. **It now fails the build** when a country feature has a component more than 6° from its main body
   and no `home`, `exclude` or `allowDisjoint` is declared, so this error cannot return silently.
2. Gaul: the documented Greek presence is a separate point feature `massalia` (Pleiades 148127). Claim
   `greek-gaul-visited--420` now points to it and cites Thucydides 1.13 (passage read in the Perseus TEI text). The interior is a
   new `indirect_report` claim (`greek-gaul-indirect_report--440`, Herodotus 2.33, read in the Perseus TEI text), drawn as an indirect
   report only. Herodotus' Celts "beyond the Pillars of Heracles" is recorded as a misplacement, not as Greek travel.
3. Okeanos: the 2,200 km `atlantic-ocean` circle is gone. The Greek world-encircling river is the unlocated feature
   `okeanos` (a cosmological belief) and appears only in Reconstruction mode as the schematic ring
   `greek-okeanos-ring` (`data/historical_geometry.json`, marked arbitrary in size and centre). `atlantic-ocean`
   now means the real open North Atlantic (a derived ocean-minus-land polygon, `approximate_region`) for the medieval
   Sea of Darkness and Columbus claims.
4. Claim coverage now changes what is drawn. `build_geometry.py` derives, for every country, circle and inline polygon
   feature, `<id>~coastal` (the part of the shape within 0.7° of the sea) and `<id>~point` (a marker at the feature's
   anchor). The map draws `coastal` claims on the coastal band and `point`/`local` claims as a marker; `full` and
   `partial` still draw the whole shape (`partial` at reduced opacity). Coastal and point variants are dashed.
   Where no variant exists the full shape is the fallback.
5. Tests (`tests/unit/geometry.test.ts`): connectedness of every country outline, bounding-box regions for Gaul, Iberia, Britain,
   Ireland, Italy, Scandinavia, Germania, Japan, India and Greece, absence of the named overseas territories, variant
   presence for every claim that needs one, coverage-to-geometry selection, and the Greece/300 BCE Massalia, Gaul and Okeanos case.

## Remaining findings (not fixed, documented)

- 31 features still draw modern country outlines for visited/reliable knowledge; most are coarse and are labelled as modern
  reference outlines in the UI. `partial` coverage still colours the whole outline.
- 14 schematic circles remain (ferghana, tarim-basin, golden-chersonese, sahara-interior, west-africa-sudan,
  central-africa-interior, southern-africa, nile-sources, volga-bulgaria, azores-madeira, indian-ocean, northeast-north-america,
  guanahani, lesser-antilles). `guanahani` (260 km radius for one island of disputed identity) and `indian-ocean` (2,600 km)
  are the least defensible and are candidates for replacement by points or coast lines.
- The coastal band uses a fixed 0.7° (about 75 km); it is a visual convention, not a historical distance.
- The `point` marker of a country-sized feature sits at an arbitrary representative point; a claim that is really about a
  city should point at a city feature (as `massalia` now does) instead.
- Balearic Islands remain in `iberia` and Sicily/Sardinia in `italy`; both are defensible.

## Corrective review (before merge)

- **Coverage-aware drawing everywhere.** `src/lib/coverage.ts` (`drawTarget`) decides what is drawn for a claim: `full`/`partial` draw the
  whole region (`partial` lighter and dashed), `coastal` draws only the `~coastal` band, `point`/`local` draw only a `~point` marker, and a
  narrow claim with no variant is **not** filled: it gets a dashed outline only ("unresolved"). The old silent fallback to the full polygon is gone.
  `~point` variants exist only when a feature declares a sourced `anchor` (none do yet), so country-sized `point`/`local` claims are outline only.
- **Overlay comparison** narrows each side separately. A feature is "shared" only when both sides resolve to the same drawn geometry;
  a coastal claim against a full claim is shown as two different extents (`same_feature_different_extent`), never as agreement.
- **Okeanos** is a `cosmological_diagram` with `coordinateSpace: 'diagram'`: it has no coordinates and cannot reach the Earth map layer
  (`isEarthReferenced`). The text states that Herodotus (4.36, 4.8, 2.21, 2.23) criticised the circular map convention and does not
  attribute the belief to all Greeks.
- **Circles** fell from 14 to 10. `guanahani` is now unlocated (disputed identity), `indian-ocean` and `atlantic-ocean` are sea boxes
  (`approximate_region`), `azores-madeira` and `lesser-antilles` are land boxes around the real island groups.
- **Reproducibility.** `public/data/modern_geometry.json` carries `meta {specHash, scriptSha256, referenceSha256}`; the validator reports
  "is stale" if the feature spec or `build_geometry.py` changed without regenerating, so a committed geometry file cannot silently diverge.
- **Still open:** 31 modern country outlines (levant, mesopotamia, egypt, india, iberia, italy and britain are the most visible); they are
  labelled "modern reference outline" and `partial` is dashed, but they remain coarse. Ten schematic circles remain (ferghana, tarim-basin,
  golden-chersonese, sahara-interior, west-africa-sudan, central-africa-interior, southern-africa, nile-sources, volga-bulgaria,
  northeast-north-america). The 0.7 degree coastal band is a visual convention. Levant and britain carry point/local claims without an anchor.
