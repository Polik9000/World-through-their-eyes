# Knowledge chains

A chain follows one piece of geographical information from a source to a recipient, stage by stage. Data: `data/knowledge_chains.json` (schema `schema/knowledge_chain.schema.json`, section 14 of `scripts/lib/checks.mjs`). Helpers: `src/lib/chain.ts`. UI: `ChainPanel` (URL `#ch=<id>&chs=<stage>`).

The older `data/transmissions.json` records *movements* (campaigns, voyages, routes). Chains record *what was passed on, by what medium, and how well each hand-over is evidenced*. The two are separate on purpose.

## Certainty classes (per stage)

| Class | Meaning |
|---|---|
| documented | A source states or records the transfer. |
| documented_attribution | A source attributes the information to an origin (for example, Strabo names Megasthenes), but does not show that the recipient had the original or how it was passed on. |
| plausible_access | The recipient could realistically have received it; argued, not recorded. |
| inferred | Inferred from the shape of the evidence. |
| speculative | A possibility with no source read (none used yet). |
| insufficient_evidence | A gap. Shown with no evidence and never as a negative finding. |

**Attribution is not transmission.** Strabo quoting Megasthenes is a documented attribution: it shows who the later author says the information came from, not that Strabo held the *Indica* or what lay between the two texts. Gaps are kept explicit and never imply that the undocumented event did not happen. Each stage's class matches its own evidence; one documented stage does not raise its neighbours.

A chain has no overall score. The interface counts stages per class and shows the first stage at which a chain stops being documented.

## Chains (3)

1. **Tupaia to the Endeavour** (3 documented, 1 inferred, 1 gap): oral list of islands, a chart with three surviving drafts, Cook's journal. Sources: Cook's journal (Wharton 1893), Eckstein & Schwarz 2018.
2. **Megasthenes to Strabo** (3 documented attribution, 1 gap): an envoy at Palimbothra, the lost *Indica*, Strabo's quotation; whether Strabo read it directly is an explicit gap. Sources: Strabo (Hamilton–Falconer), Megasthenes fragments.
3. **Zhou Qufei to Zhao Rugua** (2 documented, 1 speculative, 1 gap): the *Lingwai daida* copied into the *Zhufan zhi* (1225); Zhao's own preface says foreign merchants were questioned (the informants are unnamed); Kolnin's suggestion about Zhao's youth is speculative; Zhou's own informants are a gap. Sources: Hirth & Rockhill 1911, Kolnin 2018.

Stages cite only sources already in the atlas, with locators, and may link to atlas claims.

## Not done

Pytheas to Strabo/Pliny, Ptolemy to al-Idrisi to Latin Europe (older transmission records exist but are not chains), Polo to Fra Mauro, Arabic geography to Latin Europe. Sources for those were not read in Phase 5.
