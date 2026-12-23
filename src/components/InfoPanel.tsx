import type { ReactNode } from 'react'
import type { Atlas, Citation, Claim, Feature, Perspective } from '../lib/types'
import { isApproximate } from '../lib/styles'
import { isAreaFeature } from '../lib/local'
import { CLASS_ORDER, claimState, claimStart, coverageStats, type Index, type Resolution } from '../lib/resolve'
import { PALETTE, type Theme } from '../lib/palette'
import { formatYear } from '../lib/years'
import type { Key, T } from '../i18n'
import type { KnowledgeClass } from '../lib/types'

const clsOf = (k: Claim['knowledgeType']): KnowledgeClass => (k === 'indirect_report' ? 'indirect' : k)

function Badge({ cls, theme, t, possible, status }: { cls: KnowledgeClass; theme: Theme; t: T; possible?: boolean; status?: string }) {
  const extra = status === 'inferred' ? t('st_inferred') : status === 'lapsed' ? t('st_lapsed') : possible || status === 'possible' ? t('cls_possible') : ''
  return <span className="badge cls" style={{ ['--c' as string]: PALETTE[theme][cls] }}><i aria-hidden />{t(`cls_${cls}` as Key)}{extra ? ' · ' + extra : ''}</span>
}

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

/** Claim-level verification: a badge always visible, details on demand. AI checks are labelled as such. */
function Verification({ c, t }: { c: Claim; t: T }) {
  const v = c.verification
  return (
    <div className="verif" data-ver={v.level}>
      <span className={`badge cver ${v.level}`} title={t('cverHint')}>{t(`cver_${v.level}` as Key)}</span>
      {v.level !== 'unreviewed' && (
        <details>
          <summary>{t('verDetails')}</summary>
          <dl>
            {v.checkedBy && <><dt>{t('verBy')}</dt><dd>{t(`by_${v.checkedBy}` as Key)}{v.reviewer ? ` (${v.reviewer})` : ''}{v.checkedOn ? ` · ${v.checkedOn}` : ''}</dd></>}
            {v.edition && <><dt>{t('verEdition')}</dt><dd>{v.url ? <a href={v.url} target="_blank" rel="noreferrer">{v.edition}</a> : v.edition}</dd></>}
            {v.passageNote && <><dt>{t('verPassage')}</dt><dd>{v.passageNote}</dd></>}
            {v.checks && <><dt>{t('verChecks')}</dt><dd className="checks">{Object.entries(v.checks).map(([k, r]) => <span key={k} className={`badge chk ${r}`}>{t(`chk_${k}` as Key)}: {t(`chk_${r}` as Key)}</span>)}</dd></>}
            {v.uncertainty && <><dt>{t('verUncertainty')}</dt><dd>{v.uncertainty}</dd></>}
            {!!v.competingInterpretations?.length && <><dt>{t('verCompeting')}</dt><dd><ul>{v.competingInterpretations.map((x, i) => <li key={i}>{x}</li>)}</ul></dd></>}
            {!!v.corrections?.length && <><dt>{t('verCorrections')}</dt><dd><ul>{v.corrections.map((x, i) => <li key={i}>{x}</li>)}</ul></dd></>}
          </dl>
        </details>
      )}
    </div>
  )
}

function ClaimNotes({ c, year, t, state }: { c: Claim; year: number; t: T; state: string }) {
  const cont = state === 'active' && c.persistence === 'assumed_continuous' && year > (c.lastAttestedYear ?? c.evidenceYear) ? (c.lastAttestedYear ?? c.evidenceYear) : null
  return (
    <>
      {c.retrospective && <p className="note">{fill(t('retrospectiveNote'), { year: formatYear(c.evidenceYear) })}</p>}
      {cont != null && <p className="note">{fill(t('continuityNote'), { year: formatYear(cont) })}</p>}
      {c.subgroup && <p className="note"><strong>{t('subgroup')}:</strong> {c.subgroup}</p>}
    </>
  )
}

