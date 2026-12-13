import type { Atlas } from '../lib/types'
import type { FigurePos, FigureResult, RoleId } from '../lib/figure'
import { formatPos } from '../lib/figure'
import type { Key, T } from '../i18n'

/** What the atlas can say about the figure's place, year and role. It never turns a gap in the evidence into ignorance. */
export default function FigurePanel({ t, atlas, pos, year, yearLabel, role, result, current, onFollow, onScenario, onRemove }: {
  t: T; atlas: Atlas; pos: FigurePos; year: number; yearLabel: string; role: RoleId; result: FigureResult; current: string
  onFollow: (id: string) => void; onScenario: (id: string) => void; onRemove: () => void
}) {
  const names = result.here.map((id) => atlas.features.find((f) => f.id === id)?.modernName ?? id)
  const pname = (id: string) => atlas.perspectives.find((p) => p.id === id)?.shortName ?? id
  return (
    <aside className="figure-panel" role="region" aria-label={t('fgFigure')} data-testid="figure-panel">
      <header><strong>{t('fgAt').replace('{pos}', formatPos(pos)).replace('{year}', yearLabel)}</strong><button className="linkish" onClick={onRemove} data-testid="figure-remove">{t('fgRemove')}</button></header>
      <p className="note">{names.length ? t('fgHere').replace('{names}', names.slice(0, 4).join(', ')) : t('fgNoPlace')}</p>
      <h4>{t('fgMatchesTitle')}</h4>
      {result.matches.length === 0 ? <p className="unavailable" role="status" data-testid="figure-none">{t('fgNoEvidence').replace('{year}', yearLabel)}</p> : (
        <ul>{result.matches.slice(0, 6).map((m) => (
          <li key={m.perspectiveId} data-testid={`figure-match-${m.perspectiveId}`}>
            <span>{pname(m.perspectiveId)} <small>· {t(`cls_${m.best}` as Key)}</small></span>
            {m.perspectiveId === current ? <small>✓ {t('fgFollowing')}</small> : <button className="linkish" onClick={() => onFollow(m.perspectiveId)}>{t('fgFollow')}</button>}
          </li>))}</ul>)}
      {result.collectiveOnly && result.matches.length > 0 && <p className="note">{t('fgCollective')}</p>}
      {role !== 'commoner' && <>
        <h4>{t('fgScenarioTitle')}</h4>
        {result.scenarios.length === 0 ? <p className="note" data-testid="figure-no-scenario">{t('fgNoScenario')}</p> : <ul>{result.scenarios.map((r) => <li key={r.id}><span>{r.title}</span><button className="linkish" onClick={() => onScenario(r.id)}>{t('fgOpenScenario')}</button></li>)}</ul>}
      </>}
    </aside>
  )
}
