# PR #24 experiment outputs

[Interpretace, omezení a příkazy](../PR24_INDEPENDENT_AUDIT.md). Výstupy z běhů na stejném historickém atlasu po #25. Vývojové testy se do externích sond nepočítají. Verze c361996 označuje výsledný engine. Z výpisů byly vypuštěny servisní zprávy, sjednoceny nadpisy a nahrazeno označení pracovního stromu identifikátorem commitu. Desetinná tečka a čárka oddělující tisíce odpovídají anglickému výstupu skriptů.

## External evidence

| Coverage probes | d7ff63e | a410e3c | c361996 |
|---|---:|---:|---:|
| T1 | area-italy probable network / area-italy probable network | area-italy probable network / area-italy probable network | area-italy hypothetical network / area-italy hypothetical network |
| T2 | area-deccan-south-india probable network | area-deccan-south-india probable network | area-deccan-south-india hypothetical network |
| T3 | area-nile-egypt probable network, egypt hypothetical individual | area-nile-egypt probable network, egypt hypothetical individual | area-nile-egypt hypothetical network, egypt hypothetical individual |
| C1 | area-gaul-france hypothetical network | gaul hypothetical record | gaul hypothetical record |
| D1 | — | — | — |
| D2 | — | — | — |
| D3 | — | — | — |
| D4 | — / — | — / — | — / — |
| D5 | — | — | — |
| D6 | — | — | — |
| D7 | — | — | — |
| R1 | — | — | — |
| Region recovered | 4/12 | 4/12 | 4/12 |

| Chronology controls | d7ff63e | a410e3c | c361996 |
|---|---:|---:|---:|
| N1 | — | — | — |
| N2 | — | — | — |
| N3 | — | — | — |
| No premature signal | 3/3 | 3/3 | 3/3 |

## d7ff63e and a410e3c compared

Made by scripts/knowledge/compare.mjs.

### Development cases (original targets, not independent validation)

| Group | Cases | d7ff63e | a410e3c |
|---|---:|---:|---:|
| People who dealt with each other knew of each other | 21 | 17 | 21 |
| A chain of partners does not carry knowledge from end to end | 19 | 8 | 19 |
| News that came with an office or an envoy stays with those who served | 16 | 2 | 16 |
| No anachronisms | 21 | 20 | 21 |
| The end of a contact is not forgetting, and memory is not forever | 26 | 11 | 25 |
| Texts, maps and traditions outlast memory for those who could use them | 38 | 14 | 38 |
| Settlers remember where they came from, others do not inherit it | 10 | 2 | 10 |
| Documented losses and refusals | 5 | 3 | 5 |
| Contacts belong to those who had them | 6 | 5 | 6 |
| After 1800 the region decides, not a fixed lead of one occupation over another | 28 | 12 | 28 |
| **All** | **190** | **94** | **189** |

| What was wrong (a case can have several faults) | d7ff63e | a410e3c |
|---|---:|---:|
| knows what the case rules out | 20 | 0 |
| does not know what the case expects | 60 | 1 |
| knows it with another strength | 22 | 1 |

### Hidden claims, checked direct evidence (other authored data remain)

Both engines with the claim table hidden, asked about 221 regions of which a record of the same society and year exists.

|  | d7ff63e | a410e3c |
|---|---:|---:|
| documented regions the engine arrives at | 108 (48.9%) | 132 (59.7%) |
| of these "probable" | 69 | 46 |
| regions beyond home it shows in the same situations, on average | 10.3 | 11.3 |
| of these confirmed by any record of the society up to that year | 64.7% | 70.2% |
| negative questions available | 4 | 4 |
| regions it shows although the record says that they were unknown | 0 | 0 |

### What disappears

Union of the two sets of change years, for five occupations in 34 places.

|  | d7ff63e | a410e3c |
|---|---:|---:|
| steps in time compared | 14,149 | 14,149 |
| steps in which something disappears | 452 | 707 |
| ALL entries lost, including fading and 1801 | 3,907 | 4,275 |
| of ALL losses, documented or probable before | 2,086 | 17 |
| entries that end after a period of fading memory or an old record | 0 | 4,212 |
| other losses excluding fading and 1801 | 3,148 | 54 |
| of these documented or probable the year before | 1,651 | 17 |
| entries that end in 1801, where the atlas changes to regional models | 759 | 9 |

