import { useEffect, useRef, useState } from 'react'
import type { HistoricalEvent, Perspective } from '../lib/types'
import { MAX_YEAR, MIN_YEAR, addYears, fromAstronomical, parseYear, toAstronomical, yearToSlider, formatYear } from '../lib/years'
import type { T } from '../i18n'

export const SPEEDS = [10, 25, 50, 100, 250]
interface Props {
  t: T; year: number; onYear: (y: number) => void; perspective?: Perspective; events: HistoricalEvent[]; relevant: Set<string>
  playing: boolean; onPlay: (p: boolean) => void; speed: number; onSpeed: (s: number) => void; onPrev: () => void; onNext: () => void
  label?: string; compact?: boolean; hideSpeed?: boolean; onTyped?: (y: number) => void
  /** Who lived at the figure's place over time (one colour per society). Empty when there is no figure. */
  strip?: StripBar[]
  localYears?: number[]
  modern?: boolean
}
export interface StripBar { from: number; to: number; name: string; certainty: 'core' | 'probable' | 'uncertain' | null; generic: boolean; current: boolean; id: string | null }

export function YearField({ t, year, onYear, onTyped, id }: { t: T; year: number; onYear: (y: number) => void; onTyped?: (y: number) => void; id: string }) {
  const [text, setText] = useState(String(Math.abs(year)))
  const [bad, setBad] = useState(false)
  const era = year < 0 ? 'BCE' : 'CE'
  useEffect(() => { setText(String(Math.abs(year))); setBad(false) }, [year])
  // A typed year without an era suffix is a year CE ("1000" means 1000 CE); BCE needs the suffix or the era button.
  const commit = (v: string) => {
    const y = parseYear(v, 'CE')
    if (y == null || y < MIN_YEAR || y > MAX_YEAR) { setBad(true); return }
    setBad(false); (onTyped ?? onYear)(y)
  }
  const setEra = (e: 'BCE' | 'CE') => { const typed = parseYear(text, 'CE'); const n = typed != null ? Math.abs(typed) : Math.abs(year); onYear(Math.max(MIN_YEAR, Math.min(MAX_YEAR, e === 'BCE' ? -n : n))) }
  return (
    <span className="yearfield">
      <input id={id} className="year-input" type="text" inputMode="numeric" value={text} aria-label={t('yearInput')} aria-invalid={bad} aria-describedby={bad ? `${id}-err` : `${id}-hint`}
        onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} onBlur={() => { if (text !== String(Math.abs(year))) commit(text) }}
        onKeyDown={(e) => { if (e.key === 'Enter' && text !== String(Math.abs(year))) commit(text) }} />
      <span className="era-toggle" role="group" aria-label={t('era')}>
        <button type="button" className="era-btn" aria-pressed={era === 'BCE'} onClick={() => setEra('BCE')}>{t('p6EraBce')}</button>
        <button type="button" className="era-btn" aria-pressed={era === 'CE'} onClick={() => setEra('CE')}>{t('p6EraCe')}</button>
      </span>
      <span id={`${id}-hint`} className="sr">{t('yearHint')}</span>
      {bad && <span id={`${id}-err`} className="err" role="alert">{t('invalidYear')}</span>}
    </span>
  )
}

