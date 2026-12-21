# Historical Worldview (Beta)

Each view reconstructs features of a particular cartographic work. Changing the date selects another work. The atlas cannot reconstruct a whole society’s changing worldview from these examples.

Choose **Historical Worldview** from the mode menu. Select a work with the arrows or list, then try the numbered points or their matching text buttons. Switch to today's map and back. The two sides share a question about a feature. Each side has its own geometry. The arrow back to the atlas restores the observer and year.

The five dates refer to works, with copies and later additions explicitly identified. The atlas has no evidence for interpolating a person's imagined coastline between them. The original, unscaled SVG drawings isolate particular relationships. They omit much of the source, including text and ornament. A missing continent here cannot establish what a population knew. Open **Sources and reading** to examine an object or edition.

| Work and underlying evidence | A comparison to try | Limit |
|---|---|---|
| [Babylonian tablet, BM 92687](https://artsandculture.google.com/asset/tablet/SAGUMQ2eG-m7jg), 6th century BCE | Look at the water ring and the wedges beyond it. | The tablet is damaged. Eight dashed wedges propose a completion. There is no geographic pin for a symbolic outer land. |
| Al-Idrīsī's geography, 1154. [Library of Congress](https://blogs.loc.gov/maps/2022/01/al-idrisis-masterpiece-of-medieval-geography/) and [Ahmad, pp. 156, 160–162, 169](https://press.uchicago.edu/books/hoc/HOC_V2_B1/HOC_VOLUME2_Book1_chapter7.pdf) | Follow the Indian Ocean towards the left. With south at the top this is east. | The drawing follows the circular map in a later Paris manuscript from the early 14th century. It does not purport to reconstruct a lost silver disc. |
| *Kangnido*, 1402. [Ledyard, pp. 244–246](https://press.uchicago.edu/books/HOC/HOC_V2_B2/HOC_VOLUME2_Book2_chapter10.pdf#page=10) and [Museo Galileo](https://mostre.museogalileo.it/framauro/en/cosmography-and-sources/other-sources/the-korean-map-honil-kangnido.html) | Compare Korea, Japan and the space given to Africa. | The original is lost. The later Ryūkoku copy guides the illustration. Relative size is illustrative. |
| [Ulm edition of Ptolemy, 1482](https://apps.lib.umn.edu/bell/map/PTO/TOUR/1482u.html) and [Jones, fig. 9](https://archive.nyu.edu/jspui/bitstream/2451/60889/2/Jones%202011%20Ptolemys%20Geography%20a%20Reform%20that%20Failed.pdf#page=16) | Look for a southern passage out of the Indian Ocean. Compare the northern land that breaks the frame. | Distinguish the ancient text, the woodcut's later additions and our drawing. |
| [Tupaia and the Endeavour crew, 1769–70](https://commons.wikimedia.org/wiki/File:Tupaia%27s_map,_c._1769.jpg), British Library Add MS 21593 C. [Eckstein and Schwarz](https://www.uni-potsdam.de/en/iaa-alc/tupaias-map.html) | Try the bearings around Avatea. Look up Oahourou and switch to the Pacific-centred reference. | The dashed construction illustrates a proposed reading. Oahourou's identification remains contested. |

## Technical boundaries

- The [catalogue](../data/worldviews.ts) holds bilingual context, witness-specific citations with locators and three details per work. Each detail records whether it describes a depiction, an interpretation or a disputed reading. The date used for ordering has no effect on the dated claim corpus.
- The [illustrations](../src/components/WorldviewPlates.tsx) use drawing units. A global deformation of the modern map would impose invented correspondences, especially on an enclosed ocean, symbolic water ring or itinerary chart. Switching views preserves the selected detail without morphing boundaries.
- The [reference projection](../src/lib/worldview.ts) is north-up Equal Earth using the local land mask. Only an explicit comparison target gets a pin. Coordinates may come from an existing point feature with its attribution or a labelled reference position. A null target gives a textual explanation.
- For a new plate add a stable ID to `PlateId`, a catalogue entry, a drawing and a render case. Keep the text alternatives and source numbering aligned. Check [URL round trips and pin bounds](../tests/unit/horizons.test.ts) and [keyboard, touch and accessibility](../tests/e2e/horizons.mjs). No dependency on WebGL or third-party scans is needed.
- Example local hash `#p=rome&y=100&m=worldview&wv=ptolemy&wvm=1`. The document selector controls historical time within this mode. The atlas year and figure are retained for the return trip.

**Česky.** V nabídce **Historická představa světa · Beta** si zvolte dílo, otevřete některý ze tří bodů a přepněte na dnešní mapu. U bodu najdete rozlišení mezi tím, co je na předloze, výkladem a spornou identifikací. Jde o naše vlastní výběrová schémata. Galerie s reprodukcemi historických map je samostatná.
