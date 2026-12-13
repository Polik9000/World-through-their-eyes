import { useEffect, useRef, useState } from 'react'
import type { Atlas, HistoricalMap } from '../lib/types'
import type { T } from '../i18n'

const thumb = (m: HistoricalMap, w: number) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(m.image.file)}?width=${w}`

function Detail({ m, t }: { m: HistoricalMap; t: T }) {
  const [failed, setFailed] = useState(false)
  return (
    <article className="map-card">
      <h3>{m.title}</h3>
      {failed ? <p role="status">{t('p6GalFailed')} <button onClick={() => setFailed(false)}>{t('p6GalRetry')}</button></p> : <img src={thumb(m, 900)} alt={`${m.title} (${m.dateLabel})`} loading="lazy" onError={() => setFailed(true)} />}
      <details><summary>{t('p6GalDetails')}</summary><dl>
        <dt>{t('p6GalAuthor')}</dt><dd>{m.author}</dd><dt>{t('p6GalDate')}</dt><dd>{m.dateLabel}</dd><dt>{t('p6GalAssoc')}</dt><dd>{m.civilization}</dd><dt>{t('p6GalCoverage')}</dt><dd>{m.coverage}</dd>
        <dt>{t('p6GalOrient')}</dt><dd>{m.orientationProjection}</dd><dt>{t('p6GalContext')}</dt><dd>{m.historicalContext}</dd><dt>{t('p6GalLimits')}</dt><dd>{m.limitations}</dd>
        <dt>{t('p6GalLicence')}</dt><dd>{m.image.license} · <a href={m.image.filePage} target="_blank" rel="noreferrer">{t('p6GalCommons')}</a><br /><small>{m.image.licenseCheck}</small></dd>
      </dl></details>
      <p className="note">{t(m.kind === 'modern_reconstruction' ? 'p6GalReconstruction' : 'p6GalContemporary')} {m.overlayNote}</p>
    </article>
  )
}

export default function Gallery({ t, atlas, perspectiveId, onClose, onViewer }: { t: T; atlas: Atlas; perspectiveId: string; onClose: () => void; onViewer?: (id: string) => void }) {
  const [filter, setFilter] = useState<'perspective' | 'all'>('perspective')
  const [pick, setPick] = useState<string[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const per = atlas.perspectives.find((p) => p.id === perspectiveId)
  const ids = per?.type === 'aggregate' ? per.members! : [perspectiveId]
  const maps = atlas.maps.filter((m) => filter === 'all' || m.perspectiveIds.some((x) => ids.includes(x)))
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [])
  const toggle = (id: string) => setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)))
  const chosen = pick.map((id) => atlas.maps.find((m) => m.id === id)!).filter(Boolean)
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('gallery')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}>
      <div className="modal-body wide">
        <header><h2>{t('gallery')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
        <p className="note">{t('galleryIntro')} {t('p6GalIntro2')}</p>
        <div className="toolbar">
          <label><input type="radio" name="gf" checked={filter === 'perspective'} onChange={() => setFilter('perspective')} /> {t('p6GalFor')} {per?.shortName}</label>
          <label><input type="radio" name="gf" checked={filter === 'all'} onChange={() => setFilter('all')} /> {t('p6GalAll')}</label>
          <span className="note">{t('p6GalSelect')} ({pick.length}/2)</span>
        </div>
        {chosen.length === 2 ? (
          <div className="compare-maps">{chosen.map((m) => <Detail key={m.id} m={m} t={t} />)}<button className="linkish" onClick={() => setPick([])}>{t('p6GalClear')}</button></div>
        ) : (
          <ul className="map-grid">
            {maps.length === 0 && <li className="note">{t('p6GalNone')}</li>}
            {maps.map((m) => (
              <li key={m.id} className={pick.includes(m.id) ? 'on' : ''}>
                <label className="pick"><input type="checkbox" checked={pick.includes(m.id)} onChange={() => toggle(m.id)} /> Compare</label>
                <Detail m={m} t={t} />
                {onViewer && atlas.worldMapIndex?.find(w=>w.mapId===m.id) && <button onClick={()=>onViewer(atlas.worldMapIndex!.find(w=>w.mapId===m.id)!.id)}>{t('wmTitle')} →</button>}
              </li>
            ))}
          </ul>
        )}
        {chosen.length === 1 && <div className="compare-maps"><Detail m={chosen[0]} t={t} /><p className="note">Pick one more map to compare.</p></div>}
      </div>
    </div>
  )
}