### How many other regions people know

One place in each of the 95 regions: median, 90th percentile and maximum of 95.

| Period | Occupation | d7ff63e | a410e3c |
|---|---:|---:|---:|
| before 1500 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| before 1500 | merchant | 9 / 20 / 32 | 3 / 10 / 17 |
| before 1500 | traveller | 4 / 11 / 25 | 2 / 5 / 14 |
| before 1500 | official | 5 / 13 / 25 | 2 / 6 / 13 |
| before 1500 | scholar | 4 / 11 / 19 | 2 / 6 / 16 |
| 1500–1800 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| 1500–1800 | merchant | 7 / 21 / 30 | 3 / 10 / 15 |
| 1500–1800 | traveller | 4 / 10 / 25 | 2 / 5 / 14 |
| 1500–1800 | official | 4 / 13 / 21 | 2 / 7 / 13 |
| 1500–1800 | scholar | 3 / 11 / 18 | 2 / 6 / 11 |
| since 1801 | commoner | 1 / 3 / 6 | 1 / 4 / 6 |
| since 1801 | merchant | 6 / 11 / 15 | 4 / 8 / 15 |
| since 1801 | traveller | 5 / 10 / 14 | 3 / 7 / 14 |
| since 1801 | official | 5 / 9 / 13 | 3 / 7 / 16 |
| since 1801 | scholar | 3 / 9 / 12 | 3 / 8 / 14 |

### "Documented only"

12,240 people compared, 4 differences (norse-scandinavia 4).

### Speed

d7ff63e: 0.54 ms per person, a410e3c: 0.96 ms per person, 7,600 people each.

## d7ff63e and c361996 compared

Made by scripts/knowledge/compare.mjs.

### Development cases (original targets, not independent validation)

| Group | Cases | d7ff63e | c361996 |
|---|---:|---:|---:|
| People who dealt with each other knew of each other | 21 | 17 | 8 |
| A chain of partners does not carry knowledge from end to end | 19 | 8 | 19 |
| News that came with an office or an envoy stays with those who served | 16 | 2 | 16 |
| No anachronisms | 21 | 20 | 21 |
| The end of a contact is not forgetting, and memory is not forever | 26 | 11 | 23 |
| Texts, maps and traditions outlast memory for those who could use them | 38 | 14 | 34 |
| Settlers remember where they came from, others do not inherit it | 10 | 2 | 10 |
| Documented losses and refusals | 5 | 3 | 5 |
| Contacts belong to those who had them | 6 | 5 | 6 |
| After 1800 the region decides, not a fixed lead of one occupation over another | 28 | 12 | 18 |
| **All** | **190** | **94** | **160** |

| What was wrong (a case can have several faults) | d7ff63e | c361996 |
|---|---:|---:|
| knows what the case rules out | 20 | 1 |
| does not know what the case expects | 60 | 11 |
| knows it with another strength | 22 | 19 |

### Hidden claims, checked direct evidence (other authored data remain)

Both engines with the claim table hidden, asked about 221 regions of which a record of the same society and year exists.

|  | d7ff63e | c361996 |
|---|---:|---:|
| documented regions the engine arrives at | 108 (48.9%) | 132 (59.7%) |
| of these "probable" | 69 | 35 |
| regions beyond home it shows in the same situations, on average | 10.3 | 11.3 |
| of these confirmed by any record of the society up to that year | 64.7% | 70.2% |
| negative questions available | 4 | 4 |
| regions it shows although the record says that they were unknown | 0 | 0 |

### What disappears

Union of the two sets of change years, for five occupations in 34 places.

|  | d7ff63e | c361996 |
|---|---:|---:|
| steps in time compared | 15,961 | 15,961 |
| steps in which something disappears | 452 | 740 |
| ALL entries lost, including fading and 1801 | 3,907 | 4,329 |
| of ALL losses, documented or probable before | 2,086 | 12 |
| entries that end after a period of fading memory or an old record | 0 | 3,241 |
| other losses excluding fading and 1801 | 3,148 | 1,088 |
| of these documented or probable the year before | 1,651 | 12 |
| entries that end in 1801, where the atlas changes to regional models | 759 | 0 |

