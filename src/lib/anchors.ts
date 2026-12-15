// Local anchors for the figure-observer: where a collective perspective's OWN people lived or whose state's own records place it,
// and in which years. The figure's perspective is chosen from these, never from who merely wrote about the place.
//
// Rules (checked by tests/unit/figure-local.test.ts):
// - an anchor names point features (a city: matched within `radiusKm`) or, once, a historical inline polygon; never a modern country
//   outline, a schematic circle or a box, so no whole modern macro-region is ever "home" to a perspective;
// - every anchor lists the atlas claims (data/claims/*.json) that support its place, years and kind of perspective;
// - the years are never wider than the evidence: the claim's earliestPossibleYear up to the end of the perspective;
// - an anchor is not a border and not the view of everyone who lived there: it only says whose own records the atlas holds for the place.
// Everything not listed here (Greek poleis, Roman provinces, Latin Europe, Abbasid lands, Norse settlements, Song cities, ...) is left
// out because the repository holds no claim that supports "their people lived here" for a small place; see docs/figure-anchors.md.
export type AnchorKind = 'home' | 'sphere'
export interface Anchor {
  perspectiveId: string
  /** `home`: their own people lived here. `sphere` (uncertain; currently unused in the data): only part of what is drawn was theirs. */
  kind: AnchorKind
  /** Existing feature ids (data/features.json): point features (matched within radiusKm) or one historical inline polygon. */
  featureIds: string[]
  radiusKm: number
  from: number
  to: number
  /** Why this place, in English and Czech; shown to the person. Names the claim and the source locator. */
  basis: { en: string; cs: string }
  /** Atlas claim ids that support the anchor. */
  evidence: string[]
  /** What the repository's evidence does NOT cover (empty when nothing is missing). */
  gap: string
}
export const ANCHORS: Anchor[] = [
  { perspectiveId: 'rome', kind: 'home', featureIds: ['rome'], radiusKm: 50, from: -509, to: 476, evidence: ['rome-italy-visited-20'],
    basis: { en: 'Rome as the centre of the Roman state: Strabo, Geography 17.3.24 (claim rome-italy-visited-20). No claim names the city itself.', cs: 'Řím jako střed římského státu: Strabón, Geografie 17.3.24 (tvrzení rome-italy-visited-20). Žádné tvrzení neuvádí samo město.' },
    gap: 'No claim of the Roman perspective is attached to the feature "rome"; the supporting claim is about Italy as the heartland and dated 20 CE (earliest possible -509).' },
  { perspectiveId: 'han-china', kind: 'home', featureIds: ['han-core'], radiusKm: 0, from: -202, to: 220, evidence: ['han-china-china-visited-80'],
    basis: { en: 'Territory of the Han state in its own records: Han shu ch. 28 (claim han-china-china-visited-80, source not yet checked). One coarse shape for the whole period; not a border.', cs: 'Území státu Han podle jeho vlastních záznamů: Chan-šu kap. 28 (tvrzení han-china-china-visited-80, pramen dosud neověřen). Jeden hrubý tvar pro celé období; nejde o hranici.' },
    gap: 'The claim is unreviewed; the polygon is one coarse shape that does not change over time; no feature or claim names Luoyang or any Han city.' },
  { perspectiveId: 'egypt-new-kingdom', kind: 'home', featureIds: ['thebes-egypt'], radiusKm: 30, from: -1471, to: -1070, evidence: ['egypt-new-kingdom-thebes-egypt-reliable--1471'],
    basis: { en: 'Thebes: the returning Punt expedition sails "to Thebes", Deir el-Bahri reliefs, Breasted, ARE II §266 (claim egypt-new-kingdom-thebes-egypt-reliable--1471).', cs: 'Théby: výprava z Puntu plují „do Théb“, reliéfy v Dér el-Bahrí, Breasted, ARE II §266 (tvrzení egypt-new-kingdom-thebes-egypt-reliable--1471).' },
    gap: 'The claim covers one year (about 1471 BC); other New Kingdom cities are not anchored.' },
  { perspectiveId: 'assyria', kind: 'home', featureIds: ['assur'], radiusKm: 30, from: -857, to: -609, evidence: ['assyria-assur-reliable--857'],
    basis: { en: 'Assur: Shalmaneser III calls it "my city Assur", Kurkh Monolith, Luckenbill ARA I §607 (claim assyria-assur-reliable--857).', cs: 'Aššur: Salmanasar III píše „moje město Aššur“, Kurkhský monolit, Luckenbill ARA I §607 (tvrzení assyria-assur-reliable--857).' },
    gap: 'The claim is dated 857 BC, so earlier years are not anchored; later Assyrian capitals and the end of the city are not covered.' },
  { perspectiveId: 'mexica', kind: 'home', featureIds: ['tenochtitlan'], radiusKm: 30, from: 1325, to: 1521, evidence: ['mexica-tenochtitlan-legendary-1325'],
    basis: { en: 'Tenochtitlan: Codex Mendoza fol. 2r (claim mexica-tenochtitlan-legendary-1325); the founding year 1325 is traditional.', cs: 'Tenochtitlán: Codex Mendoza fol. 2r (tvrzení mexica-tenochtitlan-legendary-1325); rok založení 1325 je tradiční.' },
    gap: 'The founding date is a blend of myth and history; the tribute provinces are not anchored.' },
  { perspectiveId: 'inca', kind: 'home', featureIds: ['cusco'], radiusKm: 30, from: 1438, to: 1532, evidence: ['inca-cusco-reliable-1532'],
    basis: { en: 'Cusco: Garcilaso, Comentarios II.11; Cieza, part 1 ch. 92 (claim inca-cusco-reliable-1532).', cs: 'Cusco: Garcilaso, Comentarios II.11; Cieza, 1. díl kap. 92 (tvrzení inca-cusco-reliable-1532).' },
    gap: 'Provinces (Quito, Tumbes, Cajamarca) are only attested as reports or tribute and are not anchored.' },
]
export const anchorsFor = (perspectiveId: string, year: number) => ANCHORS.filter((a) => a.perspectiveId === perspectiveId && year >= a.from && year <= a.to)
