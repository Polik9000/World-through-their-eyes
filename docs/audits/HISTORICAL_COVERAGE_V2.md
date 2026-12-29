# Historical Coverage 2.0

Base 8d53a47 (Compare 2.0). [Paired grid, missing claims and source-by-source outcomes](COVERAGE_V2_GRID.md) · [bibliography](../../data/knowledge/sources.json) · [channel assumptions in English and Czech](../../data/knowledge/hubs.json) · [licensing](../LICENSING.md).

**Recommendation:** retain the existing default. Merge the coverage additions subject to CI and keep diffusion experimental. The change fixes real coastal failures and explains specific connections. It only partially reduces the 1950 step and introduces conspicuous adjacent-area differences before 1950.

## What changes under a pin

| Point and year | Role | Before → after |
|---|---|---|
| Timbuktu 1455, −3, 16.77 | Merchant | Neither city → possible reports of Tunis and Oran in both modes. Cadamosto places them on different branches. No witness is credited with both journeys. |
| Mombasa 1593, 39.65, −4.05 | Merchant | Portuguese fort construction supplies a local route to possible awareness of Iberia. The coast remains sensitive to position. |
| Manila 1801, 120.98, 14.6 | Ordinary resident | Default loses central Mexico at the regional transition → galleon trade can still convey it through 1815. Diffusion already had a hypothesis. |
| London 1825, −0.12, 51.51 | Merchant | Three additional coarse targets in both modes through company business involving Canton, Calcutta and Madras. No automatic knowledge of Asian interiors. |
| Tokyo 1875, 139.76, 35.68 | Official | Four → six continental hypotheses by default, five → six in diffusion. The volume order in Fukuzawa's geography supports treating the Americas separately here. |
| Manaus 1895, −60, −3.1 | Merchant | Zero → four named possible calls in both modes. Belém and Santarém are on line 1, Tabatinga and Iquitos on line 2. |
| Buenos Aires 1900, −58.38, −34.6 | Ordinary resident | Water → a local observer with hypotheses about Italy and Iberia from neighbourhood ties. No general continental layer is needed. |
| Honolulu 1900, −157.86, 21.31 | Ordinary resident | Water → a local observer with a possible report of Japan through labour migration. |
| Calcutta 1903, 88.36, 22.57 | Official | No Lesser Antilles target → a possible link to Trinidad in the indenture records. The marker covers a region larger than the island. |
| Sydney 1949, 151.1, −33.85 | Ordinary resident | Diffusion zero → six hypothetical continents. Default already shows seven. Neither result measures individual map literacy. |
| Sydney 1975, same location | Ordinary resident | New Zealand becomes a specific possible destination in both modes. |
| Southern Greenland 2026, −45.5, 60.98 | Ordinary resident | Diffusion zero → one broad hypothesis, Europe, via public affairs with Denmark. Both modes add Scandinavia, the atlas region containing Denmark. The Greenland school series is still missing. |

## Design and interpretation

The first research commit 8fe9d55 fixes the cases before the implementation. Each mode uses the same 173 point labels × 27 dates × five roles, baseline access, no manual society selection. The points include one representative per area and named locations. They are not a population sample. A city label fixes coordinates, without asserting a city was founded at every date. Some missing observers are correct, particularly before island settlement. The strict layer is sampled separately. We built each revision separately because a code-only comparison using today's geometry would hide coastal repairs.

* In **each** mode 22,290 → 22,805 of 23,355 rows have an observer, a gain of 515 cases at four places. Mumbai and New York each gain 135, Buenos Aires 135 and Honolulu 110. Using the region at earlier dates does not imply continuous urban occupation. No previously available observer disappeared in the sample.
* Among 22,290 rows already available per mode, 192 changed in default and 1,177 in diffusion. No earlier feature/tier pair was lost. This metric omits explanations and does not establish historical truth.
* Default in 1800 → 1801 still drops from 2,223 to 1,909 external region features, compared with 1,900 in 1801 before this change. This boundary replaces many named societies with broad regional models. Further work needs local successor evidence.
* In 1949 → 1950, default continental totals stay 4,367 → 4,730. Diffusion formerly jumped 594 → 5,463, now 1,215 → 5,463. The jump shrinks by 621/4,869 (12.8%). In 1949 diffusion still has 569/835 shared cases without any continental hypothesis, down from 651. Do not equate this with historical ignorance.
* Diffusion continental totals in 1949 by role, across 167 shared pins, change from 2 to 115 for ordinary residents, 92 to 180 for travellers, 124 to 209 for merchants, 188 to 351 for officials and 188 to 360 for scholars. Multiple roles at a pin are correlated.
* In 1975, 2000 and 2026, diffusion cases without a continental hypothesis change from 20 to 14, 6 to 0 and 4 to 0 respectively. Yet 30 shared rows in **each** mode in 2026 still lack external region polygons. The default assigns all seven broad areas to every shared case in 2000 and 2026. Such saturation can conceal enormous differences in detail. Internet use is context only. A 2026 estimate does not constitute a 2026 survey.

## Evidence and limits

The release adds 22 bounded site reports and 10 regional channels. Topic groups include shipping, print, recruitment, coercive migration, radio, schooling and public administration. Names, references, audiences, directions, window bounds and scope notes are in the data. A 10–12 km site radius approximates a local audience. The five earlier regional channels concern professional contact in Italy, Japan, northern China, southeastern Australia and New Zealand. The five later ones concern Greenland, travel across the Tasman Sea and Hawaiʻi. Regional channels can reach a connected user and suggest the broader continent. Site events never bypass their role lists. All new channel tiers are hypothetical. Existing independent evidence may already be stronger.

