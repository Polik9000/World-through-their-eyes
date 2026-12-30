import { spatialNote } from "../lib/knowledge/spatial"
import { useState } from 'react'
import type { Atlas } from '../lib/types'
import type { FigurePos, FigureResult, RoleId } from '../lib/figure'
import { geographicDepth } from '../lib/knowledgeProfile'
import { horizons, schoolGap } from '../lib/modern'
import { formatPos } from '../lib/figure'
import type { Key, T } from '../i18n'
import { examples } from './ObserverExamples'
import { areaOf, txt, type Settlement, type Pos } from '../lib/settlement'
import { informationTier, isLocalId, type Evidence } from '../lib/local'
import { formatYear } from '../lib/years'
import { hearsayKm, roundReach } from '../lib/reach'

/** "Who am I here and now": the local person the figure stands for, what that person probably knew, and how far that can be trusted.
 *  The facts come from three separate layers (who lived here, what is documented, what is estimated); this card keeps them apart. */
export default function FigurePanel({ onInspect, onWorldview, t, atlas, settlement, pos, yearLabel, role, evidence, result, lang, mode, manual, onAuto, onPick, onFollow, onEvidence, diffusion, onDiffusion, onAccess, onNearest, onScenario, onRemove }: {
  onInspect: (id:string)=>void; onWorldview: ()=>void
  t: T; atlas: Atlas; settlement: Settlement; pos: FigurePos; yearLabel: string; role: RoleId; evidence: Evidence; result: FigureResult; lang: string; mode: string
  /** A hand-made choice: a local society (`local:<zone>`) or a documented perspective id; null = automatic. */
  manual: string | null
  onAuto: () => void; onPick: (zoneId: string) => void; onFollow: (id: string) => void; onEvidence: (e: Evidence) => void; onNearest: (p: Pos & { km: number }) => void
  diffusion: boolean; onDiffusion: (active:boolean) => void
  onAccess?: (access: import('../lib/local').AccessScenario) => void
  onScenario: (id: string) => void; onRemove: () => void
}) {
  // The historical polygons under the pointer can be vast and a point
  // feature can be 300 km away. Neither is a reliable name for this pin.
  const example=examples.find(e=>e.lon===pos.lon && e.lat===pos.lat && e.year===result.observer?.year)
  const pin=example?.[lang==='cs'?'cs':'en'].split(' · ')[0] ?? formatPos(pos)
  // The map stays unobstructed until the visitor explicitly asks for details, on desktop as well as mobile.
  const [open, setOpen] = useState(false)
  const obs = result.observer, loc = result.located
  const observerView = mode === 'known' || mode === 'recon' || mode === 'transmission' || mode === 'compare'
  const manualDoc = manual && !isLocalId(manual) ? manual : null
  const pname = (id: string) => atlas.perspectives.find((p) => p.id === id)?.shortName ?? id
  const aname = (id: string) => { const a = areaOf(settlement, id) ?? horizons.find(h=>h.id===id); return a ? txt(a.name, lang) : id }
  const list = (ids: string[], max = 6) => ids.slice(0, max).map(aname).join(', ') + (ids.length > max ? ` +${ids.length - max}` : '')
  const reports = result.reports.slice(0, 5)
  const depth = obs && obs.year >= 1800 && evidence === 'reconstruction' ? geographicDepth(obs) : null
  const others = result.candidates.filter((z) => z.id !== result.zone?.id)
  const forebears = obs?.lineage?.people.filter((f) => f.link !== 'own') ?? []
  const sources = [...new Set([...(obs?.epoch?.refs ?? []), ...(obs?.horizon?.refs ?? []), ...(obs?.channels.flatMap(c=>c.refs) ?? [])])]
  const reportsHere = (obs?.channels ?? []).flatMap(c=>{
    const target=c.targets.find(id=>obs?.resolution.features.has('area-'+id))
    return c.site && target && obs && informationTier(c,role,obs.access) ? [{c,target}] : []
  }).slice(0,2)
  const inspect = (id:string) => {
    setOpen(false)
    onInspect('area-'+id)
  }
  const outside = obs?.pos ? [...new Set([...obs.withheldIds,...obs.individualIds])]
    .filter(id=>!obs.resolution.features.has(id)) : []
  const trans = loc.status === 'ok' ? loc.transition : undefined
  return (
    <aside className={`figure-panel${open ? '' : ' collapsed'}`} role="region" aria-label={t('fgFigure')} data-testid="figure-panel">
      <header>{loc.status !== 'ok' && !manualDoc ? <span className="fig-no-perspective" role="status" data-testid="no-perspective">
        <strong title={txt(loc.reason,lang)}>{t(loc.status === 'ocean' ? 'fgOcean' : loc.status === 'uninhabited' ? 'fgUnsettled' : 'fgNoPerspTitle')}</strong>
        {result.nearest && <button className="fig-move" data-testid="figure-nearest" title={t('fgGoNearest').replace('{km}', String(result.nearest.km))} onClick={() => onNearest(result.nearest!)}>{t('fgNearestShort')} {result.nearest.km} km</button>}
      </span> : <strong title={formatPos(pos)}>{pin}</strong>}
        <span className="fig-actions">
          {obs && !manualDoc && mode==='known' && <button className="linkish fig-world" onClick={onWorldview} title={t('modeWorldview')} data-testid="figure-worldview">
            {lang==='cs'?'Představa světa':'Worldview'} →
          </button>}
          <button className="linkish fig-toggle" data-testid="figure-details-toggle" aria-expanded={open} onClick={() => setOpen(v=>!v)}>
            {diffusion && evidence === 'reconstruction' && <b className="fig-beta" data-testid="diffusion-badge">β </b>}{open ? t('figCollapse') : t('figExpand')}
          </button>
          <button className="linkish fig-remove" onClick={onRemove} data-testid="figure-remove" aria-label={t('fgRemove')} title={t('fgRemove')}>×</button>
        </span>
      </header>
      <div className="fig-evidence" role="group" aria-label={t('fgEvidenceMode')}>
        <button data-testid="evidence-reconstruction" aria-pressed={evidence === 'reconstruction'} onClick={() => onEvidence('reconstruction')} title={t('fgEvReconHint')}>{t('fgEvRecon')}</button>
        <button data-testid="evidence-attested" aria-pressed={evidence === 'attested'} onClick={() => onEvidence('attested')} title={t('fgEvAttestedHint')}>{t('fgEvAttested')}</button>
      </div>
      {obs && !manualDoc && mode==='known' && <div className="fig-readout">
        {obs.access==='restricted' && evidence==='reconstruction' && <p>{t('fgRestricted')} · {t('fgInfoLimit')}</p>}
        {depth && obs.year>=1870 && obs.access!=='restricted' && <>
          <span>{t('scopeAwareness')} · {depth.names.length}/{horizons.length}</span>
          <div className="fig-continents" data-testid="figure-continents">
            {horizons.map(({id,name})=>{
              const item=obs.horizon?.areas.find(a=>a.id===id)
              const gap=!item && open && diffusion && schoolGap(obs.zone,obs.year,role,obs.access==='connected',id,undefined,pos,settlement)
              const label=item?t(item.tier==='probable'?'fgTierProbable':'fgTierHypothetical'):lang==='cs'?'Bez odhadu':'No estimate'
              return <button key={id} type="button" data-tier={item?.tier ?? 'none'}
                title={gap ? txt(gap.reason,lang) : label} aria-label={txt(name,lang)+' · '+label}
                onClick={()=>inspect(id)}>
                <span aria-hidden="true">{item ? item.tier==='probable'?'●':'○' : '–'}</span> {txt(name,lang)}
              </button>
            })}
          </div>
          <small>{lang==='cs'?'● pravděpodobné · ○ možné · – bez odhadu':'● probable · ○ possible · – no estimate'}</small>
        </>}
        {evidence==='reconstruction' && reportsHere.map(({c,target})=><button key={c.id} className="fig-report" onClick={()=>inspect(target)}>
          {txt(c.name,lang)} → {aname(target)}
        </button>)}
      </div>}
      {evidence === 'reconstruction' && !manualDoc && obs && <div className="fig-diffusion">
        <label><input type="checkbox" data-testid="diffusion-mode" checked={diffusion}
          aria-describedby="diffusion-info" onChange={e=>onDiffusion(e.target.checked)} /> {t('fgDiffusion')}</label>
        <p id="diffusion-info" className="note">{t(diffusion ? 'fgDiffusionOn' : 'fgDiffusionOff')}</p>
      </div>}
      <div className="fig-status" data-testid="figure-status" data-status={manualDoc ? 'manual-doc' : obs ? (manual ? 'manual' : 'local') : 'none'} data-view={observerView ? 'observer' : 'other'} role="status">
        {manualDoc ? <>
          <p><strong>{t('fgLockedAs').replace('{name}', pname(manualDoc))}</strong></p>
          <p className="note"><button className="linkish" data-testid="figure-auto" onClick={onAuto}>{t('fgAuto')}</button></p>
        </> : obs ? <>
          <p className="fig-who" data-testid="figure-who"><strong>{t('fgYouAre').replace('{role}', t(`fgRoleIn_${role}` as Key)).replace('{society}', obs.perspective.name)}</strong>
            {' '}<span className={`fig-badge ${manual ? 'manual' : 'auto'}`} data-testid={manual ? 'figure-manual-badge' : 'figure-auto-badge'}>{manual ? t('fgManual') : t('fgAutoBadge')}</span></p>
          <p className="note">{t('fgWhereWhen').replace('{place}', formatPos(pos)).replace('{year}', yearLabel)}{obs.zone.generic ? ' ' + t('fgGenericNote') : ''}</p>
          {obs.pos && obs.year>=1801 && evidence==="reconstruction" && obs.access!=="restricted" && <p className="note" data-testid="spatial-note">{txt(spatialNote(obs.zone.areaIds[0],obs.year,obs.pos,diffusion),lang)}</p>}
          {trans && <p className="note" data-testid="figure-transition">{(trans.kind === 'to' ? t('fgTransTo') : t('fgTransFrom')).replace('{name}', txt(trans.zone.name, lang))}</p>}
          {manual && <p className="note"><button className="linkish" data-testid="figure-auto" onClick={onAuto}>{t('fgAuto')}</button></p>}
        </> : <>
          <p className="unavailable" data-testid="figure-none"><strong>{t('fgNoPerspTitle')}</strong> {loc.status !== 'ok' ? txt(loc.reason, lang) : ''}</p>
        </>}
        {!observerView && <p className="note" data-testid="figure-mode-note">{t('fgNoteMode').replace('{name}', obs?.perspective.shortName ?? '')}</p>}
      </div>
      {obs && !manualDoc && <section className="fig-know" data-testid="figure-knowledge">
        <h2>{t('fgKnowTitle')}</h2>
        <ul className="fig-counts">
          <li data-tier="documented"><b>{obs.counts.documented}</b> <span>{t('fgTierDocumented')}</span></li>
          {obs.counts.inferred > 0 && <li data-tier="inferred"><b>{obs.counts.inferred}</b> <span>{t('supportIndirect')}</span></li>}
          {evidence === 'reconstruction' && <li data-tier="probable"><b>{obs.counts.probable}</b> <span>{t('fgTierProbable')}</span></li>}
          {evidence === 'reconstruction' && <li data-tier="hypothetical"><b>{obs.counts.hypothetical}</b> <span>{t('fgTierHypothetical')}</span></li>}
        </ul>
        {obs.counts.remembered + obs.counts.recorded > 0 && <p className="note" data-testid="figure-retained">{t('fgRetained').replace('{m}', String(obs.counts.remembered)).replace('{r}', String(obs.counts.recorded))}</p>}
        <p className="note fig-rel" data-testid="figure-reliability" data-level={obs.reliability}>{t('fgReliability')}: <strong>{t(`fgRel_${obs.reliability}` as Key)}</strong></p>
        {obs.counts.documented > 0 && <p className="note" data-testid="figure-attested-note">{t('fgAttestedNote')}</p>}
        {evidence === 'attested' && obs.counts.documented === 0 && <p className="note" data-testid="figure-attested-empty">{t('fgAttestedEmpty')}</p>}
        {obs.counts.individualOnly > 0 && <p className="note" data-testid="figure-individual-only">{t('fgIndividualNote').replace('{n}', String(obs.counts.individualOnly))}</p>}
        {obs.counts.withheld > 0 && <p className="note" data-testid="figure-withheld">{t('fgWithheld').replace('{n}', String(obs.counts.withheld))}</p>}
        {outside.length>0 && <details data-testid="figure-outside">
          <summary>{lang==='cs'?'Co víme jen o jiných lidech':'Evidence for others'} ({outside.length})</summary>
          <p className="note">{lang==='cs'?'Tyto zprávy známe od jiných lidí nebo skupin. Chybí podklad, že se dostaly i k vybranému člověku.':'We have reports from other people or groups. We lack evidence that the news reached this observer.'}</p>
          <ul>{outside.map(id=><li key={id}>{atlas.features.find(f=>f.id===id)?.modernName ?? id}</li>)}</ul>
        </details>}
        {depth && <details data-testid="geographic-depth">
          <summary>{t('depthTitle')}</summary>
          {diffusion && obs.year >= 1870 && <p className="note" data-testid="depth-region">
            <b>{list(obs.zone.areaIds)}</b> · {t('depthRegion')}
          </p>}
          <p>{t('scopeAwareness')} · {list(depth.names,7) || '—'}</p>
          <p>{t('depthMap')} · {list(depth.maps,7) || '—'}</p>
          <p>{t('depthPlaces')} · {depth.places.length}</p>
          <p>{t('depthDetail')} · {depth.details.length}</p>
          <p className="note">{t('depthLimit')}</p>
          {obs.horizon?.areas.map(a=><details key={a.id}>
            <summary>{aname(a.id)} · {t(a.tier==='probable'?'fgTierProbable':'fgTierHypothetical')}</summary>
            <p>{txt(a.reason,lang)}</p>
          </details>)}
        </details>}
        {depth && obs.year <= 1801 && <p className="note">{t('depthTransition')}</p>}
        {depth && diffusion && obs.year >= 1945 && obs.year < 1960 && <p className="note">{t('depthBreak')}</p>}
        {evidence === 'reconstruction' && (obs.epoch || obs.channels.length > 0) && <div data-testid="information">
          {obs.epoch && <p>{txt(obs.epoch.name,lang)}</p>}
          <p className="note">{t('fgInfoLimit')}</p>
          {obs.horizon && <p className="horizon-summary" data-testid="horizon-summary">{txt(obs.horizon.summary,lang)}</p>}
          {(obs.epoch || obs.channels.length > 0) && <>
            <label>{t('fgAccess')} <select data-testid="information-access" value={obs.access}
              onChange={e=>onAccess?.(e.target.value as typeof obs.access)}>
              <option value="baseline">{t('fgBaseline')}</option>
              <option value="restricted">{t('fgRestricted')}</option>
              <option value="connected">{t('fgConnected')}</option>
            </select></label>
            {obs.channels.map((c,i)=><div key={c.id ?? i}><p>{txt(c.name,lang)} → {list(c.targets)} · <b>{
              !informationTier(c,role,obs.access) ? t('fgContextOnly')
              : informationTier(c,role,obs.access) === 'probable' ? t('fgTierProbable') : t('fgTierHypothetical')}</b></p>
              {c.context && <details><summary>{t('traceWindow')} · {formatYear(c.from)} – {formatYear(c.to)}</summary>
                <p>{txt(c.context,lang)}</p>
                <p className="note">{t('traceEnd')}</p>
                {c.site && <p className="note">{formatPos(c.site)} · {c.site.radiusKm} km · {t('scopeApprox')}</p>}
                {c.evidenceYear != null && <p>{t('p6EvidenceDate')} · {formatYear(c.evidenceYear)}</p>}
                {c.refs.map(id => <p key={id}><a target="_blank" rel="noreferrer" href={settlement.bibliography[id].url}>{settlement.bibliography[id].title}</a></p>)}
              </details>}</div>)}
          </>}
          <details><summary>{t('reconBackground')}</summary>
            {sources.map(id=><p key={id}><a href={settlement.bibliography[id].url} target="_blank" rel="noreferrer">{settlement.bibliography[id].title}</a></p>)}
          </details>
        </div>}
        <details className="fig-details"><summary>{t('fgHowEstimated')}</summary>
          <p>{t('fgMethod')}</p>
          <p className="note" data-testid="figure-reach">{obs.positionBased ? t('fgPositionBased') : t('fgNoPosition')}{obs.positionBased && evidence === 'reconstruction' ? ' ' + t('fgReach').replace('{near}', String(roundReach(obs.reachKm))).replace('{region}', String(roundReach(hearsayKm(obs.reachKm, obs.role)))) : ''}</p>
          <ul>
            <li><b>{t('fgRingHome')}:</b> {list(obs.homeAreas)}</li>
            {evidence === 'reconstruction' && obs.bands.near.filter((a) => !obs.homeAreas.includes(a)).length > 0 && obs.positionBased && <li><b>{t('fgRingNear')}:</b> {list(obs.bands.near.filter((a) => !obs.homeAreas.includes(a)))}</li>}
            {evidence === 'reconstruction' && (obs.positionBased ? obs.bands.region.length > 0 : obs.adjacentAreas.length > 0) && <li><b>{obs.positionBased ? t('fgRingWider') : t('fgRingAdjacent')}:</b> {list(obs.positionBased ? obs.bands.region : obs.adjacentAreas)}</li>}
            {evidence === 'reconstruction' && obs.networks.length > 0 && <li><b>{t('fgRingNetwork')}:</b> {obs.networks.map((n) => txt(n.name, lang)).join('; ')}</li>}
            {forebears.length > 0 && <li data-testid="figure-lineage"><b>{t('fgLineage')}:</b> {forebears.map((f) => `${txt(f.zone.name, lang)} (${formatYear(f.from)} – ${formatYear(f.to)})`).join('; ')}</li>}
          </ul>
          <p className="note">{t('fgNotCitations')}</p>
          {obs.backgroundRefs.length > 0 && <details data-testid="figure-background"><summary>{t('reconBackground')} ({obs.backgroundRefs.length})</summary>
            <ul>{obs.backgroundRefs.map((id) => <li key={id}><cite>{atlas.sources.find((x) => x.id === id)?.title ?? id}</cite></li>)}</ul></details>}
        </details>
      </section>}
      {(result.ambiguous || others.length > 0) && !manualDoc && obs && <details className="fig-others fig-details" open={result.ambiguous} data-testid={result.ambiguous ? 'figure-ambiguous' : 'figure-others'}>
        <summary>{result.ambiguous ? t('fgAmbiguousTitle') : `${t('fgAlsoHere')} (${others.length})`}</summary>
        {result.ambiguous && <p className="note">{t('fgAmbiguous')}</p>}
        <ul>{[...(result.ambiguous ? [result.zone!] : []), ...others].slice(0, 5).map((z) => (
          <li key={z.id} data-testid={`figure-candidate-${z.id}`}><span>{txt(z.name, lang)}</span>{z.id === result.zone?.id ? <small>✓ {t('fgShown')}</small> : <button className="linkish" onClick={() => onPick(z.id)}>{t('fgShowThis')}</button>}</li>))}</ul>
      </details>}
      {reports.length > 0 && <details className="fig-details" data-testid="figure-reports"><summary>{t('fgReports')} ({result.reports.length})</summary>
        <p className="note">{t('fgReportsNote')}</p>
        <ul>{reports.map((m) => (
          <li key={m.perspectiveId} data-testid={`figure-report-${m.perspectiveId}`}>
            <span>{pname(m.perspectiveId)} <small>· {t(`cls_${m.best}` as Key)}</small></span>
            <button className="linkish" onClick={() => onFollow(m.perspectiveId)}>{t('fgFollow')}</button>
          </li>))}</ul></details>}
      {role !== 'commoner' && <>
        <h2>{t('fgScenarioTitle')}</h2>
        {result.scenarios.length === 0 ? <p className="note" data-testid="figure-no-scenario">{t('fgNoScenario')} {t('fgNoIndividual')}</p> : <ul>{result.scenarios.map((r) => <li key={r.id}><span>{r.title}</span><button className="linkish" onClick={() => onScenario(r.id)}>{t('fgOpenScenario')}</button></li>)}</ul>}
      </>}
    </aside>
  )
}
