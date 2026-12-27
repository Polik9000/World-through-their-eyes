# Locked results, first run

Signal, grade and mechanism are nested highest passes. A null observer always fails. See [protocol](../../../tests/validation/PROTOCOL.md), [fixed sources](../../../tests/validation/sealed.mjs) and [raw traces](sealed-first.json). The fourth column of observations checks the shipping default separately.

| Criterion | d7ff63e | e247842 | 46a278f | default |
|---|---:|---:|---:|---:|
| Signal / 17 | 10 | 11 | 11 | 8 |
| With accepted grade / 17 | 8 | 10 | 10 | 7 |
| Also matching mechanism / 17 | 4 | 7 | 7 | 4 |
| Chronology / 5 | 4 | 4 | 4 | 4 |
| Audience / 2 | 1 | 1 | 1 | 1 |

| Test | Mechanism | d7ff63e | e247842 | 46a278f | default |
|---|---:|---:|---:|---:|---:|
| A1 | court | grade | grade | grade | absent |
| A2 | government | grade | absent | absent | absent |
| T4 | trade | absent | mechanism | mechanism | absent |
| B1 | record | mechanism | mechanism | mechanism | mechanism |
| T5 | trade | mechanism | grade | grade | grade |
| T6 | trade | signal | signal | signal | signal |
| T7 | encounter | signal | mechanism | mechanism | mechanism |
| P1 | record | mechanism | mechanism | mechanism | mechanism |
| I1 | government | mechanism | mechanism | mechanism | mechanism |
| D8 | court | absent | absent | absent | absent |
| D9 | court | absent | absent | absent | absent |
| D10 | court | null | null | null | null |
| D11 | court | absent | absent | absent | absent |
| C2 | continuity | absent | absent | absent | absent |
| C3 | continuity | absent | grade | grade | absent |
| S1 | school | grade | mechanism | mechanism | grade |
| S2 | school | grade | mechanism | mechanism | grade |
| X1 | none | pass | pass | pass | pass |
| X2 | none | pass | pass | pass | pass |
| X3 | none | pass | pass | pass | pass |
| X4 | none | pass | pass | pass | pass |
| X5 | none | null | null | null | null |
| R2 | ceiling | null | null | null | null |
| R3 | ceiling | pass | pass | pass | pass |