The window bounds are editorial samples. Examples include ten years after the Paris and London map dates, 1870–1900 for the two cable cases, 1890–1914 for Manhattan and 1890–1910 for Honolulu. Recruitment campaigns, wars, policy and censuses anchor other windows. These are not measurements of continuous reception. The two Greenland windows leave 1977–78 unsupported by these channels. Visitor links extend to 2026 as hypotheses, including years of severe travel disruption. A closed window is not evidence that a community forgot.

Two site-specific merchant audiences reuse six existing passage-checked records. See [Cadamosto, via Toet and Hoden](https://www.gutenberg.org/cache/epub/10803/pg10803.txt) and [decree 2054, clause I, lines 1–2](https://www2.camara.leg.br/legin/fed/decret/1824-1899/decreto-2054-25-julho-1895-518881-publicacaooriginal-1-pe.html). Neither audience is directly documented. The strict grid retains 121 distinct claims in 542 rows per mode. The other 561 catalogue entries include individual, indirect, out-of-window and unsampled material. They are not automatically unused throughout the application. In particular the grid skips 1455 and 1895. We evaluated those two dates separately. No catalogue verification was promoted. The existing queue remains 658 passage checks and 24 locator checks.

In a targeted development replay of the 34 additions at their first model year, all 96 intended role cases per mode activated the source. Of these, 86 default and 81 diffusion cases changed a target or tier. Neither strict nor restricted target sets changed. No ineligible role changed a target in that replay. Cairo, Timbuktu book imports and Radio Londres add explanations where the mapped destination already existed. This is a reachability test selected from the new entries, not independent validation.

### School-map hypothesis, diffusion only

[OECD, How Was Life? (2014), table 5.5, printed p. 96](https://www.oecd.org/content/dam/oecd/en/publications/reports/2014/10/how-was-life_g1g43e0f/9789264214262-en.pdf#page=98) gives mean years of education. [The implementation](../../src/lib/knowledge/earlySchool.ts) records the first selected benchmark at or above each scenario threshold, using 1870, 1900, 1920 and 1940. Only the current or a past benchmark can contribute. The chosen series are nondecreasing across these dates. The sample covers Australia, Brazil, Canada, China, Egypt, Japan, Mexico and the US. Every country in the area crosswalk must qualify. Partial areas are excluded, national start dates respected and the proxy ends before 1950. It does not backcast the 15+ series.

Thresholds of one year for officials, scholars or enhanced access, two for merchants and travellers, four for an ordinary resident are editorial assumptions. They order opportunities without estimating attendance probabilities. Existing regional and distance delays still apply. The proxy cannot create a probable rating, an Antarctic target, a particular place, a record or a memory. A dated report has priority. Language, class, gender, exclusion, curriculum and uneven access to maps remain unresolved. National averages do not identify a particular community. No coefficient was fitted to the controls.

## Accuracy and follow-up

The separate controls cover five early places with forbidden cross-regional features, an ocean point and five modern locations with a minimum of two nonpolar horizons. Default passes 55/55 before and after. Diffusion passes 52 → 54/55, gaining ordinary and travelling observers in Osaka in 1948. The ordinary observer in Lyon in 1939 still misses the minimum. The cases were fixed in advance and visible in the script. They are plausibility constraints, not blinded expert observations. We scored them after the early model was fixed. Later modern contacts were motivated by development-grid gaps. Their addition left every control result unchanged. No tuning used the controls.

The new proxy creates a real boundary risk. Of 150 adjacent area pairs at representative points for ordinary residents, diffusion differences of four or more continents rise from zero to five in 1900 and zero to fifteen in 1949. Examples include Japan–Korea, Great Lakes–subarctic Canada and California–Southwest. Some reflect missing coverage, others different calendar delays even within one country. Zero earlier flags often meant abstention on both sides. The 1950 count stays 34. Do not present these edges as measured cultural boundaries.

Priorities are better evidence on specific school materials for omitted countries, ordinary audiences in West Africa and the Horn in 1975, and exchange around Polynesia, the Andes and inland Africa before 1800. London, Paris and Hangzhou in 1500 have no external area polygon for the default ordinary role, which warrants checking local evidence rather than assuming isolation. Lagos (3.39, 6.45) and Mombasa (39.67, −4.05) remain water in the coarse model. Nearby land points at 3.38, 6.46 and 39.65, −4.05 work. The pinned 10m reference did not justify converting the former points to land. The four coastal updates change neither the land classification of 209 inline points nor the location status of the 24 earlier coastal checks.

## Reproduction

Run in a clean checkout of this PR, with Node and npm. The baseline uses only the candidate measurement scripts. The new group definitions identify development questions in both versions.

~~~sh
npm ci
npm run check
npm run research:queue && npm run research:report
node scripts/knowledge/coast.mjs 8d53a47
git worktree add --detach ../coverage-base 8d53a47
cp scripts/knowledge/coverage-{v2,sites}.mjs ../coverage-base/scripts/knowledge/
root=$PWD
out=$(mktemp -d)
(cd ../coverage-base && npm ci && npm run data:build &&
 node scripts/knowledge/coverage-v2.mjs > "$out/before" &&
 node scripts/knowledge/coverage-v2.mjs --control > "$out/cb" &&
 node scripts/knowledge/coverage-sites.mjs "$root/data/knowledge" > "$out/old-sites")
node scripts/knowledge/coverage-v2.mjs > "$out/after"
node scripts/knowledge/coverage-v2.mjs --control > "$out/ca"
node scripts/knowledge/coverage-sites.mjs data/knowledge > "$out/new-sites"
node scripts/knowledge/coverage-report.mjs "$out/before" "$out/after" "$out/cb" "$out/ca" "$out/old-sites" "$out/new-sites" > "$out/grid.md"
diff -u docs/audits/COVERAGE_V2_GRID.md "$out/grid.md"
npm run e2e
~~~
