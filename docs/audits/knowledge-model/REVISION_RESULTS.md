# Revision diagnostics

The candidate 46a278f is shown with diffusion on unless labelled default. These are development probes. See the [locked evaluation](sealed-results.md) for the separate first run, [four warm timing rounds](timing.md) for speed and [strong losses](strong-losses.csv) for the individual transitions in the comparison against e247842. Each pair uses the union of its own change dates.

## Former external probes, now used for development

The weak match here asks for a region alone. D1–D7 and R1 informed data selection. They have no independent validation value.

| Coverage probes | d7ff63e | e247842 | 46a278f |
|---|---:|---:|---:|
| T1 | area-italy probable network / area-italy probable network | area-italy hypothetical network / area-italy hypothetical network | area-italy hypothetical network / area-italy hypothetical information |
| T2 | area-deccan-south-india probable network | area-deccan-south-india hypothetical network | area-deccan-south-india hypothetical information |
| T3 | area-nile-egypt probable network, egypt hypothetical individual | area-nile-egypt hypothetical network, egypt hypothetical individual | area-nile-egypt hypothetical network, egypt hypothetical individual |
| C1 | area-gaul-france hypothetical network | gaul hypothetical record | area-gaul-france hypothetical information, gaul hypothetical record |
| D1 | — | — | area-mainland-southeast-asia hypothetical information |
| D2 | — | — | area-iran-plateau hypothetical information |
| D3 | — | — | area-mid-atlantic hypothetical information |
| D4 | — / — | — / — | area-mid-atlantic hypothetical information / area-mid-atlantic hypothetical information |
| D5 | — | — | area-mid-atlantic hypothetical information |
| D6 | — | — | area-japan hypothetical information |
| D7 | — | — | area-hawaii hypothetical information |
| R1 | — | — | area-japan hypothetical information |
| Region recovered | 4/12 | 4/12 | 12/12 |

| Chronology controls | d7ff63e | e247842 | 46a278f |
|---|---:|---:|---:|
| N1 | — | — | — |
| N2 | — | — | — |
| N3 | — | — | — |
| No premature signal | 3/3 | 3/3 | 3/3 |

## d7ff63e and 46a278f compared

Made by scripts/knowledge/compare.mjs.

### Development cases (original targets, not independent validation)

| Group | Cases | d7ff63e | 46a278f |
|---|---:|---:|---:|
| People who dealt with each other knew of each other | 21 | 17 | 6 |
| A chain of partners does not carry knowledge from end to end | 19 | 8 | 19 |
| News that came with an office or an envoy stays with those who served | 16 | 2 | 16 |
| No anachronisms | 21 | 20 | 21 |
| The end of a contact is not forgetting, and memory is not forever | 26 | 11 | 22 |
| Texts, maps and traditions outlast memory for those who could use them | 38 | 14 | 34 |
| Settlers remember where they came from, others do not inherit it | 10 | 2 | 10 |
| Documented losses and refusals | 5 | 3 | 5 |
| Contacts belong to those who had them | 6 | 5 | 6 |
| After 1800 the region decides, not a fixed lead of one occupation over another | 28 | 12 | 18 |
| **All** | **190** | **94** | **157** |

| What was wrong (a case can have several faults) | d7ff63e | 46a278f |
|---|---:|---:|
| knows what the case rules out | 20 | 1 |
| does not know what the case expects | 60 | 13 |
| knows it with another strength | 22 | 20 |

### Hidden claims, checked direct evidence (other authored data remain)

Both engines with the claim table hidden, asked about 221 regions of which a record of the same society and year exists.

|  | d7ff63e | 46a278f |
|---|---:|---:|
| documented regions the engine arrives at | 108 (48.9%) | 132 (59.7%) |
| of these "probable" | 69 | 34 |
| regions beyond home it shows in the same situations, on average | 10.3 | 11.3 |
| of these confirmed by any record of the society up to that year | 64.7% | 70.2% |
| negative questions available | 4 | 4 |
| regions it shows although the record says that they were unknown | 0 | 0 |

### What disappears

Union of the two sets of change years, for five occupations in 34 places.

|  | d7ff63e | 46a278f |
|---|---:|---:|
| steps in time compared | 19,765 | 19,765 |
| steps in which something disappears | 452 | 735 |
| ALL entries lost, including fading and 1801 | 3,907 | 4,340 |
| of ALL losses, documented or probable before | 2,086 | 87 |
| entries that end after a period of fading memory or an old record | 0 | 3,167 |
| other losses excluding fading and 1801 | 3,148 | 1,173 |
| of these documented or probable the year before | 1,651 | 87 |
| entries that end in 1801, where the atlas changes to regional models | 759 | 0 |

### How many other regions people know

One place in each of the 95 regions: median, 90th percentile and maximum of 95.

