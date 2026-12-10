import { useEffect, useRef } from 'react'
import type { Atlas } from '../lib/types'
import { atlasStats, coverageGrid, timelineRanges } from '../lib/stats'
import { formatYear } from '../lib/years'
import type { Key, T } from '../i18n'

/** Where the dataset is strong and where evidence is missing. "Perspective did not exist" and "no claims in this dataset" are different states. */
export default function CoveragePanel({ t, atlas, onClose }: { t: T; atlas: Atlas; onClose: () => void }) {
  const rows = coverageGrid(atlas), rg = timelineRanges(atlas), st = atlasStats(atlas), ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const head = rows[0]?.cells ?? []
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('coveragePanel')} tabIndex={-1} ref={ref} onClick={onClose} data-testid="coverage-panel">
      <div className="modal-body wide" onClick={(e) => e.stopPropagation()}>
        <header><h2>{t('coveragePanel')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
        <p>{t('coverageIntro')}</p>
        <dl className="cov-ranges" data-testid="cov-ranges">
          <dt>{t('covRangeApp')}</dt><dd>{formatYear(rg.app[0])} – {formatYear(rg.app[1])}</dd>
          <dt>{t('covRangeClaims')}</dt><dd>{rg.claims ? `${formatYear(rg.claims[0])} – ${formatYear(rg.claims[1])}` : '—'}</dd>
          <dt>{t('covRangePersp')}</dt><dd>{formatYear(rg.perspectives[0])} – {formatYear(rg.perspectives[1])}</dd>
          <dt>{t('covRangeGrid')}</dt><dd>{formatYear(rg.grid[0])} – {formatYear(rg.grid[1])}</dd>
        </dl>
        <p className="note">{t('covRangesNote')}</p>
        <div className="cov-scroll">
          <table className="cov">
            <caption className="sr-only">{t('coveragePanel')}</caption>
            <thead><tr><th scope="col">&nbsp;</th>{head.map((c) => <th scope="col" key={c.from}>{formatYear(c.from)}–{formatYear(c.to)}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.perspectiveId}>
                  <th scope="row">{r.name}</th>
                  {r.cells.map((c) => (
                    <td key={c.from} className={`cell ${c.state}`} title={t(`cov_${c.state}` as Key)}>
                      <span className="sr-only">{t(`cov_${c.state}` as Key)}: </span>{c.state === 'data' ? `${c.claims} (${c.passageChecked})` : c.state === 'no_data' ? '·' : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="cov-key"><li><i className="cell data" aria-hidden /> {t('cov_data')}</li><li><i className="cell no_data" aria-hidden /> {t('cov_no_data')}</li><li><i className="cell not_existing" aria-hidden /> {t('cov_not_existing')}</li></ul>
        <p className="note">{t('coverageLegend')}</p>
        <h3>{t('statsHeading')}</h3>
        <ul className="stats-list" data-testid="stats">
          <li><b>{st.perspectives}</b> perspectives · <b>{st.claims}</b> claims · <b>{st.sources}</b> sources · <b>{st.features}</b> places · <b>{st.events}</b> events · <b>{st.transmissions}</b> transmissions · <b>{st.reconstructions}</b> reconstructions</li>
          <li><b>{st.passageChecked}</b> {t('allClaimsVerified').toLowerCase()} (AI check) · <b>{st.expertReviewed}</b> expert-reviewed · <b>{st.claimsByLevel.unreviewed ?? 0}</b> unreviewed</li>
          <li>{Object.entries(st.claimsByKnowledgeType).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' · ')}</li>
          <li>{Object.entries(st.featuresByGeometryQuality).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' · ')}</li>
        </ul>
        <p className="note">{t('statsNote')}</p>
      </div>
    </div>
  )
}