### How many other regions people know

One place in each of the 95 regions: median, 90th percentile and maximum of 95.

| Period | Occupation | d7ff63e | c361996 |
|---|---:|---:|---:|
| before 1500 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| before 1500 | merchant | 9 / 20 / 32 | 3 / 10 / 17 |
| before 1500 | traveller | 4 / 11 / 25 | 2 / 5 / 14 |
| before 1500 | official | 5 / 13 / 25 | 2 / 6 / 13 |
| before 1500 | scholar | 4 / 11 / 19 | 2 / 6 / 15 |
| 1500–1800 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| 1500–1800 | merchant | 7 / 21 / 30 | 3 / 10 / 15 |
| 1500–1800 | traveller | 4 / 10 / 25 | 2 / 5 / 14 |
| 1500–1800 | official | 4 / 13 / 21 | 2 / 7 / 13 |
| 1500–1800 | scholar | 3 / 11 / 18 | 2 / 6 / 11 |
| since 1801 | commoner | 1 / 3 / 6 | 1 / 4 / 6 |
| since 1801 | merchant | 6 / 11 / 15 | 3 / 7 / 15 |
| since 1801 | traveller | 5 / 10 / 14 | 3 / 7 / 14 |
| since 1801 | official | 5 / 9 / 13 | 3 / 7 / 16 |
| since 1801 | scholar | 3 / 9 / 12 | 3 / 8 / 14 |

### "Documented only"

12,240 people compared, 4 differences (norse-scandinavia 4).

### Speed

d7ff63e: 0.94 ms per person, c361996: 1.72 ms per person, 7,600 people each.

## Provenance and modern coverage

```text
{
  networks: 18,
  legs: 200,
  bilateral: 194,
  referenced: 22,
  dated: 39,
  datedAndReferenced: 21,
  lineageLinks: 107,
  lineageRefs: 3,
  carriers: 53,
  copies: 79,
  events: 250,
  copiesWithLongGaps: 52,
  partialAreas: 13,
  rows: 747,
  missingCountries: 29,
  incompleteSchool: 8
}
Documented only, regional observers without a pin {
  atlasClaims: 682,
  linkedAtEvidenceYear: 261,
  observers: 655,
  distinctVisibleClaims: 167,
  reopened: 24,
  reopenedLinked: 10,
  reopenedVisible: 0
}
Selected paths with at least one declared leg {
  all: 5401,
  noLegRef: 5048,
  anyUnreferenced: 5148,
  probable: 24,
  probableWithoutLegRef: 0
}
Original statistics { staleByOverTenYears: 114, remotePromotionsUsingBorrowedOrMissing: 0 }
```

| Commoner, statistical component only | Year | Probable | Possible only | No signal |
|---|---:|---:|---:|---:|
| a410e3c | 1850 | 0 | 12 | 83 |
| a410e3c | 1900 | 15 | 28 | 52 |
| a410e3c | 1950 | 43 | 36 | 16 |
| a410e3c | 1960 | 44 | 41 | 10 |
| a410e3c | 1980 | 59 | 30 | 6 |
| a410e3c | 2000 | 75 | 20 | 0 |
| a410e3c | 2026 | 86 | 9 | 0 |
| c361996 | 1850 | 0 | 0 | 95 |
| c361996 | 1900 | 0 | 0 | 95 |
| c361996 | 1950 | 35 | 48 | 12 |
| c361996 | 1960 | 42 | 43 | 10 |
| c361996 | 1980 | 56 | 35 | 4 |
| c361996 | 2000 | 63 | 31 | 1 |
| c361996 | 2026 | 74 | 20 | 1 |

### Intermediate engine 8dc7956 before the final evidence limits

```text
Selected paths with at least one declared leg {
  all: 5811,
  noLegRef: 5419,
  anyUnreferenced: 5537,
  probable: 1160,
  probableWithoutLegRef: 1122
}
```

