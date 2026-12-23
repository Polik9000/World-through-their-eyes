// One scenario (a researched role template or, for comparison only, a documented individual) with its controls and evidence.
import { useMemo, useState } from 'react'
import type { Atlas, ScenarioFile, Source } from '../lib/types'
import { activeNetworks, resolveScenario, SCENARIO_CATEGORIES, type ResolvedItem, type ScenarioResult } from '../lib/scenario'
import { formatYear, isValidYear } from '../lib/years'
import type { ScenarioSideState } from '../lib/urlstate'
import { clsKey } from '../lib/messages'
import type { Key, T } from '../i18n'
import ScenarioMap from './ScenarioMap'

export const sourceLabel = (s: Source | undefined, id: string) => (s ? `${s.author.replace(/ \(.*$/, '')}, ${s.title.replace(/\s*\(.*$/, '')}` : id)
const sourceUrl = (s?: Source) => s?.access?.urls?.[0] ?? s?.url

export function ItemView({ t, atlas, item }: { t: T; atlas: Atlas; item: ResolvedItem }) {
  const src = (id: string) => atlas.sources.find((s) => s.id === id)
  const vk = item.verification === 'unreviewed' ? 'peUnreviewed' : item.verification === 'expert_reviewed' ? 'peExpert' : 'peAiChecked'
  const evidential = item.category !== 'uncertain_assumption' && item.category !== 'insufficient_evidence' && item.category !== 'user_hypothetical'
  return (
    <li className={`sc-item cat-${item.category}`} data-item={item.id} data-category={item.category}>
      <p>{item.statement}</p>
      <p className="note">
        {item.basis !== 'none' && <span className="badge" data-basis={item.basis}>{t(`scBasis_${item.basis}` as Key)}</span>}{' '}
        {evidential && <span className={`vbadge v-${item.verification}`}>{t(vk as Key)}</span>}{' '}
        {item.knowledgeType && <span className="badge">{t(clsKey(item.knowledgeType))}{item.retrospective ? ` · ${t('scRetro')}` : ''}</span>}
      </p>
      {item.citations.length > 0 && <p className="note sc-cites">{item.citations.map((c, i) => { const s = src(c.sourceId), u = sourceUrl(s); return <span key={i}>{i > 0 && '; '}{u ? <a href={u} target="_blank" rel="noreferrer">{sourceLabel(s, c.sourceId)}</a> : sourceLabel(s, c.sourceId)}, {c.locator}</span> })}</p>}
      {item.note && <p className="note">{item.note}</p>}
    </li>
  )
}