function SourceRef({ atlas, c, t }: { atlas: Atlas; c: Citation; t: T }) {
  const s = atlas.sources.find((x) => x.id === c.sourceId)
  if (!s) return <li>{c.sourceId}: {c.locator}</li>
  return (
    <li className="src">
      <span className="src-main">{s.author}, <cite>{s.title}</cite> — {c.locator}</span>
      <span className={`badge ver ${s.verification}`}>{t(`ver_${s.verification}` as Key)}</span>
      {s.access?.accessible && <small>{s.access.accessible.replace(/_/g, ' ')}{s.access.license ? ` · ${s.access.license}` : ''}</small>}
      {s.suggestedEdition && <small>Edition to consult: {s.suggestedEdition}</small>}
      {s.note && <small>{s.note}</small>}
      {s.url && <small><a href={s.url} target="_blank" rel="noreferrer">{s.url.replace(/^https?:\/\//, '')}</a></small>}
    </li>
  )
}

interface Props {
  /** General survey works named for the figure's society (background reading for modelled estimates; never evidence for one). */
  background?: string[]
  modelGapHint?: Key
  /** Why the place is missing from the figure's map. */
  gap?: ReactNode
  t: T; theme: Theme; atlas: Atlas; index: Index; res: Resolution; year: number; perspectiveId: string
  featureId: string | null; txId: string | null
  /** A synthetic (local) perspective is not in the atlas: the app passes it, the documented perspectives it draws on, and the features incl. knowledge areas. */
  persp?: Perspective; members?: string[]; features?: Map<string, Feature>
  onFeature: (id: string | null) => void; onTx: (id: string | null) => void; onYear: (y: number) => void; onPerspective: (id: string, year: number) => void; onGallery: () => void
}

export default function InfoPanel(p: Props) {
  const { t, atlas, res } = p
  const per = p.persp ?? atlas.perspectives.find((x) => x.id === p.perspectiveId)!
  const memberIds = p.members ?? (per.type === 'aggregate' ? per.members! : [per.id])
  const featureOf = (id: string) => p.features?.get(id) ?? atlas.features.find((x) => x.id === id)

  if (p.txId) {
    const tx = atlas.transmissions.find((x) => x.id === p.txId)!
    return (
      <div className="info" data-testid="info-panel">
        <button className="back" onClick={() => p.onTx(null)}>← {t('overview')}</button>
        <h2>{tx.name}</h2>
        <p className="meta">{tx.type.replace(/_/g, ' ')} · {formatYear(tx.startYear)}{tx.endYear !== tx.startYear ? ` – ${formatYear(tx.endYear)}` : ''}{tx.timingUncertaintyYears ? ` (timing ± ${tx.timingUncertaintyYears} y)` : ''}</p>
        <p><span className="badge">Direction: {tx.directionCertainty}</span> <span className="badge">Route: {tx.routeCertainty.replace(/_/g, ' ')}</span></p>
        <p>{tx.description}</p>
        {tx.effect && <p><strong>Effect on knowledge:</strong> {tx.effect}</p>}
        <h3>Waypoints</h3>
        <ol className="wp">{tx.path.map((w) => <li key={w.name}>{w.documented ? '●' : '○'} {w.name}{w.note ? <small> — {w.note}</small> : null}</li>)}</ol>
        <p className="note">● named in the sources · ○ plausible but not named. Lines between waypoints are schematic connectors, not routes taken.</p>
        <h3>{t('sources')}</h3>
        <ul className="srcs">{tx.citations.map((c, i) => <SourceRef key={i} atlas={atlas} c={c} t={t} />)}</ul>
      </div>
    )
  }

  if (p.featureId) {
    const feature = featureOf(p.featureId) as Feature
    const f = res.features.get(p.featureId)
    const mine = atlas.claims.filter((c) => c.featureId === feature.id && memberIds.includes(c.perspectiveId)).sort((a, b) => claimStart(a) - claimStart(b))
    const others = atlas.claims.filter((c) => c.featureId === feature.id && !memberIds.includes(c.perspectiveId))
    const otherByP = new Map<string, Claim>()
    for (const c of others) { const q = otherByP.get(c.perspectiveId); if (!q || claimStart(c) < claimStart(q)) otherByP.set(c.perspectiveId, c) }
    const names = [...new Set(mine.map((c) => c.historicalName).filter(Boolean) as string[])]
    const txIds = [...new Set(atlas.claims.filter((c) => c.featureId === feature.id && c.transmissionId).map((c) => c.transmissionId!))]
    const events = atlas.events.filter((e) => e.featureIds?.includes(feature.id))
    const maps = atlas.maps.filter((m) => m.perspectiveIds.some((id) => memberIds.includes(id)))
    const first = mine[0]
    return (
      <div className="info" data-testid="info-panel" data-feature={feature.id}>
        <button className="back" onClick={() => p.onFeature(null)}>← {t('overview')}</button>
        <h2>{feature.modernName}</h2>
        <p className="meta">{t('modernName')} · {t(`kind_${feature.kind}` as Key)}</p>
        {names.length > 0 && <p><strong>{t('historicalNames')}:</strong> {names.join(' · ')}</p>}
        <p className="ctx">{per.shortName}, {formatYear(p.year)}</p>
        {f && f.status === 'reconstructed' ? (
          <section data-testid="recon-block" data-tier={f.tier}>
            <p><span className="badge recon-badge">{f.tier === 'probable' ? t('fgTierProbable') : t('fgTierHypothetical')}</span> <span className="badge">{t('reconNotRecord')}</span></p>
            <h3>{t('reconWhyTitle')}</h3>
            <p>{t(`reconRing_${f.primary.claim.recon?.ring ?? 'home'}` as Key)}</p>
            {f.primary.claim.recon?.distanceKm != null && f.primary.claim.recon.distanceKm > 0 && <p className="note">{t('reconDistance').replace('{km}', String(f.primary.claim.recon.distanceKm))}</p>}
            {f.primary.claim.recon?.contact && <p className="note" data-testid="recon-contact">{t(`reconContact_${f.primary.claim.recon.contact}` as Key)}</p>}
            <p className="note warn">{t('fgReconWarn').replace('{tier}', f.tier === 'probable' ? t('fgTierProbable') : t('fgTierHypothetical'))}</p>
            {f.primary.claim.interpretationNotes && <p className="note">{f.primary.claim.interpretationNotes}</p>}
            <p className="note">{t('fgNotCitations')}</p>
            {(p.background?.length ?? 0) > 0 && <details data-testid="recon-background"><summary>{t('reconBackground')}</summary><ul>{p.background!.map((x) => <li key={x}><cite>{p.atlas.sources.find((y) => y.id === x)?.title ?? x}</cite></li>)}</ul></details>}
          </section>
        ) : f ? (
          <section>
            <p>
              <Badge cls={f.cls} theme={p.theme} t={t} status={f.status} />{' '}
              <span className="badge">{t(`basis_${f.primary.claim.evidenceBasis}` as Key)}</span>{' '}
              <span className={`badge conf ${f.primary.claim.confidence}`}>{t(`conf_${f.primary.claim.confidence}` as Key)}</span>{' '}
              <span className="badge">{t(`cov_${f.primary.claim.coverage}` as Key)}</span>
            </p>
            {f.cls === 'documented_unknown' && <p className="note">{t('clsHint_documented_unknown')}</p>}
            {f.via === 'community' && <p className="note warn">{t('via_community')}</p>}
            {f.contributors.length > 1 || per.type === 'aggregate' ? <p className="note">{t('ipContributing')}: {f.contributors.map((id) => atlas.perspectives.find((x) => x.id === id)?.shortName).join(', ')}</p> : null}
            <h3>{t('whatTheyBelieved')}</h3>
            <p>{f.primary.claim.description}</p>
            {f.primary.claim.howKnown && <p><strong>{t('howKnown')}:</strong> {f.primary.claim.howKnown}</p>}
            {f.primary.claim.interpretationNotes && <p className="note"><strong>{t('notes')}:</strong> {f.primary.claim.interpretationNotes}</p>}
            <ClaimNotes c={f.primary.claim} year={p.year} t={t} state={f.status === 'documented' ? 'active' : f.status} />
            <p className="chips"><span className="badge">{t(`attr_${f.primary.attribution}` as Key)}</span>{f.dimensions.length > 0 && <><span className="lbl">{t('dimensions')}:</span> {f.dimensions.map((d) => <span key={d} className="badge dim">{t(`dim_${d}` as Key)}</span>)}</>}</p>
            <Verification c={f.primary.claim} t={t} />
            {f.conflict && <p className="note warn" data-testid="conflict-note">{t('conflictNote')}</p>}
            {f.multiple && !f.conflict && <p className="note warn">{t('multipleClaims')}</p>}
          </section>
        ) : p.modelGapHint && isAreaFeature(feature.id) ? (
          <section className="noev" data-testid="estimate-gap">
            <h3>{t('estimateGap')}</h3>
            <p>{t(p.modelGapHint)}</p>
            {p.gap}
          </section>
        ) : (
          <section className="noev">
            <p><span className="badge cls" style={{ ['--c' as string]: PALETTE[p.theme].border }}><i aria-hidden />{t('cls_no_evidence')}</span></p>
            <h3>{t('noEvidenceTitle')}</h3>
            <p>{t('noEvidenceBody')}</p>
            {first && <p className="note">{fill(t('ipFirstClaim'), { name: per.shortName, year: formatYear(claimStart(first)) })}</p>}
            {p.gap}
          </section>
        )}

        {mine.length > 0 && (
          <section>
            <h3>{t('changesOverTime')}</h3>
            <ol className="claims">
              {mine.map((c) => {
                const st = claimState(c, p.year)
                return (
                  <li key={c.id} className={`claim ${st}`} data-claim={c.id}>
                    <header>
                      <button className="yr" onClick={() => p.onYear(claimStart(c))} title={t('ipGoToYear')}>{formatYear(claimStart(c))}</button>
                      <Badge cls={clsOf(c.knowledgeType)} theme={p.theme} t={t} />
                      <span className="state">{st === 'active' ? t('ipInEffect') : st === 'possible' ? t('ipPossible') : st === 'inferred' ? t('stateInferred') : st === 'lapsed' ? t('stateLapsed') : st === 'ended' ? fill(t('ipEnded'), { year: formatYear(c.validUntilYear!) }) + (c.endKind ? ' (' + c.endKind.replace(/_/g, ' ') + ')' : '') : t('ipLater')}</span>
                    </header>
                    <p>{c.historicalName ? <strong>{c.historicalName}. </strong> : null}{c.description}</p>
                    <p className="chips">
                      <span className={`badge conf ${c.confidence}`}>{t(`conf_${c.confidence}` as Key)}</span>
                      <span className="badge">{t(`ev_${c.evidenceType}` as Key)}</span>
                      {c.earliestPossibleYear != null && c.earliestPossibleYear !== claimStart(c) && <span className="badge">{fill(t('ipPossibleFrom'), { year: formatYear(c.earliestPossibleYear) })}</span>}
                      {c.supersedes.length > 0 && <span className="badge">{t('ipRevises')}</span>}
                      {per.type === 'aggregate' && <span className="badge">{atlas.perspectives.find((x) => x.id === c.perspectiveId)?.shortName}</span>}
                    </p>
                    <ClaimNotes c={c} year={p.year} t={t} state={st} />
                    <Verification c={c} t={t} />
                    <ul className="srcs">{c.citations.map((ct, i) => <SourceRef key={i} atlas={atlas} c={ct} t={t} />)}</ul>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {f && f.claims.some((v) => v.via === 'community') && (
          <section><h3>{t('via_community')}</h3>
            <ul className="claims">{f.claims.filter((v) => v.via === 'community').map((v) => <li key={v.claim.id} className="claim active"><header><Badge cls={clsOf(v.claim.knowledgeType)} theme={p.theme} t={t} /> <span className="state">{atlas.perspectives.find((x) => x.id === v.viaPerspectiveId)?.shortName}</span></header><p>{v.claim.description}</p></li>)}</ul>
          </section>
        )}

        {otherByP.size > 0 && (
          <section>
            <h3>{t('otherPerspectives')}</h3>
            <ul className="links">{[...otherByP.values()].map((c) => (
              <li key={c.id}><button onClick={() => p.onPerspective(c.perspectiveId, claimStart(c))}>{atlas.perspectives.find((x) => x.id === c.perspectiveId)?.shortName} · {formatYear(claimStart(c))} · {t(`cls_${clsOf(c.knowledgeType)}` as Key)}</button></li>
            ))}</ul>
          </section>
        )}
        {txIds.length > 0 && <section><h3>{t('relatedRoutes')}</h3><ul className="links">{txIds.map((id) => <li key={id}><button onClick={() => p.onTx(id)}>{atlas.transmissions.find((x) => x.id === id)?.name}</button></li>)}</ul></section>}
        {events.length > 0 && <section><h3>{t('relatedEvents')}</h3><ul className="links">{events.map((e) => <li key={e.id}><button onClick={() => p.onYear(e.year)}>{formatYear(e.year)} · {e.title}</button></li>)}</ul></section>}
        {maps.length > 0 && <section><h3>{t('relatedMaps')}</h3><p><button className="linkish" onClick={p.onGallery}>{maps.map((m) => m.title).slice(0, 3).join(' · ')} →</button></p></section>}
        <section className="ref">
          <h3>{t('referenceShape')}</h3>
          {feature.geometryQuality && <p><span className={`badge gq ${feature.geometryQuality}${isApproximate(feature) ? ' approx' : ''}`} data-gq={feature.geometryQuality}>{t(`gq_${feature.geometryQuality}` as Key)}</span></p>}
          <p className="note">{feature.geometryQuality ? t(`gqHint_${feature.geometryQuality}` as Key) : t('referenceShapeNote')}{feature.geometryNotes ? ' ' + feature.geometryNotes : ''}</p>
          {feature.disputed && <p className="note warn">{t('disputedLocation')}</p>}
          {feature.geometrySource && <p className="note"><strong>Source:</strong> {feature.geometrySource}. {feature.geometryMethod}</p>}
          {feature.pleiadesId && <p className="note"><a href={`https://pleiades.stoa.org/places/${feature.pleiadesId}`} target="_blank" rel="noreferrer">Pleiades record {feature.pleiadesId}</a> (CC BY 3.0)</p>}
        </section>
      </div>
    )
  }

  // ---- overview ----
  const stats = coverageStats(res)
  const estimated = [...res.features.values()].filter((f) => f.status === 'reconstructed')
  const located = [...res.features.values()].filter((f) => f.status !== 'reconstructed' && atlas.features.find((x) => x.id === f.featureId)?.geometry.type !== 'unlocated')
    .sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls) || a.featureId.localeCompare(b.featureId))
  const unlocated = [...res.features.values()].filter((f) => atlas.features.find((x) => x.id === f.featureId)?.geometry.type === 'unlocated')
  const nameOf = (id: string) => featureOf(id)?.modernName ?? id
  const label = (f: (typeof located)[number]) => (f.primary.claim.historicalName ?? nameOf(f.featureId)).split(' / ')[0]
  return (
    <div className="info" data-testid="info-panel">
      <h2>{per.name}</h2>
      <p className="meta">{t('existsBetween')} {formatYear(per.existsFrom)} – {formatYear(per.existsTo)} · {per.type.replace('_', ' ')}</p>
      <p>{per.description}</p>
      <p className="note">{per.existenceNote}</p>
      {!res.exists && <p className="note warn">{res.reason}</p>}
      {res.exists && (
        <>
          <h3>{t('coverage')} · {formatYear(p.year)}</h3>
          <ul className="stats">{CLASS_ORDER.filter((c) => c !== 'no_evidence' && stats[c] > 0).map((c) => <li key={c}><Badge cls={c} theme={p.theme} t={t} /> <b>{stats[c]}</b></li>)}</ul>
          <p className="note">Counts are of documented regions in this dataset. They measure coverage of the sources, not accuracy.</p>
          <h3>{t('placesKnown')}</h3>
          {located.length === 0 && <p className="note">{t('noEvidenceBody')}</p>}
          <ul className="places">{located.map((f) => (
            <li key={f.featureId}><button onClick={() => p.onFeature(f.featureId)} data-id={f.featureId}><i style={{ background: PALETTE[p.theme][f.cls], opacity: f.status === 'possible' ? 0.4 : 1 }} aria-hidden />{label(f)}<small>{nameOf(f.featureId)}</small></button></li>
          ))}</ul>
          {estimated.length > 0 && (<section data-testid="estimates-list"><h3>{t('reconListTitle')} ({estimated.length})</h3><p className="note">{t('reconListNote')}</p>
            <ul className="places">{estimated.sort((a, b) => (a.tier === b.tier ? a.featureId.localeCompare(b.featureId) : a.tier === 'probable' ? -1 : 1)).map((f) => <li key={f.featureId}><button onClick={() => p.onFeature(f.featureId)} data-id={f.featureId}><i style={{ background: PALETTE[p.theme].recon, opacity: f.tier === 'probable' ? 0.6 : 0.35 }} aria-hidden />{nameOf(f.featureId)}<small>{f.tier === 'probable' ? t('fgTierProbable') : t('fgTierHypothetical')}</small></button></li>)}</ul></section>)}
          {unlocated.length > 0 && (<><h3>{t('unlocated')}</h3><p className="note">{t('unlocatedHint')}</p>
            <ul className="places">{unlocated.map((f) => <li key={f.featureId}><button onClick={() => p.onFeature(f.featureId)}><i style={{ background: PALETTE[p.theme][f.cls] }} aria-hidden />{label(f)}</button></li>)}</ul></>)}
        </>
      )}
    </div>
  )
}
