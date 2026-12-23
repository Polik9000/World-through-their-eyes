// Knowledge transmission explorer: pick a chain, step through its stages, inspect each stage's evidence.
// Each stage keeps its own certainty class; nothing here averages or promotes a class.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Atlas, ChainCertainty, KnowledgeChainFile } from '../lib/types'
import { loadChains } from '../lib/data'
import { CERTAINTY_ORDER, certaintyCounts, clampStage, documentedThrough } from '../lib/chain'
import { formatYear } from '../lib/years'
import type { Key, T } from '../i18n'

const yr = (a?: number | null, b?: number | null) => (a == null && b == null ? null : a != null && b != null && a !== b ? `${formatYear(a)} – ${formatYear(b)}` : formatYear((a ?? b) as number))

export default function ChainPanel({ t, atlas, chain, stage, onChange, onShowFeature, onClose }: { t: T; atlas: Atlas; chain: string; stage: number; onChange: (chain: string, stage: number) => void; onShowFeature: (featureId: string) => void; onClose: () => void }) {
  const [file, setFile] = useState<KnowledgeChainFile | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { loadChains().then(setFile).catch((e) => setErr(String(e))) }, [])
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [file])
  const sources = useMemo(() => new Map(atlas.sources.map((s) => [s.id, s])), [atlas])
  const claims = useMemo(() => new Map(atlas.claims.map((c) => [c.id, c])), [atlas])
  const features = useMemo(() => new Map(atlas.features.map((f) => [f.id, f])), [atlas])
  const shell = (body: React.ReactNode) => <div className="modal" role="dialog" aria-modal="true" aria-label={t('kcTitle')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}><div className="modal-body wide" data-testid="chain-panel"><header><h2>{t('kcTitle')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>{body}</div></div>
  if (err) return shell(<p role="alert">{t('loadError')} {err}</p>)
  if (!file) return shell(<p role="status">{t('loading')}</p>)
  const ch = file.chains.find((c) => c.id === chain)
  if (!ch) return shell(<><p role="alert" data-testid="chain-missing">{t('kcMissing')}</p><div className="sc-suggest">{file.chains.map((c) => <button key={c.id} onClick={() => onChange(c.id, 0)}>{c.title}</button>)}</div></>)
  const idx = clampStage(ch, stage)
  const st = ch.stages[idx]
  const counts = certaintyCounts(ch)
  const cl = (c: ChainCertainty) => t(`kcC_${c}` as Key)
  return shell(
    <>
      <p className="note">{t('kcIntro')}</p>
      <div className="sc-suggest" role="group" aria-label={t('kcChains')}>
        {file.chains.map((c) => <button key={c.id} aria-pressed={c.id === ch.id} className={c.id === ch.id ? 'on' : ''} onClick={() => onChange(c.id, 0)} data-chain={c.id}>{c.title}</button>)}
      </div>
      <section aria-label={ch.title}>
        <h3>{ch.title}</h3>
        <details><summary>{t('p6HistoricalContext')}</summary><p>{ch.summary}</p></details>
        <p className="note" data-testid="chain-counts">{CERTAINTY_ORDER.filter((c) => counts[c]).map((c) => `${counts[c]} × ${cl(c)}`).join(' · ')}</p>
        <ol className="kc-flow" aria-label={t('kcStages')}>
          {ch.stages.map((s, i) => (
            <li key={s.id} className={`kc-node kc-${s.certainty}${i === idx ? ' on' : ''}`}>
              <button onClick={() => onChange(ch.id, i)} aria-current={i === idx ? 'step' : undefined} data-stage={i}>
                <span className="kc-n">{i + 1} · {t(`kcM_${s.medium}` as Key)}</span><span className="kc-lab">{s.from.name} → {s.to.name}</span><span className="kc-badge">{cl(s.certainty)}</span>
              </button>
            </li>))}
        </ol>
        <article className={`kc-stage kc-${st.certainty}`} data-testid="chain-stage" data-certainty={st.certainty} aria-live="polite">
          <h4>{t('kcStage')} {idx + 1} / {ch.stages.length}: <span>{st.from.name}</span> → <span>{st.to.name}</span></h4>
          <p><span className={`kc-badge kc-${st.certainty}`}>{cl(st.certainty)}</span> <span className="note">{t(`kcCdesc_${st.certainty}` as Key)}</span></p>
          {st.certainty !== 'documented' && documentedThrough(ch, Math.max(0, idx - 1)) && idx > 0 && <p className="note">{t('kcDocumentedBefore')}</p>}
          <dl className="kc-dl">
            <dt>{t('kcMedium')}</dt><dd>{t(`kcM_${st.medium}` as Key)}</dd>
            {yr(st.yearFrom, st.yearTo) && <><dt>{t('kcWhen')}</dt><dd>{yr(st.yearFrom, st.yearTo)}</dd></>}
            {st.placeName && <><dt>{t('kcWhere')}</dt><dd>{st.placeName}{st.featureId && features.get(st.featureId) && <> <button className="linklike" onClick={() => onShowFeature(st.featureId!)}>{t('kcShowAtlas')}</button></>}</dd></>}
            <dt>{t('kcCarries')}</dt><dd>{st.carries}</dd>
          </dl>
          <h5>{t('kcEvidence')}</h5>
          {st.evidence.length ? <ul>{st.evidence.map((e, i) => <li key={i}><b>{sources.get(e.sourceId)?.title ?? e.sourceId}</b> — {e.locator}</li>)}</ul> : <p className="note" data-testid="chain-no-evidence">{t('kcNoEvidence')}</p>}
          {!!st.claimIds?.length && <><h5>{t('kcClaims')}</h5><ul>{st.claimIds.map((id) => { const c = claims.get(id); return <li key={id}>{c ? `${features.get(c.featureId)?.modernName ?? c.featureId} · ${t(`cver_${c.verification?.level ?? 'unreviewed'}` as Key)}` : id}</li> })}</ul></>}
          <h5>{t('kcLimits')}</h5>
          <p>{st.limits}</p>
        </article>
        <div className="kc-nav">
          <button disabled={idx === 0} onClick={() => onChange(ch.id, idx - 1)} data-testid="chain-prev">← {t('kcPrev')}</button>
          <button disabled={idx === ch.stages.length - 1} onClick={() => onChange(ch.id, idx + 1)} data-testid="chain-next">{t('kcNext')} →</button>
        </div>
      </section>
      <details className="sc-context"><summary>{t('kcClasses')}</summary><dl className="kc-dl">{CERTAINTY_ORDER.map((c) => <><dt key={c}>{cl(c)}</dt><dd key={c + 'd'}>{file.certaintyClasses[c]}</dd></>)}</dl></details>
      <p className="note">{t('kcLimitsNote')}</p>
    </>)
}
