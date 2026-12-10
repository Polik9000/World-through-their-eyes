import { useCallback, useEffect, useRef, useState } from 'react'
import type { Atlas, MapAnnotation, WorldMap } from '../lib/types'
import { loadWorldMaps } from '../lib/data'
import type { Key, T } from '../i18n'

const img = (file: string, w: number) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`
const MIN = 1, MAX = 8
/** Allowed relative difference between the loaded image's aspect ratio and the one the annotations were placed on. */
export const ASPECT_TOLERANCE = 0.03
export function aspectOk(natW: number, natH: number, w: number, h: number): boolean {
  if (!(natW > 0 && natH > 0)) return false
  return Math.abs(natW / natH - w / h) / (w / h) <= ASPECT_TOLERANCE
}
type ImgState = 'loading' | 'loaded' | 'error' | 'aspect'
interface Cam { k: number; x: number; y: number } // scale and translation in container pixels

/** One pannable, zoomable image pane. Annotation positions are normalised image coordinates; nothing here knows about longitude/latitude. */
function Pane({ t, atlas, wm, selected, onSelect, label }: { t: T; atlas: Atlas; wm: WorldMap; selected: string | null; onSelect: (id: string | null) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [cam, setCam] = useState<Cam>({ k: 1, x: 0, y: 0 })
  const [size, setSize] = useState({ w: 600, h: 400 })
  const [imgState, setImgState] = useState<ImgState>('loading')
  const [attempt, setAttempt] = useState(0)
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null)
  const gm = atlas.maps.find((m) => m.id === wm.mapId)
  const { width, height } = wm.coordinateSpace
  // fit the whole image in the box at k = 1
  const fitScale = Math.min(size.w / width, size.h / height)
  const iw = width * fitScale, ih = height * fitScale
  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])
  const clamp = useCallback((c: Cam): Cam => {
    const k = Math.max(MIN, Math.min(MAX, c.k))
    const sw = iw * k, sh = ih * k
    const mx = Math.max(0, (sw - size.w) / 2) + 40, my = Math.max(0, (sh - size.h) / 2) + 40
    return { k, x: Math.max(-mx, Math.min(mx, c.x)), y: Math.max(-my, Math.min(my, c.y)) }
  }, [iw, ih, size])
  const zoomAt = (f: number, px = size.w / 2, py = size.h / 2) => setCam((c) => {
    const k = Math.max(MIN, Math.min(MAX, c.k * f)), r = k / c.k
    const cx = size.w / 2, cy = size.h / 2
    return clamp({ k, x: (px - cx) - ((px - cx) - c.x) * r, y: (py - cy) - ((py - cy) - c.y) * r })
  })
  const sel = wm.annotations.find((a) => a.id === selected) ?? null
  const focus = (a: MapAnnotation) => setCam((c) => { const k = Math.max(c.k, 2.5); return clamp({ k, x: -(a.x - 0.5) * iw * k, y: -(a.y - 0.5) * ih * k }) })
  return (
    <section className="wm-pane" aria-label={label}>
      <h3>{wm.title}</h3>
      <div className="wm-toolbar" role="group" aria-label={t('wmControls')}>
        <button onClick={() => zoomAt(1.5)} aria-label={t('wmZoomIn')}>＋</button>
        <button onClick={() => zoomAt(1 / 1.5)} aria-label={t('wmZoomOut')}>－</button>
        <button onClick={() => setCam({ k: 1, x: 0, y: 0 })}>{t('wmReset')}</button>
        <span className="note" aria-live="polite">×{cam.k.toFixed(1)}</span>
      </div>
      <div className="wm-view" ref={box} tabIndex={0} role="application" aria-label={`${wm.title}. ${t('wmKeys')}`} data-testid="wm-view" data-status={imgState}
        onWheel={(e) => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top) }}
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y } }}
        onPointerMove={(e) => { const d = drag.current; if (d) setCam((c) => clamp({ ...c, x: d.cx + e.clientX - d.x, y: d.cy + e.clientY - d.y })) }}
        onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }}
        onKeyDown={(e) => {
          const s = 40
          if (e.key === '+' || e.key === '=') zoomAt(1.3); else if (e.key === '-') zoomAt(1 / 1.3)
          else if (e.key === 'ArrowLeft') setCam((c) => clamp({ ...c, x: c.x + s })); else if (e.key === 'ArrowRight') setCam((c) => clamp({ ...c, x: c.x - s }))
          else if (e.key === 'ArrowUp') setCam((c) => clamp({ ...c, y: c.y + s })); else if (e.key === 'ArrowDown') setCam((c) => clamp({ ...c, y: c.y - s }))
          else if (e.key === '0') setCam({ k: 1, x: 0, y: 0 }); else return
          e.preventDefault()
        }}>
        <div className="wm-stage" style={{ width: iw, height: ih, left: (size.w - iw) / 2, top: (size.h - ih) / 2, transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})` }}>
          {gm && imgState !== 'error' && imgState !== 'aspect' && (
            <img key={attempt} src={img(gm.image.file, 1600) + (attempt ? `&retry=${attempt}` : '')} alt={wm.altText} draggable={false} width={iw} height={ih}
              onLoad={(e) => { const im = e.currentTarget; setImgState(aspectOk(im.naturalWidth, im.naturalHeight, width, height) ? 'loaded' : 'aspect') }}
              onError={() => setImgState('error')} style={imgState === 'loaded' ? undefined : { opacity: 0 }} />
          )}
          {imgState === 'loaded' && wm.annotations.map((a, i) => (
            <button key={a.id} className={`wm-pin ${a.identification}${a.id === selected ? ' on' : ''}`} data-ann={a.id}
              style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, transform: `translate(-50%, -50%) scale(${1 / cam.k})` }}
              aria-label={`${i + 1}. ${a.label}`} aria-pressed={a.id === selected} onClick={() => { onSelect(a.id === selected ? null : a.id); focus(a) }}>{i + 1}</button>
          ))}
        </div>
      </div>
      {imgState === 'loading' && <p className="note" role="status" data-testid="wm-loading">{t('wmImgLoading')}</p>}
      {(imgState === 'error' || imgState === 'aspect') && (
        <div className="wm-fail" role="alert" data-testid="wm-error">
          <p>{imgState === 'aspect' ? t('wmImgAspect') : t('wmImgFailed')}</p>
          <p><button onClick={() => { setImgState('loading'); setAttempt((n) => n + 1) }} data-testid="wm-retry">{t('wmRetry')}</button></p>
        </div>
      )}
      {gm && <p className="note"><a href={gm.image.filePage} target="_blank" rel="noopener noreferrer" data-testid="wm-source">{t('wmOpenSource')}</a> · {gm.image.license}</p>}
      <p className="note"><b>{t('wmSpace')}:</b> {wm.coordinateSpace.orientationNote}{wm.coordinateSpace.symbolic ? ` ${t('wmSymbolic')}` : ''} {wm.coordinateSpace.transformNote}</p>
      {imgState === 'loaded' && <ol className="wm-list">
        {wm.annotations.map((a) => <li key={a.id}><button className={`linkish${a.id === selected ? ' on' : ''}`} onClick={() => { onSelect(a.id); focus(a) }}>{a.label}</button></li>)}
      </ol>}
      {imgState === 'loaded' && sel && (
        <article className="wm-ann" data-testid="wm-annotation" aria-live="polite">
          <h4>{sel.label}</h4>
          <p><span className={`badge ident ${sel.identification}`}>{t(`wmId_${sel.identification}` as Key)}</span></p>
          <dl>
            <dt>{t('wmModern')}</dt><dd>{sel.modernEquivalent}</dd>
            <dt>{t('wmHowIdentified')}</dt><dd>{sel.identificationNote}</dd>
            <dt>{t('wmCommentary')}</dt><dd>{sel.commentary}</dd>
          </dl>
          <ul className="srcs">{sel.citations.map((c, i) => { const s = atlas.sources.find((x) => x.id === c.sourceId); return <li key={i} className="src"><span className="src-main">{s ? <cite>{s.title}</cite> : c.sourceId} — {c.locator}</span>{s && <span className={`badge ver ${s.verification}`}>{t(`ver_${s.verification}` as Key)}</span>}</li> })}</ul>
          <p className="note">{t('wmChecked')} {sel.checkedOn}</p>
        </article>
      )}
    </section>
  )
}

