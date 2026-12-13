import { useEffect, useRef, useState } from 'react'
import type { HistoricalEvent, Perspective } from '../lib/types'
import { MAX_YEAR, MIN_YEAR, addYears, fromAstronomical, parseYear, toAstronomical, yearToSlider, formatYear } from '../lib/years'
import type { T } from '../i18n'

export const SPEEDS = [10, 25, 50, 100, 250]
interface Props {
  t: T; year: number; onYear: (y: number) => void; perspective?: Perspective; events: HistoricalEvent[]; relevant: Set<string>
  playing: boolean; onPlay: (p: boolean) => void; speed: number; onSpeed: (s: number) => void; onPrev: () => void; onNext: () => void
  label?: string; compact?: boolean; hideSpeed?: boolean
}

export function YearField({ t, year, onYear, id }: { t: T; year: number; onYear: (y: number) => void; id: string }) {
  const [text, setText] = useState(String(Math.abs(year)))
  const [bad, setBad] = useState(false)
  const era = year < 0 ? 'BCE' : 'CE'
  useEffect(() => { setText(String(Math.abs(year))); setBad(false) }, [year])
  const commit = (v: string, e: 'BCE' | 'CE') => {
    const y = parseYear(v, e)
    if (y == null || y < MIN_YEAR || y > MAX_YEAR) { setBad(true); return }
    setBad(false); onYear(y)
  }
  return (
    <span className="yearfield">
      <input id={id} className="year-input" type="text" inputMode="numeric" value={text} aria-label={t('yearInput')} aria-invalid={bad} aria-describedby={bad ? `${id}-err` : undefined}
        onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} onBlur={() => commit(text, era)}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(text, era) }} />
      <select aria-label={t('era')} className="era-select" value={era} onChange={(e) => { const typed = Number(text); const n = Number.isInteger(typed) && typed > 0 ? typed : Math.abs(year); const y = e.target.value === 'BCE' ? -n : n; onYear(Math.max(MIN_YEAR, Math.min(MAX_YEAR, y))) }}>
        <option value="BCE">{t('p6EraBce')}</option><option value="CE">{t('p6EraCe')}</option>
      </select>
      {bad && <span id={`${id}-err`} className="err" role="alert">{t('invalidYear')}</span>}
    </span>
  )
}

export default function Timeline(p: Props) {
  const { t } = p
  const minA = toAstronomical(MIN_YEAR), maxA = toAstronomical(MAX_YEAR)
  const step = (e: React.KeyboardEvent) => {
    const k = e.key
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown') return
    if (!e.shiftKey && !e.ctrlKey && !e.metaKey) return // native ±1 year
    e.preventDefault()
    const n = (e.ctrlKey || e.metaKey ? 100 : 10) * (k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : 1)
    p.onYear(Math.max(MIN_YEAR, Math.min(MAX_YEAR, addYears(p.year, n))))
  }
  const per = p.perspective
  const band = per ? { left: yearToSlider(per.existsFrom) * 100, width: Math.max(0.3, (yearToSlider(per.existsTo) - yearToSlider(per.existsFrom)) * 100) } : null
  const ticks = [-3000, -2000, -1000, 1, 1000, 2000]
  const rangeRef = useRef<HTMLInputElement>(null)
  return (
    <section className={`timeline${p.compact ? ' compact' : ''}`} aria-label={p.label ?? t('timeline')}>
      <div className="tl-row">
        <button className="icon-btn" onClick={p.onPrev} aria-label={t('prevEvent')} title={`${t('prevEvent')} (,)`}>‹</button>
        <button className="icon-btn play" onClick={() => p.onPlay(!p.playing)} aria-label={p.playing ? t('pause') : t('play')} aria-pressed={p.playing} title={`${p.playing ? t('pause') : t('play')} (P)`}>{p.playing ? 'Ⅱ' : '▷'}</button>
        <button className="icon-btn" onClick={p.onNext} aria-label={t('nextEvent')} title={`${t('nextEvent')} (.)`}>›</button>
        <YearField t={t} year={p.year} onYear={p.onYear} id={`year-${p.label ?? 'a'}`} />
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
        <div className="tl-events">
          {p.events.map((ev) => (
            <button key={ev.id} className={`tl-event${p.relevant.has(ev.id) ? ' rel' : ''}`} style={{ left: `${yearToSlider(ev.year) * 100}%` }}
              title={`${formatYear(ev.year)}${ev.approximate ? ' (approx.)' : ''} — ${ev.title}`} aria-label={`${ev.title}, ${formatYear(ev.year)}`} onClick={() => p.onYear(ev.year)} />
          ))}
        </div>
      </div>
      <div className="tl-ticks" aria-hidden>{ticks.map((y) => <span key={y} style={{ left: `${yearToSlider(y) * 100}%`, transform: yearToSlider(y) < 0.04 ? 'none' : yearToSlider(y) > 0.96 ? 'translateX(-100%)' : undefined }}>{formatYear(y)}</span>)}</div>
    </section>
  )
}