## Regional activation of the two historical batches

```text
99 {"attested":4,"reconstructionOnly":47,"contextOnly":1,"noLink":43,"outsideWindow":1,"notObserved":3}
14 {"attested":0,"reconstructionOnly":4,"contextOnly":5,"noLink":0,"outsideWindow":0,"notObserved":5}
```

## Sensitivity of the knowledge model

Made by scripts/knowledge/sensitivity.mjs.

Estimates of the published model for five occupations in 153 places, one in each region and 58 well-known ones: 34,072 before 1500, 23,837 1500–1800, 40,176 since 1801.
−: estimates that disappear, +: new ones, ±: estimates that stay with another strength, all as a share of the published ones.

| Parameter | published | changed to | before 1500 | 1500–1800 | since 1801 | cases of 190 that change |
|---|---:|---:|---:|---:|---:|---:|
| Living witnesses | 30 | 20 | −0.0% +0.0% ±0.0% | −0.2% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 5 |
| Living witnesses | 30 | 40 | −0.0% +0.1% ±0.0% | −0.0% +0.1% ±0.0% | −0.0% +0.0% ±0.0% | 1 |
| Living memory | 80 | 60 | −0.7% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 0 |
| Living memory | 80 | 120 | −0.0% +0.1% ±0.0% | −0.0% +0.5% ±0.0% | −0.0% +0.1% ±0.0% | 0 |
| Record since a dated trace | 100 | 50 | −0.2% +0.0% ±0.6% | −2.3% +0.0% ±0.0% | −5.3% +0.0% ±0.8% | 2 |
| Record since a dated trace | 100 | 200 | −0.0% +1.1% ±0.2% | −0.0% +2.0% ±0.9% | −0.0% +8.9% ±1.1% | 1 |
| Delay of a relayed report | 1 | 0 | −0.0% +0.2% ±0.0% | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 0 |
| Delay of a relayed report | 1 | 20 | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 0 |
| Legs of a trade network | 2 | 1 | −3.2% +0.0% ±0.0% | −1.5% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 2 |
| Legs of a trade network | 2 | 3 | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 0 |
| Radio (synthetic scenarios only) | 20 | 10 | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 0 |
| Radio (synthetic scenarios only) | 20 | 30 | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | 0 |
| Share of people with schooling | commoner 20/50, traveller 10/35, merchant 10/35, official 2/20, scholar 2/20 | commoner 10/35, traveller 5/25, merchant 5/25, official 1/10, scholar 1/10 | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | −0.0% +0.3% ±2.0% | 3 |
| Share of people with schooling | commoner 20/50, traveller 10/35, merchant 10/35, official 2/20, scholar 2/20 | commoner 35/65, traveller 20/50, merchant 20/50, official 5/35, scholar 5/35 | −0.0% +0.0% ±0.0% | −0.0% +0.0% ±0.0% | −0.9% +0.0% ±2.3% | 3 |
| **all, people know less** |  |  | −4.1% +0.0% ±0.6% | −4.0% +0.0% ±0.0% | −6.3% +0.0% ±3.1% | 12 |
| **all, people know more** |  |  | −0.0% +1.5% ±0.2% | −0.0% +2.6% ±0.9% | −0.0% +9.4% ±3.1% | 5 |

### Regions beyond home, median and 90th percentile

| Period | Occupation | people know less | published | people know more |
|---|---:|---:|---:|---:|
| before 1500 | commoner | 1 / 3 | 1 / 3 | 1 / 3 |
| before 1500 | merchant | 3 / 8 | 3 / 10 | 3 / 10 |
| before 1500 | traveller | 2 / 5 | 2 / 5 | 2 / 5 |
| before 1500 | official | 2 / 7 | 2 / 7 | 2 / 7 |
| before 1500 | scholar | 2 / 6 | 2 / 6 | 2 / 6 |
| 1500–1800 | commoner | 1 / 3 | 1 / 3 | 1 / 3 |
| 1500–1800 | merchant | 3 / 8 | 3 / 10 | 3 / 10 |
| 1500–1800 | traveller | 2 / 5 | 2 / 5 | 2 / 5 |
| 1500–1800 | official | 2 / 7 | 2 / 7 | 2 / 8 |
| 1500–1800 | scholar | 2 / 7 | 2 / 7 | 2 / 7 |
| since 1801 | commoner | 1 / 4 | 1 / 4 | 1 / 4 |
| since 1801 | merchant | 3 / 7 | 3 / 7 | 3 / 7 |
| since 1801 | traveller | 3 / 7 | 3 / 7 | 3 / 7 |
| since 1801 | official | 3 / 7 | 3 / 7 | 3 / 7 |
| since 1801 | scholar | 2 / 5 | 2 / 5 | 2 / 5 |