export default function WorldMapViewer({ t, atlas, mapId, annId, onChange, onShowOnMap, onClose }: {
  t: T; atlas: Atlas; mapId: string; annId: string | null; onChange: (mapId: string, annId: string | null) => void; onShowOnMap: (featureId: string) => void; onClose: () => void
}) {
  const [maps, setMaps] = useState<WorldMap[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [other, setOther] = useState<string | null>(null)
  const [otherAnn, setOtherAnn] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { loadWorldMaps().then(setMaps).catch((e) => setErr(String(e))) }, [])
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [])
  const wm = maps?.find((m) => m.id === mapId) ?? maps?.[0]
  const wo = other ? maps?.find((m) => m.id === other) : null
  const sel = wm?.annotations.find((a) => a.id === annId)
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('wmTitle')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}>
      <div className="modal-body wide wm-body">
        <header><h2>{t('wmTitle')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
        <p className="note">{t('wmIntro')}</p>
        {err && <p role="alert">{err}</p>}
        {!maps && !err && <p className="note">{t('loading')}</p>}
        {maps && wm && (
          <>
            <div className="toolbar">
              <label>{t('wmMap')} <select value={wm.id} onChange={(e) => onChange(e.target.value, null)} data-testid="wm-select">{maps.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
              <label>{t('wmCompareWith')} <select value={other ?? ''} onChange={(e) => { setOther(e.target.value || null); setOtherAnn(null) }} data-testid="wm-compare">
                <option value="">—</option>{maps.filter((m) => m.id !== wm.id).map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
            </div>
            <p>{wm.summary}</p>
            <div className={`wm-panes${wo ? ' two' : ''}`}>
              <Pane key={wm.id} t={t} atlas={atlas} wm={wm} selected={annId} onSelect={(id) => onChange(wm.id, id)} label={wm.title} />
              {wo && <Pane key={wo.id} t={t} atlas={atlas} wm={wo} selected={otherAnn} onSelect={setOtherAnn} label={wo.title} />}
            </div>
            {sel?.featureId && atlas.features.some((f) => f.id === sel.featureId) && (
              <p><button onClick={() => onShowOnMap(sel.featureId!)} data-testid="wm-show-modern">{t('wmShowModern')}</button> <span className="note">{t('wmShowModernNote')}</span></p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
