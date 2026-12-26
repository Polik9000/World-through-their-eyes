# Early expansion proposals

This is a historical planning note. Its availability estimates and candidate statuses describe that planning stage. For subsequent work see the [expansion ledger](../data/research/expansion-ledger.csv) and [integrity audit](audits/HISTORICAL_INTEGRITY.md).

## Principle
Add a perspective only when its key primary or standard secondary sources can be read and checked. Otherwise the atlas would gain unverified claims, which is the failure Phase 2 set out to avoid.

## Candidate perspectives
| Candidate | Why it matters | Likely sources | Readable now? |
|---|---|---|---|
| Han China, deepened (Zhang Qian, Western Regions) | The current Han claims are unreviewed | Shiji ch. 123, Hanshu ch. 61/96 | ctext API reachable; **not read yet** |
| Polynesian navigators | Largest ocean knowledge in the pre-modern world | Oral tradition, archaeology, voyaging scholarship | *unverified*; much is secondary and culturally sensitive; needs community-published material |
| Inca / Andean peoples | Imperial knowledge without alphabetic writing | Spanish chronicles (colonial bias), archaeology | *unverified* |
| Mesoamerica (Maya, Mexica) | Documented place lists (tribute rolls, codices) | Codex Mendoza, Florentine Codex | *unverified* |
| Medieval West Africa (Mali) | Knowledge across the Sahara | Al-Umari, Ibn Battuta, Leo Africanus | Gutenberg/IA for some translations, *unverified* |
| Song/Yuan China, Mongol Empire | Eurasian-scale knowledge | Zhao Rukua, Rashid al-Din | *unverified* |
| Medieval India, Tamil traders | Indian Ocean links | Periplus of the Erythraean Sea, inscriptions | Periplus on Perseus/IA, *unverified* |
| Pytheas, Strabo, Eratosthenes (individuals) | Ancient geography | Strabo on Perseus (reachable) | Strabo: yes; Pytheas survives only in quotations |

## Social groups
Sailors, merchants, women, enslaved people, pilgrims, nomadic herders. They rarely wrote about geography; most evidence is indirect (itineraries, guild records, archaeology). Each needs `evidenceBasis` per claim and, as a rule, `scholarly_generalization` with a named study. Do not infer a group's knowledge from its elite's writings.

## Features for later
- Claim editor in the browser: form that produces a claim JSON and a pre-filled issue, no write access to the repo; validation via the same ajv schemas. Design only.
- Transmission network: add visual flow with uncertainty; needs more transmission records than the 14 existing.
- Historical borders: candidate datasets exist; licence compatibility not checked.
