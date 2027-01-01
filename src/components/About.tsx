import { useEffect, useRef } from 'react'
import type { Atlas } from '../lib/types'
import type { Key, T } from '../i18n'
import { atlasStats } from '../lib/stats'
import { msg } from '../lib/messages'
import knowledgeSources from '../../data/knowledge/sources.json'

const POINTS = ['abColour', 'abFog', 'abHatch', 'abOutlines', 'abShape', 'abVerif', 'abRecon', 'abIndiv'] as const

export default function About({ t, atlas, onClose }: { t: T; atlas: Atlas; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [])
  const c = atlas.meta.counts, st = atlasStats(atlas)
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('about')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}>
      <div className="modal-body">
        <header><h2>{t('about')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
        <p>{t('abIntro')}</p>
        <h3>{t('abReadTitle')}</h3>
        <ul>{POINTS.map((p) => <li key={p}><strong>{t(`${p}T` as Key)}</strong> {t(p)}</li>)}</ul>
        <h3>{t('abStatus')}: {t(`abStatus_${atlas.meta.datasetStatus}` as Key)}</h3>
        <p>{t('draftBanner')} {msg('abCounts', c)} {msg('abReview', { checked: st.claimsByLevel.passage_supports ?? 0, claims: st.claims, expert: st.expertReviewed })}</p>
        <p>{t('abRepo').split(/(\{[ab]\})/).map((x, i) => x === '{a}' ? <code key={i}>docs/HISTORICAL_METHODOLOGY.md</code> : x === '{b}' ? <code key={i}>CONTRIBUTING.md</code> : x)}</p>
        <p className="note" data-testid="data-credits">{t('abModernData')}{' '}
          {(['kn-schooling', 'kn-literacy'] as const).map(id => <span key={id}>
            <a href={knowledgeSources[id].url} target="_blank" rel="noreferrer">{knowledgeSources[id].title}</a> ·{' '}
          </span>)}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
        </p>
        {import.meta.env.PROD && import.meta.env.VITE_GOATCOUNTER_SITE && <p className="note">{t('abAnalytics')}</p>}
        <p className="note">{t('shortcuts')}</p>
      </div>
    </div>
  )
}
