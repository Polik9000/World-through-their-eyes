# Historical integrity audit · 26 December 2026

**Verdict.** The expansion adds useful, traceable evidence. The headline “682 of 682” accurately counted labels on main. It overstated the underlying support. This audit retains 658 AI passage checks, returns 24 claims to the queue and finds no expert reviews. Of the 658, only **29** have all six checks recorded as confirmed. A dated text can reliably mention a place whose modern location, audience or date of discovery remains unknown.

## Scope and reproducibility

The baseline is [main at 5d95e0c](https://github.com/Polik9000/World-through-their-eyes/tree/5d95e0cf1deec25b9823581829c3881d2e28d797). [#21](https://github.com/Polik9000/World-through-their-eyes/pull/21) targeted the research branch. [#22](https://github.com/Polik9000/World-through-their-eyes/pull/22) included it and the preceding expansion. [#23](https://github.com/Polik9000/World-through-their-eyes/pull/23) changed presentation, Czech strings and invalid-link handling. Counting the first two PRs independently would double count records. The [ledger reconciliation](HISTORICAL_EXPANSION.md) gives 570 − 1 + 99 + 14 = 682 claims. No code or parameters from #24 were used or changed.

| Measure | Baseline | After audit |
|---|---:|---:|
| AI passage support | 682 | 658 |
| Locator confirmed only, queued | 0 | 24 |
| All six checks confirmed | 19 | 29 |
| Expert reviews | 0 | 0 |
| Sources with a checked locator | 76 | 77 |
| Sources with an edition located only | 40 | 41 |
| Unreviewed sources | 56 | 56 |
| Claims citing exclusively unreviewed sources | 8 | 0 |
| Features, including unlocated names | 396 | 405 |
| Settlement zones, including 248 generic zones | 425 | 427 |

**What was checked.** I joined all 682 claims to the source records, checked the six verification fields, citation coverage, dates, geometry type and batch history, and compared the 306 distinct published claims from the December 21 and 23 batches with their records. I inspected the 41 final-queue entries individually and sampled older records with adverse checks, indirect witnesses, high-confidence labels or unusual dates. I compared selected passages with the editions linked below. This is a risk-based AI audit. It does not independently authenticate the remaining texts, manuscripts or every Czech sentence. No error rate for the entire corpus can be inferred from this sample.

The [new batch](../../data/verification/2026-12-26-integrity.json) records changes to **77 claims** across 16 perspectives and 26 source records, including two new witnesses. Of the 41 entries from #21, 35 were amended, seven of those reopened. Six Ptolemy entries were left unchanged. Four other reopenings come from the December 21 batches and 13 from older material. The check date records this reappraisal. Earlier notes and locators can be retained. The stable IDs sometimes still contain a previous date, class or feature. Use the fields, including `firstDocumentedYear`, `evidenceYear`, `featureId` and `knowledgeType`.

**Traceability.** Before this audit, 372 live records had a matching ID in a batch and 310 had only an in-file verification record. Eight older verifications differed from the latest matching batch. Two of those were promotions from locator to passage support. Both now have a new check against Strabo. The six other discrepancies affect notes, editions, checks or metadata without raising the level. They concern Rome’s Ireland, Thule, Arabia and Iberia, and the Greek Thule and Atlantic records. Preserve the earlier files as history. Replaying only old batches would lose subsequent edits.

## What a level warrants

At baseline, twelve passage records had partial locators, five lacked a positive or partial date check and nine had a negative or unperformed place check **with geometry**. These groups can overlap. A text search, an accessible file and a matching place name are each insufficient to establish the whole claim.

The validator now requires a located witness, the edition consulted, confirmed locator and passage support, results for each dimension and an explanation of limitations. A modern location marked unsupported can coexist with a supported textual mention only for a deliberately unlocated feature. The [generated breakdown](VERIFICATION_REPORT.md) shows **514 partial dates, 481 partial places, 165 partial holders, 44 partial classifications and 87 unsupported modern locations without geometry** among the 658. These numbers overlap. They describe the recorded checks. A validator cannot determine whether a paragraph really says what the atlas claims.

Of the 56 unreviewed bibliography entries, eight are cited in 16 distinct claims. The other 48 have no direct claim citation. This does not exclude use in settlement, journey or other context. Eight Zhou Qufei records formerly cited only the unchecked original. They now cite the translation they actually depend on as well. A second citation never certifies an unread original. See the [source-by-claim join](VERIFICATION_REPORT.md#sources-174) and the [verification guide](../SOURCE_VERIFICATION_GUIDE.md).

## Passage checks and corrections

| Evidence consulted | Finding and change |
|---|---|
| [Ferrand, voyage to China](https://www.gutenberg.org/files/66430/66430-h/66430-h.htm), book I, pp. 39–43, §§15–21, and book II, §63 | The month-long leg runs from Muscat to Kulam on the Malabar coast. Distinguish the dues on Chinese ships from other vessels. The Langabalus encounter is offshore. A later account of the sack of the Chinese port cannot be evidence in 851. Seven entries now describe an occupational reconstruction for that year. Use ports for Kulam and Khanfu and leave Kalah-bar unlocated. |
| [Ibn Fadlan, Arabic edition by James E. Montgomery](https://www.libraryofarabicliterature.org/assets/Mackintosh-Smith-Montgomery-Two-Arabic-Travel-Books-Arabic-only.pdf#page=58), printed pp. 57–62 and 70, §§4–8, 10–15, 39 | Direct inspection of the printed Arabic against the earlier notes confirms the Bukhara audience and 28 days, the winter at Jurjaniya and the 70-day interval to the ruler. Keep the text’s calendar. The earlier Canard OCR was unavailable for comparison. The [imagined logbook](https://www.libraryofarabicliterature.org/assets/Mission-to-the-Volga-Ibn-Fadlans-Logbook.pdf) is a modern reconstruction. The itinerary belongs to the embassy. |
| [Levtzion, abstract](https://www.cambridge.org/core/journals/journal-of-african-history/article/abs/ibnhawqal-the-cheque-and-awdaghost/DAFE5A011369B5292392AC48CC7DDFEE) and the earlier Kramers–Wiet references, I, pp. 58, 89–92, 97–98 | A possible meeting with the creditor at Sijilmasa does not decide whether Ibn Hawqal crossed the Sahara. Neither the full article nor the OCR behind the earlier check could be re-inspected. The file label conflicts with the stated language. Reopen four entries. Use 977 as an approximate account date pending a primary check, without projecting the debt or a personal crossing into 951. |
| [Al-Idrisi, Jaubert I, French OCR](https://archive.org/stream/gographiededrisi01idri/gographiededrisi01idri_djvu.txt), pp. 11, 16–18, 56–59, 65–67, 71–73, 93–94, 139–141 | Separate a settlement named Manisa from the Monbasa variant in a note. Sofala is a country with several settlements. The islands of Sila do not justify a Korean polygon. Keep the distinction between Medina’s commerce and a personal visit. The checks concern this translation, without manuscript collation. |
| [Raven, sections 2–3 and Table 2](https://doi.org/10.1017/S0268416024000183), [Guibert, book II after note 97](https://www.gutenberg.org/cache/epub/4370/pg4370-images.html), [Thorpe, Northumbrian Priests §§57–59](https://archive.org/stream/ancientlawsandi00commgoog/ancientlawsandi00commgoog_djvu.txt) | Only 21 of 52 observations identify a specific residence. These are entries in a selected manorial sample, with repeat observations possible. Pleshey marks the court. The Jerusalem question belongs to children in a cleric’s retrospective story. A collection rule naming two thanes and a priest cannot establish villagers’ geographic knowledge of Rome. Reopen the latter two. |
| [Gautier Dalché, chapter 9](https://press.uchicago.edu/books/HOC/HOC_V3_Pt1/HOC_VOLUME3_Part1_chapter9.pdf), pp. 285, 291, 305 n. 134, compare n. 296. [Fra Mauro detail and transcription](https://commons.wikimedia.org/wiki/File:FraMauro1420Ship.png) | Angeli’s qualified statement about known land does not establish a general Latin belief in a closed Indian Ocean in 1410. Reopen. Fra Mauro records a storm-driven voyage beyond Cape Diab. The modern cape identification and later transmission to Portuguese navigators require separate evidence. |
| [Tibbetts, chapter 4](https://press.uchicago.edu/books/HOC/HOC_V2_B1/HOC_VOLUME2_Book1_chapter4.pdf), p. 17 and plate 4. [Ptolemy, Geography](https://topostext.org/work/209) and [Toomer](https://mathshistory.st-andrews.ac.uk/DSB/Ptolemy.pdf) | Retain the Mountains of the Moon in the account of the Nile. Remove unsupported precision about tributaries and lake shapes. Separate dates of observations from the inference about their location. Ptolemy 2.3.1 gives coordinate evidence for the orientation of northern Britain. Other checks included 3.14, 4.6.34, 5.15, 5.18.8, 6.4 and 6.7. Coordinates in a catalogue establish a description, never an eyewitness visit. |
| [Shiji 123](https://zh.wikisource.org/wiki/史記/卷123), [Hirth’s chronological table](https://archive.org/stream/jstor-592911/592911_djvu.txt) and [Hou Hanshu 88](https://zh.wikisource.org/wiki/後漢書/卷88), Anxi and Daqin | Distinguish the envoy’s visit to Dayuan from reports about goods purchased in Shendu. Remove later campaigns from the entry for his return. The account of Gan Ying turning back precedes a separate general description of Daqin. A record of arrival via Rinan in 166 supplies no precise Levantine origin. Shendu and Daqin now carry no country shapes. |
| [Hirth and Rockhill, introduction pp. 23–27, text pp. 125 and 149–150](https://archive.org/stream/chaujukuahiswork00chao/chaujukuahiswork00chao_djvu.txt) | Use the actual quotations of Zhou Qufei. The Java leg ran **from** Java. A barrier to sailing cannot establish ignorance beyond it. Mirbat is a contested identification. In Zhao’s compilation the luminous tomb is farther away, and the island associated with the giant bird has no name. The modern points for those two legends have been removed from the claims. |
| [Polo, book II, ch. 70, note 5](https://www.gutenberg.org/cache/epub/12410/pg12410-images.html), [Pigafetta in Stanley](https://www.gutenberg.org/cache/epub/74723/pg74723-images.html), [Cortés, second letter](https://archive.org/stream/lettersofcorts01cortuoft/lettersofcorts01cortuoft_djvu.txt), [Álvares, Stanley translation](https://archive.org/stream/narrativeofportu00alvarich/narrativeofportu00alvarich_djvu.txt) | The chronology in Yule’s note puts the fall of Xiangyang before Polo’s possible arrival. Classify the episode as a report dated to his book, including the journey badge. The ten Pigafetta anchors and Cortés’s November entry were findable in context. The Portuguese arrival at Massawa on 7 April 1520 supports a specific party’s experience. Like Chanca’s reports, it does not confer automatic access on an entire European profession. |
| [Herodotus 4.156–159](https://topostext.org/work/22#4.156), [Strabo 2.1.9, 7.3.17 and 15.1.36](https://topostext.org/work/144), [Perseus text](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0099/tlg001/tlg0099.tlg001.perseus-eng4.xml) | Plot Cyrene and Olbia as sites. The latter is a Greek geographer’s report under Roman rule. Strabo names Megasthenes as an envoy. The passage with the dimensions of Palibothra does not explicitly attribute them to him. The later witness now has a separate evidence date. |
| [Cook, August 1769, after leaving Ulietea](https://www.gutenberg.org/cache/epub/8106/pg8106-images.html), [National Library of New Zealand, record 22780802](https://natlib.govt.nz/records/22780802) and [Hereford curator’s account](https://themappamundi.co.uk/mappa-mundi/) | Cook calculated speed from reported durations and proposed island identifications. Keep these separate from Tupaia’s own statements. The Tuki catalogue describes a copy, and the Hereford page describes imagery. Hold three chart records and one Eden record at locator level until direct inspection. |
| [Copán monument manual, pp. 66 and 86](https://www.famsi.org/research/copan/monuments/CopanMonumentManualPart1.pdf), [Barbosa, Stanley translation, Duy and Adem](https://www.gutenberg.org/cache/epub/38253/pg38253-images.html) | The four translated titles agree in order with the Copán records for 731. A title attests a court’s use of a name. The Diu list and Aden traffic support specific routes and cargo directions. They supply no evidence that one sailor visited every destination. Both cases support keeping the distinction between an institution’s record and a reconstructed profession. |

## Outstanding work

Every reopened item has a reason, edition link, checks and uncertainty in the [queue](../../data/research/queue.json). The priority score orders work. It does not measure historical truth. A count of zero automated reading routes refers to the built-in adapters. Some items have publicly accessible links.

| Reopened records | Count | What would resolve the issue |
|---|---:|---|
| Ibn Hawqal | 4 | Inspect the relevant printed pages and the full argument about the creditor and journey. Distinguish travel, a reported debt and a dated account. |
| Latin closed ocean, Jerusalem anecdote and Rome payment | 3 | Establish the specific belief, social group or audience from an appropriate witness. |
| Tuki and Hereford | 4 | Inspect the relevant map inscriptions or features, identify the copy and give a reproducible locator. |
| Han accounts | 3 | Establish Shendu’s identification, the date of the mission to Anxi and the source of the Daqin description. |
| Marco Polo | 3 | Check the dating of Hangzhou and the Land of Darkness and the contradictory siege tradition. |
| Pochteca | 2 | Establish dates for the disguised merchants and Tlatelolco independently of a reign or the perspective’s start year. |
| Zhou and Zhao | 3 | Check Ma-li-pa, the luminous tomb and the unnamed island against their textual traditions. |
| Tupaia and Humboldt | 2 | Check island identifications and the relationship between the river system, the mapped point and the conflicting dates in the account. |
| **Total** | **24** | |

Three reopened records still link a disputed account to a modern candidate despite a negative place check. These concern Mirbat, Boscawen/Keppel and the Casiquiare bifurcation. Their confidence and checks are visible in the queue. A lower level does **not** prevent display. Treat these points as research leads. The audit has not independently collated all OCR with page images or dated every inherited assumption about persistence.

## What reaches the figure

The [activation probe](../../scripts/research/expansion-activation.mjs) calls the existing `figureAt` on 16 land samples, five roles and both evidence modes at each record’s first documented year. It checks all underlying IDs, including non-primary claims, and separately counts the source of an estimate. A generated feature with a similar name cannot pass the test. The strongest observed result for each ID wins. For missing IDs it inspects all compiled zones for a direct perspective or role link and date overlap. The same probe was run against a separate build of the baseline.

| Cohort | Documented mode | Reconstruction only | Context of estimate only | No zone link | Outside zone dates | Other unseen |
|---|---:|---:|---:|---:|---:|---:|
| December 21 additions on main | 5 | 43 | 1 | 47 | 1 | 2 |
| Same 99 after audit | 4 | 47 | 1 | 43 | 1 | 3 |
| December 23 additions on main | 7 | 0 | 0 | 5 | 0 | 2 |
| Same 14 after audit | 0 | 4 | 0 | 5 | 0 | 5 |
| **All 113 after audit** | **4** | **51** | **1** | **48** | **1** | **8** |

- The four direct results are Copán court titles for an official in 731. The one contextual result is the Xingu road to Ipatse. This probe measures resolved records. Unlocated names can be available in the evidence panel without a plotted shape. Failure to appear at a sampled point does not prove global absence.
- At Siraf (52.35° E, 27.69° N) a merchant gets four reports in reconstruction in 947. The test probes nearby land because the original coastal reference point falls in the coarse ocean mask. Adjacent years and an ordinary inhabitant do not get these four. The underlying al-Masʿudi links were accessible here only in indexed excerpts. No new passage certification was granted for them.
- In Baghdad a merchant gets the seven 851 maritime records only in reconstruction and only for the sample year. The personal embassy itinerary does not appear there in 922. A merchant in Paris in 1520 does not acquire the Portuguese embassy’s visit. This accounts for a deliberate reduction in the direct count.
- At Pleshey (0.41° E, 51.8° N) the Essex sample applies to an ordinary inhabitant only as a reconstruction in 1361. The test excludes Paris and adjacent years. This older claim is outside the 113 additions. Both new zone boundaries are approximate editorial windows.
- The 48 records without zone links include individual geographers and travellers, correspondence, transport obligations and named informants. A named point, an interface role or a shipping contract alone cannot establish local receipt. The Okhotsk report predates the Yakutsk zone. The eight other unseen records are six personal reports and two Xingu records. Review social access separately before extending any link.

## Dates, Czech and reuse

The first documented years span **2480 BCE to 2008 CE**. The late evidence consists of 11 entries from [Brazilian decree 2054, clause I, routes 1–8](https://www2.camara.leg.br/legin/fed/decret/1824-1899/decreto-2054-25-julho-1895-518881-publicacaooriginal-1-pe.html), three from a letter of 1 December 1987 and two from the 1988 [Bering programme, pp. 3–5](https://library.alaska.gov/hist/hist_docs/docs/asl_F904_F88_1988.pdf), and two from [Laklak Burarrwanga’s 2008 testimony](https://www.nma.gov.au/exhibitions/encounters/places/north-east-arnhem-land). Preserve the distinction between obligations and sailings, plans and completed visits, and recorded recollection and earlier events.

The Czech review sampled the final 41 records and checked revised passages and visible status labels. Examples include Kulam on the Malabar coast, direction of travel from Java, the distinction between court observations and journeys and the attribution label “Komu se znalost připisuje”. The persona and scenario badges now distinguish editions, locators, passage support and expert review. The Czech dictionary test measures missing strings. It cannot certify meaning, transliteration or idiom.

The project’s CC BY 4.0 grant covers its own contributions. The [licensing notes](../LICENSING.md) identify the separate terms for Raven, the Chicago volumes and reference coordinates. No copied page images or new quotation fields were added. There are 102 missing `access.license` fields among 174 sources, and at least 15 more explicitly defer reuse checks. The absence of terms does not imply public domain. The 56 unreviewed sources lack source or access URLs. Prioritise the eight used in claims. The audit did not obtain republication rights or verify every external link.

## Reproduction

Run from the repository root with dependencies installed.

```sh
npm run check
npm run research:apply -- data/verification/2026-12-26-integrity.json
npm run research:queue
npm run research:report
node scripts/i18n/extract.mjs --missing
node scripts/research/expansion-activation.mjs --ids
git diff --exit-code -- data docs/audits/VERIFICATION_REPORT.md public/data
npm run e2e
```

The audit batch is an overlay on the current catalogue. New source and feature definitions are committed with it. For the before column copy just the probe into the same scripts directory in a separate checkout of the pinned baseline, install dependencies, run `npm run data:build` and run the probe there. The expansion ledger remains a dated snapshot.

Local checks passed for 421 unit tests, TypeScript, the production build and regeneration. The translation scan found zero missing sentences across 4,267 strings. Data validation returned zero errors and five warnings. Five polygons lack local anchors, 29 reference features use modern country outlines, nine use schematic circles, the Azores/Madeira feature is unused and Dyer 2002 remains uncited. All seven local Chromium suites completed, including 177 checks in the main suite, the separate figure, return, comparison and horizons checks, 86 projected journey stops and 73 contact directions. The gallery tests use offline fixtures. They do not prove that external images or archives are available.
