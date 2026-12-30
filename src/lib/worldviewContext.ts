import { geoDistance } from 'd3-geo'
import type { Observer } from './local'
import type { ResolvedFeature } from './resolve'
import type { RoleId } from './roles'
import type { ReconRing } from './types'
import { relatedWork, type PlateId, type Point, type Reader, type Text, type Witness } from './worldview'

const t = (en: string, cs: string) => ({ en, cs })
type ContextReader = Reader & { role: RoleId; access: Observer['access']; evidence: Observer['evidence'] }
export interface Suggestion {
  work: Witness
  kind: 'work' | 'tradition' | 'analogy'
  reason: Text
}

/** The rules below select reading material. Their dates bound an editorial
 * comparison, never a circulation model. An analogy cannot enter the atlas. */
interface Analogy {
  id: PlateId
  years: Point
  /** Named perspective, or locally attested society or a specified site.
   * A pinned author must match by ID even if the pawn is beside a site. */
  perspective?: string
  zones?: string[]
  sites?: Point[]
  kind: 'tradition' | 'analogy'
  reason: Text
}
const comparisons: Analogy[] = [
  { id:'strabo', years:[25,125], perspective:'rome', zones:['rome-city','roman-italy','egypt-roman'], kind:'analogy',
    reason:t('An early imperial geographer offers a comparison. Even in Rome, circulation of this text is uncertain.',
      'Srovnání nabízí zeměpisec z počátku císařství. Ani v Římě neznáme rozsah šíření jeho textu.') },
  { id:'tripartite', years:[1348,1491], sites:[[14.42,50.08]], kind:'tradition',
    reason:t('Prague had a university from 1348. Compare a Latin teaching tradition. We lack evidence of this drawing in a Prague class.',
      'Praha měla od roku 1348 univerzitu. Pro srovnání nabízíme latinskou učeneckou tradici. Tuto kresbu v pražské výuce doloženou nemáme.') },
  { id:'tripartite', years:[900,1491], perspective:'latin-europe', kind:'tradition',
    reason:t('One of several traditions in Latin manuscripts. Its use by this person is unknown.',
      'Jedna z více tradic v latinských rukopisech. Zda ji tento člověk znal, nevíme.') },
  { id:'yuji', years:[1136,1200], sites:[[108.94,34.26]], kind:'analogy',
    reason:t('Compare a gridded map from the period, preserved in Xi’an. Its present location cannot establish local access in this year.',
      'Pro srovnání nabízíme dobovou mapu se sítí, dochovanou v Si-anu. Dnešní místo uložení nedokládá tehdejší místní přístup.') },
  { id:'kangnido', years:[1402,1500], zones:['korea-silla-joseon'], kind:'analogy',
    reason:t('A court project from Korea survives through copies. It gives an elite point of comparison.',
      'Korejské dvorské dílo známe z kopií. Nabízí pohled z prostředí elit.') },
  { id:'mendoza', years:[1428,1521], sites:[[-99.13,19.43]], perspective:'mexica', kind:'analogy',
    reason:t('Later source, c. 1541–42. Artists looked back to a founding story. The colonial composition cannot establish what residents pictured before conquest.',
      'Pozdější pramen z let kolem 1541–1542. Malíři se vraceli k příběhu založení města. Koloniální kompozice nedokládá představu obyvatel před dobytím.') },
  { id:'mattang', years:[1950,1967], sites:[[168.72,4.63],[167.5,9.2]], kind:'analogy',
    reason:t('A Marshallese navigational lesson from Ebon. Applying it to another learner or atoll is conjectural.',
      'Ukázka výuky navigace na Marshallových ostrovech pochází z Ebonu. Přenesení na jiného žáka či atol je domněnkou.') },
]

