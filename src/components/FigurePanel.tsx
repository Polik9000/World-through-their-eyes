import { useState } from 'react'
import type { Atlas } from '../lib/types'
import type { FigurePos, FigureResult, RoleId } from '../lib/figure'
import { formatPos } from '../lib/figure'
import type { Key, T } from '../i18n'
import { baseIdOf } from '../lib/coverage'

/** What the atlas can say about the figure's place, year and role. It never turns a gap in the evidence into ignorance. */
export default function FigurePanel({ t, atlas, pos, year, yearLabel, role, result, current, locked, lang, mode, onAuto, onFollow, onScenario, onRemove }: {
  t: T; atlas: Atlas; pos: FigurePos; year: number; yearLabel: string; role: RoleId; result: FigureResult; current: string; locked: string | null; lang: string; mode: string
  onAuto: () => void; onFollow: (id: string) => void; onScenario: (id: string) => void; onRemove: () => void
}) {
  // coverage variants such as `italy~coastal` are drawn shapes, never names; map them to their feature and drop anything unnamed
  const names = [...new Set(result.here.map((id) => atlas.features.find((f) => f.id === baseIdOf(id))?.modernName).filter((n): n is string => !!n))]
  // On phones the card starts collapsed to its header line so the map stays visible.
  const [open, setOpen] = useState(() => typeof window === 'undefined' || !window.matchMedia('(max-width: 899px)').matches)
  const local = result.matches.filter((m) => m.locality !== 'report' && m.type !== 'individual'), reports = result.matches.filter((m) => m.locality === 'report')
  const top = local[0]
  // Only these modes draw the chosen perspective's knowledge; in compare, journey and actual the map is not the figure's view.
  const observerView = mode === 'known' || mode === 'recon' || mode === 'transmission'
  const lockedMatch = locked ? local.find((m) => m.perspectiveId === locked) : undefined
  const shown = locked ? lockedMatch : top
  const pname = (id: string) => atlas.perspectives.find((p) => p.id === id)?.shortName ?? id
  return (
    <aside className={`figure-panel${open ? '' : ' collapsed'}`} role="region" aria-label={t('fgFigure')} data-testid="figure-panel">
      <header><strong>{names.length ? t('fgAtPlace').replace('{name}', names[0]).replace('{year}', yearLabel) : t('fgAt').replace('{pos}', formatPos(pos)).replace('{year}', yearLabel)}</strong><span className="fig-actions"><button className="linkish fig-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? t('figCollapse') : t('figExpand')}</button><button className="linkish" onClick={onRemove} data-testid="figure-remove">{t('fgRemove')}</button></span></header>
      <p className="note">{names.length ? t('fgHere').replace('{names}', names.slice(0, 4).join(', ')) : t('fgNoPlace')}</p>
      <div className="fig-status" data-testid="figure-status" data-status={locked ? 'locked' : result.status} data-view={observerView ? 'observer' : 'other'} role="status">
        {locked ? <>
          <p><strong>{t('fgLockedAs').replace('{name}', pname(locked))}</strong></p>
          <p className={lockedMatch ? 'note' : 'unavailable'} data-testid="figure-locked-local">{(lockedMatch ? t('fgLockedLocal') : t('fgLockedNotLocal')).replace('{name}', pname(locked)).replace('{year}', yearLabel)}</p>
          {result.follow && result.follow !== locked && <p className="note">{t('fgAutoWould').replace('{name}', pname(result.follow))}</p>}
          <p className="note"><button className="linkish" data-testid="figure-auto" onClick={onAuto}>{t('fgAuto')}</button></p>
        </> : result.status === 'none'
          ? <p className="unavailable">{t('fgNone').replace('{year}', yearLabel)}{observerView && <> {t('fgStale').replace('{name}', pname(current))}</>}</p>
          : <p><strong>{(result.status === 'local' ? t('fgLocHome') : t('fgLocSphere')).replace('{name}', pname(result.follow!))}</strong></p>}
        {shown?.basis && <p className="note">{t('fgBasis').replace('{basis}', lang === 'cs' ? shown.basis.cs : shown.basis.en)}</p>}
        {result.ambiguous && !locked && <p className="note" data-testid="figure-ambiguous">{t('fgAmbiguous')}</p>}
        {!observerView && <p className="note" data-testid="figure-mode-note">{t('fgNoteMode').replace('{name}', pname(current))}</p>}
      </div>
      <h4>{t('fgMatchesTitle')}</h4>
      {local.length === 0 ? <p className="unavailable" data-testid="figure-none">{t('fgNoEvidence').replace('{year}', yearLabel)}</p> : (
        <ul>{local.slice(0, 6).map((m) => (
          <li key={m.perspectiveId} data-testid={`figure-match-${m.perspectiveId}`}>
            <span>{pname(m.perspectiveId)} <small>· {t(m.locality === 'home' ? 'fgLocalTag' : 'fgSphereTag')}</small></span>
            {m.perspectiveId === current ? <small>✓ {t('fgFollowing')}</small> : <button className="linkish" onClick={() => onFollow(m.perspectiveId)}>{t('fgFollow')}</button>}
          </li>))}</ul>)}
      {reports.length > 0 && <>
        <h4>{t('fgReports')}</h4>
        <ul>{reports.slice(0, 4).map((m) => (
          <li key={m.perspectiveId} data-testid={`figure-report-${m.perspectiveId}`}>
            <span>{pname(m.perspectiveId)} <small>· {t(`cls_${m.best}` as Key)} · {t('fgReportTag')}</small></span>
            {m.perspectiveId === current ? <small>✓ {t('fgFollowing')}</small> : <button className="linkish" onClick={() => onFollow(m.perspectiveId)}>{t('fgFollow')}</button>}
          </li>))}</ul></>}
      {result.collectiveOnly && local.length > 0 && <p className="note">{t('fgCollective')}</p>}
      {role !== 'commoner' && <>
        <h4>{t('fgScenarioTitle')}</h4>
        {result.scenarios.length === 0 ? <p className="note" data-testid="figure-no-scenario">{t('fgNoScenario')} {t('fgNoIndividual')}</p> : <ul>{result.scenarios.map((r) => <li key={r.id}><span>{r.title}</span><button className="linkish" onClick={() => onScenario(r.id)}>{t('fgOpenScenario')}</button></li>)}</ul>}
      </>}
    </aside>
  )
}