export default function ScenarioCard({ t, atlas, file, land, side, onChange, label, testId }: { t: T; atlas: Atlas; file: ScenarioFile; land: GeoJSON.Feature | null; side: Extract<ScenarioSideState, { kind: 't' }>; onChange: (s: ScenarioSideState) => void; label: string; testId: string }) {
  const [selected, setSelected] = useState<string | null>(null)
  const tpl = file.templates.find((x) => x.id === side.templateId)
  const query = useMemo(() => ({ templateId: side.templateId, year: side.year, literacy: side.literacy, networks: side.networks, hypotheticalTravel: side.travel }), [side])
  const r: ScenarioResult = useMemo(() => resolveScenario(file, atlas, query), [file, atlas, query])
  const nets = tpl ? activeNetworks(tpl, query) : []
  const fname = (id: string) => atlas.features.find((f) => f.id === id)?.modernName ?? id
  const shown = selected ? r.items.filter((i) => i.featureId === selected) : r.items
  const lead = shown.find(i => i.category !== 'uncertain_assumption' && i.category !== 'insufficient_evidence' && i.category !== 'user_hypothetical') ?? shown[0]
  const setTemplate = (id: string) => { const n = file.templates.find((x) => x.id === id)!; onChange({ kind: 't', templateId: id, year: side.year, literacy: n.inputs.literacy.supported.includes(side.literacy) ? side.literacy : n.inputs.literacy.supported.includes('unspecified') ? 'unspecified' : n.inputs.literacy.supported[0], networks: null, travel: [] }); setSelected(null) }
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  return (
    <section className="persona-card scenario-card" aria-label={label} data-testid={testId}>
      <h3>{label}</h3>
      <div className="toolbar">
        <label>{t('scRole')} <select value={side.templateId} onChange={(e) => setTemplate(e.target.value)} data-testid={`${testId}-template`}>{file.templates.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}{!tpl && <option value={side.templateId}>{side.templateId}</option>}</select></label>
        <label>{t('peYear')} <input type="number" value={side.year} data-testid={`${testId}-year`} onChange={(e) => { const y = parseInt(e.target.value, 10); if (isValidYear(y)) onChange({ ...side, year: y }) }} /></label>
        {tpl && <label>{t('scLiteracy')} <select value={side.literacy} onChange={(e) => onChange({ ...side, literacy: e.target.value as typeof side.literacy })}>{tpl.inputs.literacy.supported.map((l) => <option key={l} value={l}>{t(`scLit_${l}` as Key)}</option>)}</select></label>}
      </div>
      {tpl && <p className="note"><b>{tpl.title}</b>: {tpl.summary}</p>}
      {tpl && <p className="note">{t('scWindow').replace('{a}', formatYear(tpl.validFrom)).replace('{b}', formatYear(tpl.validTo))} {tpl.region.label}. {tpl.culture}.</p>}
      {r.available && lead && <blockquote className="first-evidence"><small>{t(`scCat_${lead.category}` as Key)}</small><p>{lead.statement}</p>{lead.featureId && <button className="linkish" onClick={() => setSelected(lead.featureId!)}>{fname(lead.featureId)} ↗</button>}</blockquote>}
      <details className="sc-tuning" open={undefined}><summary>{t('scNetworks')} · {t('scTravel')}</summary><div className="sc-controls">
      {tpl && tpl.inputs.networks.length > 0 && (
        <fieldset className="sc-fieldset"><legend>{t('scNetworks')}</legend>
          {tpl.inputs.networks.map((n) => (
            <label key={n.id} className="chk" title={n.note}><input type="checkbox" checked={nets.includes(n.id)} onChange={() => onChange({ ...side, networks: toggle(nets, n.id) })} data-network={n.id} /> {n.label}<small className="note"> — {n.note}</small></label>))}
        </fieldset>)}
      {tpl && tpl.inputs.hypotheticalTravel.length > 0 && (
        <fieldset className="sc-fieldset"><legend>{t('scTravel')}</legend>
          <p className="note">{t('scTravelNote')}</p>
          {tpl.inputs.hypotheticalTravel.map((h) => <label key={h.featureId} className="chk" title={h.note}><input type="checkbox" checked={side.travel.includes(h.featureId)} onChange={() => onChange({ ...side, travel: toggle(side.travel, h.featureId) })} data-travel={h.featureId} /> {fname(h.featureId)}</label>)}
        </fieldset>)}
      </div></details>
      {!r.available ? (
        <div className="unavailable" role="status" data-testid={`${testId}-unavailable`}><p><b>{t('scUnsupported')}</b> {r.detail}</p>{tpl && <button onClick={() => onChange({...side,year:tpl.defaultYear ?? Math.max(tpl.evidenceFrom,tpl.validFrom)})}>{t('jumpTo')} {tpl.defaultYear ?? Math.max(tpl.evidenceFrom,tpl.validFrom)}</button>}</div>
      ) : (
        <>
          <p className="note" data-testid={`${testId}-summary`}>{t('scSummary').replace('{n}', String(r.items.length)).replace('{y}', formatYear(side.year))} {t('scWeakest')}: <span className={`vbadge v-${r.verification}`}>{r.verification === 'unreviewed' ? t('peUnreviewed') : r.verification === 'expert_reviewed' ? t('peExpert') : t('peAiChecked')}</span></p>
          {r.rejectedTravel.map((x) => <p key={x.featureId} className="note warn" role="status">{x.reason}</p>)}
          <ScenarioMap t={t} atlas={atlas} land={land} rows={r.features} selected={selected} onSelect={setSelected} label={`${t('scMapLabel')}: ${tpl!.title}, ${formatYear(side.year)}`} />
          {selected && <p className="note"><button className="linkish" onClick={() => setSelected(null)}>{t('scShowAll')}</button> {t('scFilteredTo')} {fname(selected)}.</p>}
          <div className="persona-cats">
            {SCENARIO_CATEGORIES.map((cat) => {
              const its = shown.filter((i) => i.category === cat)
              if (!its.length && !['named_individual', 'comparable_individuals', 'information_access'].includes(cat)) return null
              return (
                <div key={cat} className={`persona-cat sc-cat cat-${cat}${its.length ? '' : ' empty'}`} data-cat={cat}>
                  <h4><span className="pcat-mark" aria-hidden="true" />{t(`scCat_${cat}` as Key)} <small>({its.length})</small></h4>
                  <p className="note">{t(`scCatHint_${cat}` as Key)}</p>
                  {its.length ? <ul>{its.map((i) => <ItemView key={i.id} t={t} atlas={atlas} item={i} />)}</ul> : <p className="note">{t('scNoneInCat')}</p>}
                </div>)
            })}
          </div>
          {r.withheld.length > 0 && (
            <details className="sc-withheld" data-testid={`${testId}-withheld`}><summary>{t('scWithheld').replace('{n}', String(r.withheld.length))}</summary>
              <p className="note">{t('scWithheldNote')}</p>
              <ul>{r.withheld.map((w) => <li key={w.itemId}><span>{w.statement}</span> <small className="note">— {w.why}</small></li>)}</ul></details>)}
          {r.assumptions.length > 0 && <details open><summary>{t('scAssumptions')}</summary><ul>{r.assumptions.map((a) => <li key={a.id}>{a.text} <small className="note">({t(`asm_${a.status}` as Key)})</small></li>)}</ul></details>}
          <details><summary>{t('scContext')}</summary>
            {tpl!.institutions.length > 0 && <><h5>{t('scInstitutions')}</h5><ul>{tpl!.institutions.map((i) => <li key={i.id}><b>{i.label}.</b> {i.note}</li>)}</ul></>}
            <h5>{t('scMobility')}</h5><ul>{tpl!.mobilityEvidence.length ? tpl!.mobilityEvidence.map((m, i) => <li key={i}>{m.text}</li>) : <li>{t('scNoneRecorded')}</li>}</ul>
            <h5>{t('scEducation')}</h5><ul>{tpl!.educationEvidence.length ? tpl!.educationEvidence.map((m, i) => <li key={i}>{m.text}</li>) : <li>{t('scNoneRecorded')}</li>}</ul>
            <h5>{t('scDateNote')}</h5><p>{tpl!.dateNote}</p>
            <h5>{t('scUnsupportedHere')}</h5><ul>{tpl!.unsupportedConditions.map((u, i) => <li key={i}><b>{u.condition}:</b> {u.reason}</li>)}{Object.entries(tpl!.inputs.literacy.unsupported).map(([k, v]) => <li key={k}><b>{t(`scLit_${k}` as Key)}:</b> {v}</li>)}</ul>
          </details>
        </>)}
    </section>
  )
}