### Cases that depend on a parameter

- News that came with an office or an envoy stays with those who served · Baghdad 930: the Fatimids had ended the tribute in 909: witnessYears low, all less
- The end of a contact is not forgetting, and memory is not forever · Calicut 1440, 1463: the Ming voyages ended in 1433, those who had seen them lived on: witnessYears low, all less
- The end of a contact is not forgetting, and memory is not forever · Malacca 1540: Muslim merchants moved to other ports after the Portuguese conquest: witnessYears low, all less
- The end of a contact is not forgetting, and memory is not forever · Tenochtitlan 1540, 1560: Nahua nobles had been at the Spanish court in 1528 and 1535: witnessYears low, all less
- The end of a contact is not forgetting, and memory is not forever · Greenland 1420, 1440: the last visitors left in 1410: witnessYears low, all less
- The end of a contact is not forgetting, and memory is not forever · Calicut 1464, 1490: a guess is not handed down to the next generation (expected: nothing): witnessYears high, all more
- Texts, maps and traditions outlast memory for those who could use them · Constantinople 1650, 1732, 1800: the History of the West Indies, then the press of Müteferrika: recordYears low, all less
- Texts, maps and traditions outlast memory for those who could use them · Baghdad 1500, 1700: the direction of prayer: recordYears low, all less
- Texts, maps and traditions outlast memory for those who could use them · Aotearoa 1300, 1500, 1800, 1900: keepers of tradition knew Hawaiki: recordYears high, all more
- A chain of partners does not carry knowledge from end to end · Luoyang 200: one middleman away, so never more than possible: maxLegs low, all less
- The end of a contact is not forgetting, and memory is not forever · Tyre -500: the colonies had declined and news came through Carthage: maxLegs low, all less
- After 1800 the region decides, not a fixed lead of one occupation over another · Delhi 1950, 2000: legacy calibration at a410e3c: schoolShare low, schoolShare high, all less, all more
- After 1800 the region decides, not a fixed lead of one occupation over another · Kabul 2020: legacy calibration at a410e3c: schoolShare low, all more
- After 1800 the region decides, not a fixed lead of one occupation over another · Addis Ababa 1950: legacy calibration at a410e3c (expected: nothing): schoolShare low, all more
- After 1800 the region decides, not a fixed lead of one occupation over another · Cusco 1970: legacy calibration at a410e3c: schoolShare high, all less
- After 1800 the region decides, not a fixed lead of one occupation over another · Addis Ababa 1980: legacy calibration at a410e3c (expected: nothing): schoolShare high, all less

## Alternating performance runs

Node v24.24.0. 7600 calls per round per engine, one warm-up round excluded. Time in ms per observer.

| Round | Version | Features | Mean | Median | p95 |
|---|---:|---:|---:|---:|---:|
| 1 | d7ff63e | 61282 | 0.530 | 0.113 | 1.576 |
| 1 | c361996 | 64247 | 1.020 | 0.418 | 3.420 |
| 2 | c361996 | 64247 | 0.904 | 0.394 | 2.805 |
| 2 | d7ff63e | 61282 | 0.537 | 0.114 | 1.415 |
| 3 | d7ff63e | 61282 | 0.482 | 0.118 | 1.283 |
| 3 | c361996 | 64247 | 0.961 | 0.446 | 2.799 |
| 4 | c361996 | 64247 | 0.810 | 0.363 | 2.534 |
| 4 | d7ff63e | 61282 | 0.428 | 0.111 | 1.052 |