export default function Timeline(p: Props) {
  const { t } = p
  const start = p.modern ? 1800 : MIN_YEAR
  const at = (y:number) => yearToSlider(Math.max(start, y), start)
  const minA = toAstronomical(start), maxA = toAstronomical(MAX_YEAR)
  const step = (e: React.KeyboardEvent) => {
    const k = e.key
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown') return
    if (!e.shiftKey && !e.ctrlKey && !e.metaKey) return // native ±1 year
    e.preventDefault()
    const n = (e.ctrlKey || e.metaKey ? 100 : 10) * (k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : 1)
    p.onYear(Math.max(start, Math.min(MAX_YEAR, addYears(p.year, n))))
  }
  const per = p.perspective
  const band = per && per.existsTo >= start ? { left: at(per.existsFrom) * 100, width: Math.max(0.3, (at(per.existsTo) - at(per.existsFrom)) * 100) } : null
  const ticks = p.modern ? [1800, 1850, 1900, 1950, 2000] : [-3000, -2000, -1000, 1, 1000, 2000]
  const rangeRef = useRef<HTMLInputElement>(null)
  const previous = t(p.localYears ? 'prevModelYear' : 'prevEvent')
  const next = t(p.localYears ? 'nextModelYear' : 'nextEvent')
  const eraAt = (at(-1) + at(1)) / 2
  return (
    <section className={`timeline${p.compact ? ' compact' : ''}`} aria-label={p.label ?? t('timeline')}>
      <div className="tl-row">
        <button className="icon-btn" onClick={p.onPrev} aria-label={previous} title={`${previous} (,)`}>‹</button>
        <button className="icon-btn play" onClick={() => p.onPlay(!p.playing)} aria-label={p.playing ? t('pause') : t('play')} aria-pressed={p.playing} title={`${p.playing ? t('pause') : t('play')} (P)`}>{p.playing ? 'Ⅱ' : '▷'}</button>
        <button className="icon-btn" onClick={p.onNext} aria-label={next} title={`${next} (.)`}>›</button>
        <YearField t={t} year={p.year} onYear={p.onYear} onTyped={p.onTyped} id={`year-${p.label ?? 'a'}`} />
        {!p.hideSpeed && <label className="speed">
          <span className="sr">{t('speed')}</span>
          <select aria-label={t('speed')} value={p.speed} onChange={(e) => p.onSpeed(Number(e.target.value))}>
            {SPEEDS.map((s) => <option key={s} value={s}>{s} {t('yearsPerSecond')}</option>)}
          </select>
        </label>}
        <span className="tl-readout" aria-live="polite">{formatYear(p.year)}</span>
      </div>
      <div className="tl-track">
        {band && <div className="tl-band" style={{ left: `${band.left}%`, width: `${band.width}%` }} aria-hidden />}
        <input ref={rangeRef} type="range" className="tl-range" min={minA} max={maxA} step={1} value={toAstronomical(p.year)}
          aria-label={t('year')} aria-valuetext={formatYear(p.year)} onKeyDown={step}
          onChange={(e) => p.onYear(fromAstronomical(Number(e.target.value)))} />
        {/* Point zero: there is no year 0, 1 BCE is followed by 1 CE. The divider sits exactly between them. */}
        {!p.modern && <div className="tl-era" style={{ left: `${eraAt * 100}%` }} aria-hidden data-testid="era-divider"><i /><span className="bce">{t('p6EraBce')} ◂</span><span className="ce">▸ {t('p6EraCe')}</span></div>}
        {p.localYears ? <div className="tl-events tl-local-years" data-testid="local-years" aria-hidden="true">
          {p.localYears.filter(y=>y>=start).map(y=><i key={y} style={{left:`${at(y)*100}%`}} />)}
        </div> : <div className="tl-events">
          {p.events.filter(ev=>ev.year>=start).map((ev) => (
            <button key={ev.id} className={`tl-event${p.relevant.has(ev.id) ? ' rel' : ''}`} style={{ left: `${at(ev.year) * 100}%` }}
              title={`${formatYear(ev.year)}${ev.approximate ? ` (${t('tlApprox')})` : ''} — ${ev.title}`} aria-label={`${ev.title}, ${formatYear(ev.year)}`} onClick={() => p.onYear(ev.year)} />
          ))}
        </div>}
      </div>
      {p.strip && p.strip.length > 0 && (
        <div className="tl-strip" role="group" aria-label={t('tlStripLabel')} data-testid="culture-strip">
          {p.strip.filter(b=>b.to>=start).map((b) => {
            const l = at(b.from), r = at(b.to) + 1 / (maxA - minA)
            return <button key={b.from} type="button" className={`tl-seg${b.id ? '' : ' none'}${b.generic ? ' generic' : ''}${b.current ? ' current' : ''}`} data-cert={b.certainty ?? ''} data-zone={b.id ?? ''}
              style={{ left: `${l * 100}%`, width: `${Math.max(0.4, (Math.min(1, r) - l) * 100)}%` }} title={`${b.name} · ${formatYear(b.from)} – ${formatYear(b.to)}`} onClick={() => p.onYear(Math.max(b.from,start))}><span>{b.name}</span></button>
          })}
        </div>)}
      <div className="tl-ticks" aria-hidden>{ticks.map((y) => <span key={y} style={{ left: `${at(y) * 100}%`, transform: at(y) < 0.04 ? 'none' : at(y) > 0.96 ? 'translateX(-100%)' : undefined }}>{formatYear(y)}</span>)}</div>
    </section>
  )
}