| Period | Occupation | d7ff63e | 46a278f |
|---|---:|---:|---:|
| before 1500 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| before 1500 | merchant | 9 / 20 / 32 | 3 / 9 / 17 |
| before 1500 | traveller | 4 / 11 / 25 | 2 / 5 / 14 |
| before 1500 | official | 5 / 13 / 25 | 2 / 6 / 13 |
| before 1500 | scholar | 4 / 11 / 19 | 2 / 6 / 15 |
| 1500–1800 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| 1500–1800 | merchant | 7 / 21 / 30 | 3 / 9 / 15 |
| 1500–1800 | traveller | 4 / 10 / 25 | 2 / 5 / 14 |
| 1500–1800 | official | 4 / 13 / 21 | 2 / 6 / 13 |
| 1500–1800 | scholar | 3 / 11 / 18 | 2 / 6 / 11 |
| since 1801 | commoner | 1 / 3 / 6 | 1 / 4 / 6 |
| since 1801 | merchant | 6 / 11 / 15 | 3 / 7 / 15 |
| since 1801 | traveller | 5 / 10 / 14 | 3 / 7 / 14 |
| since 1801 | official | 5 / 9 / 13 | 3 / 7 / 16 |
| since 1801 | scholar | 3 / 9 / 12 | 3 / 8 / 14 |

### "Documented only"

12,240 people compared, 4 differences (norse-scandinavia 4).

## e247842 and 46a278f compared

Made by scripts/knowledge/compare.mjs.

### Development cases (original targets, not independent validation)

| Group | Cases | e247842 | 46a278f |
|---|---:|---:|---:|
| People who dealt with each other knew of each other | 21 | 8 | 6 |
| A chain of partners does not carry knowledge from end to end | 19 | 19 | 19 |
| News that came with an office or an envoy stays with those who served | 16 | 16 | 16 |
| No anachronisms | 21 | 21 | 21 |
| The end of a contact is not forgetting, and memory is not forever | 26 | 23 | 22 |
| Texts, maps and traditions outlast memory for those who could use them | 38 | 34 | 34 |
| Settlers remember where they came from, others do not inherit it | 10 | 10 | 10 |
| Documented losses and refusals | 5 | 5 | 5 |
| Contacts belong to those who had them | 6 | 6 | 6 |
| After 1800 the region decides, not a fixed lead of one occupation over another | 28 | 18 | 18 |
| **All** | **190** | **160** | **157** |

| What was wrong (a case can have several faults) | e247842 | 46a278f |
|---|---:|---:|
| knows what the case rules out | 1 | 1 |
| does not know what the case expects | 11 | 13 |
| knows it with another strength | 19 | 20 |

### Hidden claims, checked direct evidence (other authored data remain)

Both engines with the claim table hidden, asked about 221 regions of which a record of the same society and year exists.

|  | e247842 | 46a278f |
|---|---:|---:|
| documented regions the engine arrives at | 132 (59.7%) | 132 (59.7%) |
| of these "probable" | 35 | 34 |
| regions beyond home it shows in the same situations, on average | 11.3 | 11.3 |
| of these confirmed by any record of the society up to that year | 70.2% | 70.2% |
| negative questions available | 4 | 4 |
| regions it shows although the record says that they were unknown | 0 | 0 |

### What disappears

Union of the two sets of change years, for five occupations in 34 places.

|  | e247842 | 46a278f |
|---|---:|---:|
| steps in time compared | 18,582 | 18,582 |
| steps in which something disappears | 740 | 735 |
| ALL entries lost, including fading and 1801 | 4,329 | 4,340 |
| of ALL losses, documented or probable before | 12 | 87 |
| entries that end after a period of fading memory or an old record | 3,241 | 3,167 |
| other losses excluding fading and 1801 | 1,088 | 1,173 |
| of these documented or probable the year before | 12 | 87 |
| entries that end in 1801, where the atlas changes to regional models | 0 | 0 |

### How many other regions people know

One place in each of the 95 regions: median, 90th percentile and maximum of 95.

| Period | Occupation | e247842 | 46a278f |
|---|---:|---:|---:|
| before 1500 | commoner | 1 / 3 / 6 | 1 / 3 / 6 |
| before 1500 | merchant | 3 / 10 / 17 | 3 / 9 / 17 |
| before 1500 | traveller | 2 / 5 / 14 | 2 / 5 / 14 |
| before 1500 | official | 2 / 6 / 13 | 2 / 6 / 13 |
| before 1500 | scholar | 2 / 6 / 15 | 2 / 6 / 15 |
| 1500–1800 | commoner | 1 / 3 / 6 | 1 / 3 / 6 |
| 1500–1800 | merchant | 3 / 10 / 15 | 3 / 9 / 15 |
| 1500–1800 | traveller | 2 / 5 / 14 | 2 / 5 / 14 |
| 1500–1800 | official | 2 / 7 / 13 | 2 / 6 / 13 |
| 1500–1800 | scholar | 2 / 6 / 11 | 2 / 6 / 11 |
| since 1801 | commoner | 1 / 4 / 6 | 1 / 4 / 6 |
| since 1801 | merchant | 3 / 7 / 15 | 3 / 7 / 15 |
| since 1801 | traveller | 3 / 7 / 14 | 3 / 7 / 14 |
| since 1801 | official | 3 / 7 / 16 | 3 / 7 / 16 |
| since 1801 | scholar | 3 / 8 / 14 | 3 / 8 / 14 |

