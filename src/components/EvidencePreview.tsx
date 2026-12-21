import type { Key, T, Lang } from '../i18n'
import type { Atlas, Feature } from '../lib/types'
import type { ResolvedFeature } from '../lib/resolve'
import type { Observer } from '../lib/local'
import { informationTier } from '../lib/local'
import { txt, type Settlement } from '../lib/settlement'
import { formatYear } from '../lib/years'
import { knowledgeProfile } from '../lib/knowledgeProfile'

type Props = {
  t: T; lang: Lang; feature: Feature; current: ResolvedFeature; atlas: Atlas
  observer: Observer | null; settlement: Settlement; title: string; year: number
  level: number; onLevel: (level: number) => void
}

export function Profile({ current, t }: { current?: ResolvedFeature; t: T }) {
  const { scope, support } = knowledgeProfile(current)
  return <dl className="knowledge-profile" data-testid="knowledge-profile" data-scope={scope} data-support={support}>
    <div><dt>{t('detailScope')}</dt><dd>{t(('scope'+scope) as Key)}</dd></div>
    <div><dt>{t('detailSupport')}</dt><dd>{t(('support'+support) as Key)}</dd></div>
  </dl>
}

/** Only show channels active at the selected point, for this role, carrying this destination. */
function Estimate({ current, observer, settlement, lang, t, atlas, level }: Props) {
  const basis = current.primary.claim.recon!
  const area = current.featureId.replace(/^area-/, '')
  const broad = observer?.horizon?.areas.find(r => r.id === area)
  const channels = observer?.channels.filter(c => c.targets.includes(area) && informationTier(c, observer.role, observer.access)) ?? []
  const network = observer?.networks.find(n => n.id === basis.networkId)
  const refs = new Set([...(broad?.refs ?? []), ...channels.flatMap(c => c.refs)])
  const context = atlas.claims.find(c => c.id === basis.contextClaim)
  return <>
    <p className="lead">{broad ? txt(broad.reason, lang) : t(('reconRing_'+basis.ring) as Key)}</p>
    {broad && <p>{t('horizonLegend')}</p>}
    {network && <p>{txt(network.name,lang)} · {formatYear(network.from)} – {formatYear(network.to)}</p>}
    {basis.distanceKm != null && basis.distanceKm > 0 && <p>{t('reconDistance').replace('{km}', String(basis.distanceKm))}</p>}
    {channels.map((c,i) => <div key={c.id ?? i} className="contact-source" data-testid="evidence-channel">
      <strong>{txt(c.name,lang)}</strong>
      <p className="note">{t('traceWindow')} · {formatYear(c.from)}{c.to !== c.from && ' – ' + formatYear(c.to)}</p>
      {c.context && c.context.en!==broad?.reason.en && <p>{txt(c.context,lang)}</p>}
      {c.evidenceYear != null && <p className="note">{t('p6EvidenceDate')} · {formatYear(c.evidenceYear)} · {t('scopeApprox')}</p>}
    </div>)}
    {channels.length > 0 && <p className="note" data-testid="channel-limit">{t('traceEnd')}</p>}
    <p className="note warn" data-testid="recon-warning">{t('fgReconWarn').replace('{tier}',current.tier === 'probable' ? t('fgTierProbable') : t('fgTierHypothetical'))}</p>
    {!!refs.size && <details open={level >= 1} data-testid="evidence-links"><summary>{t('originSource')}</summary>
      <p className="note">{t('cModelLimit')}</p>
      <ul>{[...refs].map(id => {
        const ref = settlement.bibliography[id]
        return ref && <li key={id}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>
      })}</ul>
    </details>}
    {level >= 1 && <>
      {context && <p>{context.description}</p>}
      {context?.citations.map((c,i)=><p key={i}><cite>{atlas.sources.find(x=>x.id===c.sourceId)?.title}</cite> — {c.locator}</p>)}
      {network && <ul>{network.refs.map(id => <li key={id}><cite>{atlas.sources.find(s => s.id === id)?.title ?? id}</cite></li>)}</ul>}
      <p className="note">{t('scopeWarning')}</p>
    </>}
  </>
}

export default function EvidencePreview(props: Props) {
  const { t, current, feature, level, onLevel, title, year, atlas, observer } = props
  const c = current.primary.claim
  return <article className="reading" data-testid="evidence-preview">
    <h2>{c.historicalName || feature.modernName}</h2>
    <p className="note">{title} · {formatYear(year)}</p>
    <div className="reading-tabs" role="group" aria-label={t('p6EvidenceDetail')}>
      {[t('p6Discover19'), t('p6Explain'), t('p6Research')].map((x,i) =>
        <button key={i} data-testid={'evidence-level-'+i} aria-pressed={level===i} onClick={()=>onLevel(i)}>{x}</button>)}
    </div>
    <Profile current={current} t={t}/>
    {c.recon ? <Estimate {...props}/> : <>
      <p className="note">{t(('cls_'+current.cls) as Key)} · {t(('conf_'+c.confidence) as Key)} · {t(('cver_'+c.verification.level) as Key)}</p>
      <p className="lead">{c.description}</p>
      {observer && <p className="note">{t('scopeGroup')}</p>}
      {current.primary.continuityAssumedSince != null && <p className="note">{t('continuityNote').replace('{year}',formatYear(current.primary.continuityAssumedSince))}</p>}
      {current.status !== 'documented' && <p className="note warn">{t((current.status==='possible'?'cls_possible':current.status==='lapsed'?'st_lapsed':'st_inferred') as Key)}</p>}
      {level>=1 && <>
        <p>{c.howKnown || c.interpretationNotes || c.verification.passageNote}</p>
        <p className="note">{t('p6FirstAttestation')} · {formatYear(c.firstDocumentedYear)}<br/>{t('p6EvidenceDate')} · {formatYear(c.evidenceYear)}</p>
        {c.citations.map((ref,i)=><p key={i}><cite>{atlas.sources.find(x=>x.id===ref.sourceId)?.title}</cite> — {ref.locator}</p>)}
      </>}
    </>}
    {feature.geometryNotes && <p className="note">{feature.geometryNotes}</p>}
    {level<2 && <button onClick={()=>onLevel(level+1)}>{level===0?t('p6WhereDidThisAccountCome'):t('p6FullRecordAndCitations')} →</button>}
  </article>
}
