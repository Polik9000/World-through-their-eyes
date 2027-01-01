# World Through Their Eyes

**What did people in the past know about the world — and what did they only imagine?**

World Through Their Eyes is an interactive historical atlas of documented geographical knowledge, beliefs and misconceptions. Place a figure anywhere on the map and move through time from 3000 BCE to 2026 CE. The local view combines evidence for a community with labelled estimates. The separate historical records of communities, travellers and authors extend into the early nineteenth century.

**[Explore the atlas →](https://polik9000.github.io/World-through-their-eyes/)** · English / Čeština · Desktop and mobile · Free to explore

> **Public beta — research dataset in progress.** The atlas is available to explore, but it is not an authoritative historical reference. Every claim has a source and locator; the quality and extent of verification vary. No claim has been reviewed by a qualified human expert. Feedback and corrections are welcome.

## Start with a person

Choose a place, year and role on the welcome screen or under **Discover**. Try the merchant in Samarkand in 660. Open **Details**, follow the report towards Chang’an and see how a court official’s view differs. Change the year or drag the figure. **Worldview** can suggest a dated work, an analogy or a diagram of the reports available to that observer.

**Vítej v atlasu.** V nabídce **Objevovat** zkus Prahu roku 1900. Otevři **Podrobnosti**, vyber světadíl a prozkoumej jeho podklady. Pak vyber zprávu o Amazonii. Člověk mohl znát název světadílu a přitom nevědět, kde leží konkrétní město. V režimu **Pouze doložené** uvidíš, kolik toho zbude bez odhadů.

[Výsledky, ukázky a meze modelu](docs/audits/OBSERVER_ATLAS.md) · [Local reports](docs/LOCAL_REPORTS.md) · [Living memory](docs/LOCAL_CONTINUITY.md) · [Worldview contexts](docs/WORLDVIEW_CONTEXT.md)

<p>
  <img src="docs/audits/observer-atlas/prague.jpg" alt="The docked observer panel in Prague, 1900, with six continents and an Amazon report" width="640">
  <img src="docs/audits/observer-atlas/samarkand.jpg" alt="Mobile view of Samarkand and a possible report of Chang’an" width="190">
</p>

[Optional analytics and privacy settings](docs/ANALYTICS.md) · Change your choice under **Menu → Privacy**.

## Preview

Rome and Han China compared in the same year (100 CE). Coloured areas show kinds of documented evidence; grey means the dataset holds no relevant evidence, not that people did not know the place. A second preview shows Marco Polo's documented journey on a phone.

<p>
  <img src="docs/audits/atlas-review/compare-1366-after.jpg" alt="Atlas comparing Han China and Rome in 100 CE side by side on two maps, with the timeline at the bottom" width="640">
  <img src="docs/audits/atlas-review/journey-390-after.jpg" alt="Marco Polo's journey across Eurasia on a phone-sized atlas screen" width="190">
</p>

In the atlas, open **Discover → Start here** for a ready-made Rome and Han China comparison or the Marco Polo journey. The screenshots are real captures of the atlas in its working-version state.

## Explore

- **Place or drag the figure.** Choose a role and year. Coordinates can also be entered from settings. On water, before settlement or where the model is missing, the pin stays in place. If there is a nearby modelled point you can move there and undo the move.
- **Read the evidence.** Select a feature or use the index. The extent of knowledge, its evidential basis and the verification of the passage are separate. *Documented only* removes inferences and estimates from the local map.
- **Trace a report.** Open *Discover → How news travelled*. Compare Seville in 1493 with northern Hispaniola in 1494. The figure’s details offer **Knowledge diffusion · experimental beta**. With it enabled, try an official in Bangkok (100.5° E, 13.75° N) in 1833, 1834 and 1836. A treaty, a possible memory and an exchange of ratifications give three different explanations. Share the selection with `kd=1` in the URL fragment. [How to interpret this experiment](docs/KNOWLEDGE_DIFFUSION.md).
- **Compare two perspectives.** Use the figure buttons to place A and B. Select **A** or **B** to type coordinates, change the year, role, access, evidence and diffusion, or copy and swap observers. Link just the settings you want to share. Both figures use the local model. A regional selection without a figure omits site-specific contacts. You can also compare two source records. [Compare 2.0 examples and screenshots](docs/audits/COMPARE_2.md).
- **Follow a journey.** Play Marco Polo, Ibn Battuta, Faxian, Xuanzang or James Cook. Compare movement with the claims attributed to that traveller. The itinerary gives another way to reach crowded stops.
- **Turn two globes.** Choose [Historical Worldview · Beta](docs/WORLDVIEW.md), select Behaim and try *Land or water?* Turn towards Cipangu and watch both crosshairs. Try the six intervals in Ptolemy’s text next. Each date selects one work. The atlas cannot infer a population’s beliefs from it.
- **Choose a map view.** The Equal Earth overview, detailed MapLibre map and globe have different strengths. The overview and all sixteen illustrated works run without WebGL.

**Porovnat** otevře dvě mapy. Ikonami panáčka vyber místo pro A a B. Klepnutím na písmeno otevřeš přesné souřadnice, roli i další volby. Zkus zkopírovat A do B, odpojit roky a změnit jen období. [Příklady a výsledky](docs/audits/COMPARE_2.md).

V nabídce **Zobrazení mapy** vyber **Historická představa světa · Beta**. U Behaimova glóbu zapni **Země, či voda?** a posuň jezdec o kousek doprava. Pak porovnej pohled přes oceán s tím, co o svém městě vyprávěli tvůrci Mendozova kodexu. [Český průvodce, výsledky a snímky](docs/audits/WORLDVIEW_2.md).

### What changes after 1800?

The default view uses regional calendars. The optional beta uses [school and indirect exposure scenarios from 1870](docs/GLOBALIZATION.md), decade estimates from 1950 and dated internet context from 2000. It can miss real connections. In a [locked comparison](docs/audits/PR24_HISTORICAL_REVISION.md) the beta reproduced the intended region, confidence band and type of transmission in **7 of 17** positive probes, unchanged from the audited branch. The [earlier audit](docs/audits/PR24_INDEPENDENT_AUDIT.md) records the starting point.

**Globalization 2.0** · [Grafy a kontrolní sada](docs/audits/GLOBAL_RESULTS.md). V detailu panáčka rozbalte „Jak podrobná mohla být znalost?“. Zkuste Prahu v letech 1949 a 1950 s přenosem znalostí. Nová [kontrola na hranicích](docs/audits/OBSERVER_ATLAS.md) ukazuje úbytek velkých skoků i cenu za něj v počtu zobrazených odhadů. [Metoda, zdroje a omezení](docs/GLOBALIZATION.md).

Place the figure in Rome at 12.5° E, 41.9° N. Try 1900, 1950 and 2000. Cyan means that a source of general information could introduce the existence of a continent. Knowledge of specific places requires a separate explanation. Open the figure details and change access to news to test that assumption. Read about the [regional information model](docs/MODERN.md), [local perspective](docs/LOCAL_PERSPECTIVE.md) and [how knowledge travels, lasts and ends](docs/KNOWLEDGE_DIFFUSION.md).

V detailu panáčka lze zapnout **Přenos znalostí · experimentální beta**. Zkus úředníka v Bangkoku (100,5° v. d., 13,75° s. š.) v letech 1833, 1834 a 1836. V prvním a třetím roce je uvedená konkrétní událost. V prostředním roce beta připouští vzpomínku. Volba **Pouze doložené** oba druhy odhadu skryje. [Výsledky, historické meze a český návod](docs/audits/PR24_HISTORICAL_REVISION.md).

## How to read the map

| Mode | What it shows |
|---|---|
| Known world | Geographical reports and beliefs. The figure adds a local estimate unless the document filter is on. |
| Reconstruction | Labelled modern reconstructions or independent cosmological diagrams, not authentic maps. |
| Actual world | Modern reference geography, not historical political borders. |
| Transmission | Evidence and uncertainty about how information moved. |
| Compare | Two perspectives or periods, side by side or overlaid. |
| Journey | Attested, inferred or reported places and schematic connectors. |
| Historical Worldview · Beta | Sixteen works, forty-eight questions, paired globes, a longitude experiment and interactive diagrams. |

**Grey does not mean ignorance.** It means the selected dataset has no relevant evidence for that place and perspective at that time. The coloured areas show different kinds of evidence, not territory controlled by a civilization or a precise boundary of what everyone knew. Approximate, coastal and local geometries are distinguished where the evidence allows.

A text may document a vague rumour very well. The detail panel therefore separates *what is described* from *why we think the knowledge was available*. The [local model](docs/LOCAL_PERSPECTIVE.md) also distinguishes individual testimony from evidence about a group.

## Dataset at a glance

Development branch snapshot, 30 December 2026. The public link follows the last deployment of the main branch.

| Content | Count |
|---|---:|
| Perspectives (including the aggregate perspective) | 53 |
| Historical claims | 682 |
| Geographical features | 405 |
| Atlas sources | 174 |
| Settlement areas / settlement information channels | 95 / 111 |
| Additional model channels / named audience rules | 150 / 21 |
| Network legs with their own references / all | 81 / 200 |
| Society links with their own references / all | 15 / 107 |
| References in the separate knowledge bibliography | 340 |
| Local contact events / directions within those channels | 43 / 73 |
| Contact / modern reference entries (separate bibliographies) | 54 / 16 |
| Historical Worldview works / annotated details | 16 / 48 |
| Historical events | 33 |
| Transmission records | 14 |
| Historical map gallery entries / annotated viewer maps | 8 / 5 |
| Journeys / guided stories | 5 / 7 |
| Researched role scenarios / knowledge chains | 5 / 3 |

The first documented years of claims range from **2480 BCE to 2008 CE**. The late records include an Amazon mail contract (1895), letters and a flight programme across the Bering Strait (1987–1988), and Yolŋu testimony recorded in 2008. These are isolated evidence dates. Coverage is uneven across the timeline.

### Evidence and verification

| Claim verification level | Claims |
|---|---:|
| Passage checked with AI assistance | 658 |
| Locator confirmed only | 24 |
| Unreviewed | 0 |
| Expert reviewed | 0 |

An AI-assisted passage check does not guarantee every aspect of a claim is established by its source. Dates, place identification, classification and scope can remain uncertain. The verification record describes the individual checks and limitations. **24 claims still await passage-level verification** (0 unreviewed and 24 with only the locator confirmed). See the [research queue](data/research/queue.json).

Source records have separate checks. Of 174 sources, 77 have a locator checked, 41 have an edition located and 56 are unreviewed. Eight of those 56 occur alongside other sources in claim citations. The [historical integrity audit](docs/audits/HISTORICAL_INTEGRITY.md) explains the scope of the checks, limitations of indirect evidence and what reaches the local map.

The dataset is Eurasia-centred, with more limited evidence for Africa, the Americas and the Pacific. Some geographical shapes are approximate modern outlines or schematic circles. Historical reproductions are currently loaded from external Wikimedia Commons URLs and may fail to load. The Czech dataset text is a translation overlay; consult the cited original editions for research.

See the generated [verification report](docs/audits/VERIFICATION_REPORT.md), [historical methodology](docs/HISTORICAL_METHODOLOGY.md), [research workflow](docs/RESEARCH_WORKFLOW.md) and [expert-review guide](docs/EXPERT_REVIEW.md).

## Development

Requires Node.js 20+. No API keys or basemap tile service are needed. The atlas uses React, TypeScript, Vite, MapLibre GL and D3 Geo over local GeoJSON. Historical map images are external; the rest of the map does not require a tile server.

```bash
npm ci
npm run dev               # builds data and starts the development server
npm run check             # data validation, unit tests and production build
npm run e2e:install       # install Chromium once
npm run e2e               # browser checks against the production build
node scripts/research/expansion-activation.mjs --ids  # sample the local map after data:build
npm run research:queue    # regenerate the passage-verification queue
npm run research:report   # regenerate the verification report
npm run research:observers # audit the regional estimates after a data build
node tests/e2e/review-shots.mjs # capture the UI after a production build
```

The [review](docs/audits/ATLAS_REVIEW.md) records the local test results. For automation on GitHub see [CI runs](https://github.com/Polik9000/World-through-their-eyes/actions) for the latest commit.

Generated reference geometry is committed. To rebuild it, use Python 3, Shapely 2 and the Natural Earth files obtained by `scripts/fetch_reference.sh`, then run `python3 scripts/build_geometry.py` followed by `python3 scripts/refine_islands.py` and `npm run data:build`. See [architecture](docs/ARCHITECTURE.md).

## Feedback and contributions

Found an inaccurate claim, translation, missing source or confusing interaction? Please [open an issue](https://github.com/Polik9000/World-through-their-eyes/issues/new). Include the shareable atlas URL, the perspective and year, what you expected, and a relevant source or screenshot if possible.

Historical corrections and contributions are especially welcome. Edit JSON under `data/`, preserve identifiers and cite precise source locators. Years are signed integers (−44 = 44 BCE); there is no year zero. See [CONTRIBUTING.md](CONTRIBUTING.md), [data model](docs/DATA_MODEL.md) and [historical data standards](docs/HISTORICAL_DATA_STANDARDS.md).

## Project status and documentation

The public atlas is a research beta. The development version shown here still requires real-device testing, screen-reader testing and scholarly review.

- [PR #24 historical revision and independent probes](docs/audits/PR24_HISTORICAL_REVISION.md)
- [Roadmap](ROADMAP.md)
- [Phase 6 integration and review](docs/audits/PHASE_6_REPORT.md)
- [Simulated-user usability audit](docs/audits/PERSONA_USABILITY_2026-12.md)
- [Role scenarios](docs/SCENARIOS.md) and [knowledge chains](docs/KNOWLEDGE_CHAINS.md)
- [Research sources](docs/RESEARCH_SOURCES.md), [source verification guide](docs/SOURCE_VERIFICATION_GUIDE.md) and [licensing](docs/LICENSING.md)

## Licences

Software: [MIT](LICENSE). Original historical data and documentation: [CC BY 4.0](LICENSE-CC-BY-4.0.txt). Third-party materials keep their own licences and are not relicensed. Natural Earth reference geometry is public domain; Pleiades coordinates retain CC BY 3.0. The gallery's eight Wikimedia Commons images are recorded as seven public-domain files and one CC0 file; check the original file page and attribution before reuse. See [licensing and attribution](docs/LICENSING.md).

Credit original data and documentation to **World Through Their Eyes contributors**, link this repository and the licence, and identify any changes.