### "Documented only"

12,240 people compared, 0 differences.

## d7ff63e and default compared

Made by scripts/knowledge/compare.mjs.

### Development cases (original targets, not independent validation)

| Group | Cases | d7ff63e | default |
|---|---:|---:|---:|
| People who dealt with each other knew of each other | 21 | 17 | 6 |
| A chain of partners does not carry knowledge from end to end | 19 | 8 | 18 |
| News that came with an office or an envoy stays with those who served | 16 | 2 | 12 |
| No anachronisms | 21 | 20 | 21 |
| The end of a contact is not forgetting, and memory is not forever | 26 | 11 | 11 |
| Texts, maps and traditions outlast memory for those who could use them | 38 | 14 | 15 |
| Settlers remember where they came from, others do not inherit it | 10 | 2 | 10 |
| Documented losses and refusals | 5 | 3 | 3 |
| Contacts belong to those who had them | 6 | 5 | 6 |
| After 1800 the region decides, not a fixed lead of one occupation over another | 28 | 12 | 12 |
| **All** | **190** | **94** | **114** |

| What was wrong (a case can have several faults) | d7ff63e | default |
|---|---:|---:|
| knows what the case rules out | 20 | 2 |
| does not know what the case expects | 60 | 50 |
| knows it with another strength | 22 | 26 |

### Hidden claims, checked direct evidence (other authored data remain)

Both engines with the claim table hidden, asked about 221 regions of which a record of the same society and year exists.

|  | d7ff63e | default |
|---|---:|---:|
| documented regions the engine arrives at | 108 (48.9%) | 104 (47.1%) |
| of these "probable" | 69 | 34 |
| regions beyond home it shows in the same situations, on average | 10.3 | 8.5 |
| of these confirmed by any record of the society up to that year | 64.7% | 73.5% |
| negative questions available | 4 | 4 |
| regions it shows although the record says that they were unknown | 0 | 0 |

### What disappears

Union of the two sets of change years, for five occupations in 34 places.

|  | d7ff63e | default |
|---|---:|---:|
| steps in time compared | 9,784 | 9,784 |
| steps in which something disappears | 452 | 490 |
| ALL entries lost, including fading and 1801 | 3,907 | 3,434 |
| of ALL losses, documented or probable before | 2,086 | 1,583 |
| entries that end after a period of fading memory or an old record | 0 | 0 |
| other losses excluding fading and 1801 | 3,148 | 3,254 |
| of these documented or probable the year before | 1,651 | 1,573 |
| entries that end in 1801, where the atlas changes to regional models | 759 | 180 |

### How many other regions people know

One place in each of the 95 regions: median, 90th percentile and maximum of 95.

| Period | Occupation | d7ff63e | default |
|---|---:|---:|---:|
| before 1500 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| before 1500 | merchant | 9 / 20 / 32 | 3 / 7 / 14 |
| before 1500 | traveller | 4 / 11 / 25 | 2 / 5 / 14 |
| before 1500 | official | 5 / 13 / 25 | 2 / 6 / 13 |
| before 1500 | scholar | 4 / 11 / 19 | 2 / 6 / 11 |
| 1500–1800 | commoner | 1 / 3 / 7 | 1 / 3 / 6 |
| 1500–1800 | merchant | 7 / 21 / 30 | 3 / 7 / 14 |
| 1500–1800 | traveller | 4 / 10 / 25 | 2 / 5 / 14 |
| 1500–1800 | official | 4 / 13 / 21 | 2 / 6 / 13 |
| 1500–1800 | scholar | 3 / 11 / 18 | 2 / 6 / 11 |
| since 1801 | commoner | 1 / 3 / 6 | 1 / 4 / 6 |
| since 1801 | merchant | 6 / 11 / 15 | 3 / 7 / 15 |
| since 1801 | traveller | 5 / 10 / 14 | 3 / 7 / 14 |
| since 1801 | official | 5 / 9 / 13 | 3 / 7 / 16 |
| since 1801 | scholar | 3 / 9 / 12 | 3 / 8 / 14 |

### "Documented only"

12,240 people compared, 4 differences (norse-scandinavia 4).
