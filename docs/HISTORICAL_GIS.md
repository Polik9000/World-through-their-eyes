# Historical transport GIS

The opt-in map context is independent of knowledge, transmission and journey calculations. The default switch shows all available networks together for the selected year. The pin and perspective do not filter physical infrastructure. The camera stays in place. Undated surveys and manual imports remain separate under advanced options.

- `#p=rome&y=333&m=known&roads=roman-itinerary` includes 52 references and, in reconstruction mode, 32 independent fragments associated with the Bordeaux itinerary. The year dates the testimony. Gaps are intentional. See [the itinerary](https://zadborda.com/wp-content/uploads/2023/11/Itinerarium-Burd.pdf).
- `#p=rome&y=70&m=known&roads=survey-appia` opens a separate undated survey with 17 place references, 5 solid segments rated Certain by Itiner-e and 25 dashed reconstructions. The atlas year does not date this geometry.
- `#p=rome&y=70&m=known&roads=survey-sea` shows five port references, no shipping lanes.
- In Layers, local import accepts the exact January 2 snapshot OPTIONAL/roads.ndjson.gz from WTTE_HISTORICAL_GIS_RESEARCH.zip. It stays in the browser and is not included in shared URLs. Select construction metadata or the undated group. Pages contain up to 500 records. The 15,214 source edges exclude two null edges and nine flagged segments after filtering, leaving 15,203 experimental records. These are not screened like the curated subset.

## Reproduction and attribution

Run `python3 scripts/import-historical-gis.py /path/to/extracted/archive` after verifying CHECKSUMS. Only screened objects with both publication flags enter the curated data. Each ID appears once. Do not join endpoints or infer dates of operation.

[Itiner-e](https://itiner-e.org/about) © 2024 Brughmans, Pažout, de Soto & Bjerregaard Vahlstrup, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Export 2027-01-02. Selection, removal of embedded places, segmentation including 28981 and conversion for WTTE. Segment authors and bibliography are retained in the details.

[Pleiades](https://pleiades.stoa.org/credits) © Ancient World Mapping Center and Institute for the Study of the Ancient World and contributors, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Representative locations selected and renamed for the itinerary. See each point for contributors, version and source. Wikidata coordinates are [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing). Three individual port coordinates cite factual references, without licensing the underlying publications. Third-party terms remain separate from the software license.

## Annual reconstruction

The first opt-in in reconstruction mode within 300 BCE–400 CE loads a 1.32 MB gzip snapshot. Reproduce with `python3 scripts/dated-roads.py OPTIONAL/roads.ndjson.gz`. The app uses all 3,203 eligible edges without paging. A numerical construction-period label gives the earliest display year, using the later end of a range. Persistence through 400 CE is a model assumption, not a claim about maintenance, use or destruction. Unknown labels, flagged segments and zero-length edges are omitted. Source certainty about alignment does not establish a date of operation. The attested view omits these inferred lines. Where IDs coincide, the curated itinerary takes precedence. Outside this snapshot, period-specific records remain available. No unsupported lines connect reference sites.

Use `#p=rome&y=70&m=known&roads=1` to test the combined overlay. The original source credit and individual contributors apply to the annual selection too.