export function recommendWorldview(works: Witness[], reader: ContextReader, observer: Observer | null): Suggestion | undefined {
  // A location without a modelled observer may be sea, ice or outside the
  // covered period. Never fall through to a nearby collection point.
  if (!reader.author && (!reader.figure || !observer)) return
  const work = relatedWork(works, reader)
  if (work) return { work, kind:'work', reason:work.id==='mattang' ?
    t('A lesson for apprentice navigators. We cannot infer training from a person’s role.',
      'Pomůcka pro výcvik navigátorů. Z pouhé role nepoznáme, kdo se učil navigaci.') :
    work.id==='bamum' || work.id==='catawba' ?
    (reader.role==='official' && !reader.author ? t('Compare a diplomatic document. An official need not have participated in this exchange.',
      'Diplomatické dílo pro srovnání. Úředník se nemusel tohoto jednání účastnit.') :
      t('A diplomatic document. Its circulation beyond the participants is unknown.',
        'Diplomatické dílo. Nevíme, komu dalšímu se dostalo do rukou.')) :
    t('Catalogue date and context match. Personal access is unknown.',
      'Rok a okolnosti odpovídají katalogu. Přístup jednotlivce neznáme.') }
  if (!reader.author && (reader.evidence === 'attested' || reader.access === 'restricted')) return
  const found = comparisons.find(rule => {
    if (reader.year < rule.years[0] || reader.year > rule.years[1]) return false
    if (reader.author) return reader.author === rule.perspective
    if (!reader.figure || !observer) return false
    const here: Point = [reader.figure.lon, reader.figure.lat]
    if (rule.sites?.some(p=>geoDistance(here,p)*6371<=25)) return true
    if (rule.zones) return rule.zones.includes(observer.zone.id)
    return !rule.sites && !!rule.perspective && observer.zone.documentedPerspectiveId === rule.perspective
  })
  const suggested = found && works.find(w=>w.id === found.id)
  if (found && suggested) return {work:suggested, reason:found.reason, kind:found.kind}
}

export const linksByKind: Record<ReconRing|'documented',Text> = {
  documented:t('Group evidence','Doklad pro skupinu'),
  home:t('Local area','Místní oblast'),
  adjacent:t('Neighbouring area','Sousední oblast'),
  origin:t('Migration','Stěhování'),
  network:t('Direct exchange','Přímá směna'),
  network_extended:t('Intermediaries','Prostředníci'),
  record:t('Recorded tradition','Zachovaný záznam'),
  memory:t('Living memory','Živá paměť'),
  individual:t('Individual account','Svědectví jednotlivce'),
  society:t('Wider society','Širší společnost'),
  information:t('News or teaching','Zprávy či výuka'),
}
export const relationKind = (f: ResolvedFeature) => f.primary.claim.recon?.ring ?? 'documented'

/** Round robin across explanation types so one large class cannot fill the
 * first screen. Order is independent of locale. Never infer a new edge. */
export function relationEntries(observer: Observer | null): ResolvedFeature[] {
  if (!observer?.positionBased) return []
  const groups = new Map<string,ResolvedFeature[]>()
  for (const f of observer.resolution.features.values()) {
    if (f.cls === 'no_evidence' || f.cls === 'documented_unknown' || f.conflict) continue
    if (f.status !== 'documented' && !(f.status === 'reconstructed' && f.primary.claim.recon && observer.evidence === 'reconstruction')) continue
    const key = relationKind(f)
    if (!groups.has(key)) groups.set(key,[])
    groups.get(key)!.push(f)
  }
  const out: ResolvedFeature[] = []
  const lists = Object.keys(linksByKind).map(k=>groups.get(k) ?? [])
  for (const list of lists) list.sort((a,b)=>a.featureId<b.featureId ? -1 : a.featureId>b.featureId ? 1 : 0)
  for (let i=0;lists.some(l=>l.length>i);i++) for (const list of lists) if (list[i]) out.push(list[i])
  return out.length >= 2 && out.some(f=>relationKind(f)!=='home') ? out : []
}
