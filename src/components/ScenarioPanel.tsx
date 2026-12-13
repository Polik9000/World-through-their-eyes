// Through Your Eyes 2.0: researched role scenarios. A modal in the same pattern as the persona prototype; the presentation is split into
// ScenarioCard / ScenarioMap / this shell so a later visual design can reorganise it without touching the evidence model.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Atlas, ScenarioFile } from '../lib/types'
import { loadScenarios } from '../lib/data'
import { buildIndex } from '../lib/resolve'
import { buildPersona } from '../lib/persona'
import { compareScenarios, compareWithIndividual, defaultQuery, resolveScenario, type ScenarioResult } from '../lib/scenario'
import { decodeScenarioSide, encodeScenarioSide, type ScenarioSideState } from '../lib/urlstate'
import { formatYear, isValidYear } from '../lib/years'
import type { Key, T } from '../i18n'
import ScenarioCard from './ScenarioCard'

type TSide = Extract<ScenarioSideState, { kind: 't' }>
const sideFor = (file: ScenarioFile, id: string, year?: number): TSide => { const q = defaultQuery(file.templates.find((x) => x.id === id) ?? file.templates[0], year); return { kind: 't', templateId: q.templateId, year: q.year, literacy: q.literacy, networks: null, travel: [] } }

function Comparison({ t, a, b, cmp }: { t: T; a: ScenarioResult; b: ScenarioResult; cmp: ReturnType<typeof compareScenarios> }) {
  const rowName = (names: string[]) => (names.length ? names.map((n) => n.replace(/ \(.*$/, '')).join(', ') : '—')
  const same = cmp.namedInBoth.length > 0 && cmp.namedInBoth.length === cmp.differentEvidence.length && cmp.namedInBoth.every((n) => cmp.differentEvidence.includes(n))
  if (!cmp.comparable) return <div className="persona-cmp" data-testid="scenario-cmp-unavailable"><h3>{t('peDiff')}</h3><p role="status"><b>{t('peNotComparable')}</b> {cmp.reason}</p></div>
  return (
    <div className="persona-cmp" data-testid="scenario-cmp"><h3>{t('peDiff')}</h3>
      <p className="note">{t('scCmpNote')}</p>
      <p data-testid="scenario-cmp-period" data-period={cmp.period.kind}><b>{t(cmp.period.kind === 'same_period' ? 'scCmpSamePeriod' : 'scCmpCrossPeriod')}</b> {t('scCmpYears').replace('{a}', String(cmp.period.yearA)).replace('{b}', String(cmp.period.yearB))} {cmp.possibleCauses.map((c) => t(`scCmpCause_${c}` as Key)).join(' · ')}</p>
      {same
        ? <p><b>{t('scCmpBothDifferent')}:</b> {rowName(cmp.namedInBoth)}</p>
        : <><p><b>{t('scCmpBoth')}:</b> {rowName(cmp.namedInBoth)}</p><p><b>{t('scCmpDifferent')}:</b> {rowName(cmp.differentEvidence)}</p></>}
      <p><b>{t('scCmpOnlyA')} ({a.template?.title}):</b> {rowName(cmp.onlyA)}</p>
      <p><b>{t('scCmpOnlyB')} ({b.template?.title}):</b> {rowName(cmp.onlyB)}</p>
      <table className="sc-table"><caption>{t('scCmpTable')}</caption>
        <thead><tr><th scope="col">{t('scPlace')}</th><th scope="col">A</th><th scope="col">B</th></tr></thead>
        <tbody>{cmp.rows.map((r) => <tr key={r.featureId} data-relation={r.relation}><th scope="row">{r.name.replace(/ \(.*$/, '')}</th><td>{r.a.length ? r.a.map((c) => t(`scCat_${c}` as Key)).join(', ') : '—'}</td><td>{r.b.length ? r.b.map((c) => t(`scCat_${c}` as Key)).join(', ') : '—'}</td></tr>)}</tbody></table>
    </div>)
}

export default function ScenarioPanel({ t, atlas, land, scenario, scenarioB, onChange, onClose }: { t: T; atlas: Atlas; land: GeoJSON.Feature | null; scenario: string; scenarioB: string | null; onChange: (a: string, b: string | null) => void; onClose: () => void }) {
  const [file, setFile] = useState<ScenarioFile | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { loadScenarios().then(setFile).catch((e) => setErr(String(e))) }, [])
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [file])
  const index = useMemo(() => buildIndex(atlas), [atlas])
  const individuals = atlas.perspectives.filter((p) => p.type === 'individual')
  if (err) return <div className="modal" role="dialog" aria-modal="true" aria-label={t('scTitle')}><div className="modal-body"><header><h2>{t('scTitle')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header><p role="alert">{t('loadError')} {err}</p></div></div>
  if (!file) return <div className="modal" role="dialog" aria-modal="true" aria-label={t('scTitle')}><div className="modal-body"><p role="status">{t('loading')}</p></div></div>
  const sa = decodeScenarioSide(scenario) ?? sideFor(file, file.templates[0].id)
  const sb = decodeScenarioSide(scenarioB)
  const A = sa.kind === 't' ? sa : sideFor(file, file.templates[0].id, sa.year)
  const setA = (s: ScenarioSideState) => onChange(encodeScenarioSide(s), scenarioB)
  const setB = (s: ScenarioSideState | null) => onChange(scenario, s ? encodeScenarioSide(s) : null)
  const resA = resolveScenario(file, atlas, { templateId: A.templateId, year: A.year, literacy: A.literacy, networks: A.networks, hypotheticalTravel: A.travel })
  const resB = sb?.kind === 't' ? resolveScenario(file, atlas, { templateId: sb.templateId, year: sb.year, literacy: sb.literacy, networks: sb.networks, hypotheticalTravel: sb.travel }) : null
  const tplA = file.templates.find(x => x.id === A.templateId)
  const tplB = sb?.kind === 't' ? file.templates.find(x => x.id === sb.templateId) : undefined
  const sharedStart = tplA && tplB ? Math.max(tplA.validFrom,tplA.evidenceFrom,tplB.validFrom,tplB.evidenceFrom) : Infinity
  const sharedEnd = tplA && tplB ? Math.min(tplA.validTo,tplB.validTo) : -Infinity
  const sharedYear = sharedStart <= sharedEnd && sb?.kind === 't' ? Math.max(sharedStart,Math.min(sharedEnd,Math.max(A.year,sb.year))) : null
  const persB = sb?.kind === 'p' ? buildPersona(index, { perspectiveId: sb.perspectiveId, year: sb.year, includeCommunity: false }) : null
  const persName = sb?.kind === 'p' ? atlas.perspectives.find((p) => p.id === sb.perspectiveId)?.shortName ?? sb.perspectiveId : ''
  const nm = (id: string) => atlas.features.find((f) => f.id === id)?.modernName.replace(/ \(.*$/, '') ?? id
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('scTitle')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}>
      <div className="modal-body wide" data-testid="scenario-panel">
        <header><h2>{t('scTitle')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
        <p className="note">{t('scIntro')}</p>
        <div className="sc-suggest" role="group" aria-label={t('scSuggested')}>
          <b>{t('scSuggested')}:</b>{' '}
          {file.suggestedComparisons.map((c) => (
            <button key={c.id} title={c.why} data-testid={`sc-suggest-${c.id}`} onClick={() => {
              const side = (x: typeof c.a): ScenarioSideState => (x.templateId ? sideFor(file, x.templateId, x.year) : { kind: 'p', perspectiveId: x.perspectiveId!, year: x.year })
              onChange(encodeScenarioSide(side(c.a)), encodeScenarioSide(side(c.b)))
            }}>{c.title}</button>))}
        </div>
        <div className={`persona-grid${sb ? ' two' : ''}`}>
          <ScenarioCard t={t} atlas={atlas} file={file} land={land} side={A} onChange={setA} label={t('scA')} testId="sc-a" />
          {sb?.kind === 't' && <ScenarioCard t={t} atlas={atlas} file={file} land={land} side={sb} onChange={setB} label={t('scB')} testId="sc-b" />}
          {sb?.kind === 'p' && persB && (
            <section className="persona-card" aria-label={t('scB')} data-testid="sc-b">
              <h3>{t('scB')}</h3>
              <div className="toolbar">
                <label>{t('scIndividual')} <select value={sb.perspectiveId} onChange={(e) => setB({ ...sb, perspectiveId: e.target.value })} data-testid="sc-b-individual">{individuals.map((p) => <option key={p.id} value={p.id}>{p.shortName}</option>)}</select></label>
                <label>{t('peYear')} <input type="number" value={sb.year} onChange={(e) => { const y = parseInt(e.target.value, 10); if (isValidYear(y)) setB({ ...sb, year: y }) }} /></label>
              </div>
              <p className="note">{t('scIndividualNote')}</p>
              {!persB.available ? <p className="unavailable" role="status"><b>{t('scUnsupported')}</b> {persB.detail}</p> : (
                <div className="persona-cat cat-individual"><h4>{t('peCat_individual')} <small>({persB.categories.find((c) => c.category === 'individual')!.items.length})</small></h4>
                  <ul>{persB.categories.find((c) => c.category === 'individual')!.items.map((i) => <li key={i.featureId}>{i.name} <small>· {i.cls} · {i.citationCount} {t('peCitations')} · <span className={`vbadge v-${i.verification}`}>{i.verification === 'unreviewed' ? t('peUnreviewed') : i.verification === 'expert_reviewed' ? t('peExpert') : t('peAiChecked')}</span></small></li>)}</ul></div>)}
            </section>)}
        </div>
        <p>
          {!sb ? <>
            <button onClick={() => setB(sideFor(file, file.templates.find((x) => x.id !== A.templateId)!.id, A.year))} data-testid="sc-add-b">{t('scCompareRole')}</button>{' '}
            <button onClick={() => setB({ kind: 'p', perspectiveId: individuals[0].id, year: individuals[0].existsFrom })} data-testid="sc-add-individual">{t('scCompareIndividual')}</button></>
            : <button onClick={() => setB(null)}>{t('peStopCompare')}</button>}
        </p>
        {sb?.kind === 't' && sharedYear !== null && (A.year !== sharedYear || sb.year !== sharedYear) && <p className="sc-align"><button data-testid="sc-common-year" onClick={() => onChange(encodeScenarioSide({...A,year:sharedYear}),encodeScenarioSide({...sb,year:sharedYear}))}>{document.documentElement.lang === 'cs' ? 'Porovnat ve společném roce' : 'Compare in a shared year'}: {formatYear(sharedYear)}</button></p>}
        {resB && <Comparison t={t} a={resA} b={resB} cmp={compareScenarios(resA, resB)} />}
        {sb?.kind === 'p' && persB && (() => { const c = compareWithIndividual(resA, persB); return !c.comparable
          ? <div className="persona-cmp" data-testid="scenario-cmp-unavailable"><h3>{t('peDiff')}</h3><p role="status"><b>{t('peNotComparable')}</b> {c.reason}</p></div>
          : <div className="persona-cmp" data-testid="scenario-cmp"><h3>{t('peDiff')}: {resA.template?.title} / {persName}</h3><p className="note">{t('scCmpIndNote')}</p>
              <p data-testid="scenario-cmp-period" data-period={c.period.kind}><b>{t(c.period.kind === 'same_period' ? 'scCmpSamePeriod' : 'scCmpCrossPeriod')}</b> {t('scCmpYears').replace('{a}', String(c.period.yearA)).replace('{b}', String(c.period.yearB))} {c.possibleCauses.map((x) => t(`scCmpCause_${x}` as Key)).join(' · ')}</p>
              <table className="sc-table"><thead><tr><th scope="col">{t('scPlace')}</th><th scope="col">A</th><th scope="col">B ({persName})</th></tr></thead>
                <tbody>{c.rows.map((r) => <tr key={r.featureId} data-relation={r.relation}><th scope="row">{nm(r.featureId)}</th><td>{r.scenario.length ? r.scenario.map((x) => t(`scCat_${x}` as Key)).join(', ') : '—'}</td><td>{r.individualVerification ? t('peCat_individual') : '—'}</td></tr>)}</tbody></table></div> })()}
        <h3>{t('scUnsupportedRoles')}</h3>
        <p className="note">{t('scUnsupportedRolesNote')}</p>
        <ul className="sc-unsupported" data-testid="sc-unsupported-roles">
          {file.unsupportedRoles.map((u) => <li key={u.id} data-role={u.id}><details><summary><b>{u.label}</b> <small className="note">({u.region}, {u.period})</small></summary><p>{u.reason}</p><p className="note"><b>{t('scWouldNeed')}:</b> {u.needs}</p></details></li>)}
        </ul>
        <p className="note">{t('scLimits')}</p>
      </div>
    </div>
  )
}
export { formatYear }
