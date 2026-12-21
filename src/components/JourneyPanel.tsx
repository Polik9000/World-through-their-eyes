import type { Atlas, Claim, Journey, JourneySegment, JourneyStop } from '../lib/types'
import type { JourneyView } from '../lib/urlstate'
import { stopKnowledge, isRetrospective, isConnector, currentSegmentIndex, formatJourneyTime, positionAt, segmentState, stopById } from '../lib/journey'
import type { Key, T } from '../i18n'

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''))
export const JSPEEDS = [0.5, 1, 2, 4]

interface Props {
  t: T; atlas: Atlas; journey: Journey; claims: Map<string, Claim>; time: number; view: JourneyView; onView: (v: JourneyView) => void
  playing: boolean; onPlay: (p: boolean) => void; speed: number; onSpeed: (s: number) => void; onTime: (t: number) => void
  onPrev: () => void; onNext: () => void; selectedSeg: string | null; onSeg: (id: string | null) => void; selectedStop: string | null; onStop: (id: string | null) => void
}

function Citations({ atlas, s, t }: { atlas: Atlas; s: JourneySegment; t: T }) {
  return (
    <ul className="srcs">
      {s.citations.map((c, i) => { const src = atlas.sources.find((x) => x.id === c.sourceId); return <li key={i} className="src"><span className="src-main">{src ? `${src.author}, ` : ''}{src ? <cite>{src.title}</cite> : c.sourceId} — {c.locator}</span>{src && <span className={`badge ver ${src.verification}`}>{t(`ver_${src.verification}` as Key)}</span>}</li> })}
    </ul>
  )
}

export function StopMarkerGlyph({ presence, disputed }: { presence: JourneyStop['presence']; disputed?: boolean }) {
  return <span className={`jglyph ${presence}${disputed ? ' disputed' : ''}`} aria-hidden>{disputed ? '?' : ''}</span>
}

export default function JourneyPanel(p: Props) {
  const { t, journey: j } = p
  const stops = stopById(j)
  const pos = positionAt(j, p.time)
  const idx = currentSegmentIndex(j, p.time)
  const where = pos.phase === 'moving' ? fill(t('jTravelling'), { from: stops.get(pos.segment!.from)!.name, to: stops.get(pos.segment!.to)!.name })
    : fill(t(pos.phase === 'before' ? 'jBefore' : pos.phase === 'after' ? 'jAfter' : 'jAtStop'), { place: stops.get(pos.stopId!)!.name })
  const seg = j.segments.find((s) => s.id === p.selectedSeg) ?? null
  const stop = p.selectedStop ? stops.get(p.selectedStop) ?? null : null
  const sk = stop ? stopKnowledge(j, stop.id, p.claims, p.time) : { acquired: [], later: [] }
  const persp = p.atlas.perspectives.find((x) => x.id === j.perspectiveId)
  return (
    <div className="journey-panel" data-testid="journey-panel">
      <div className="jcontrols" role="group" aria-label={t('journey')}>
        <button className="icon-btn" onClick={p.onPrev} aria-label={t('stepPrevStop')} title={t('stepPrevStop')} data-testid="j-prev">‹</button>
        <button className="icon-btn play" onClick={() => p.onPlay(!p.playing)} aria-pressed={p.playing} aria-label={p.playing ? t('jPause') : t('jPlay')} data-testid="j-play">{p.playing ? 'Ⅱ' : '▷'}</button>
        <button className="icon-btn" onClick={p.onNext} aria-label={t('stepNextStop')} title={t('stepNextStop')} data-testid="j-next">›</button>
        <label className="speed"><span className="sr">{t('journeySpeed')}</span>
          <select aria-label={t('journeySpeed')} value={p.speed} onChange={(e) => p.onSpeed(Number(e.target.value))}>{JSPEEDS.map((s) => <option key={s} value={s}>{s} {t('yearsPerSecond')}</option>)}</select>
        </label>
        <span className="tl-readout" aria-hidden>{formatJourneyTime(p.time)}</span>
      </div>
      <input type="range" className="jrange" min={j.startYear} max={j.endYear} step={0.05} value={Math.min(j.endYear, Math.max(j.startYear, p.time))}
        aria-label={t('jTime')} aria-valuetext={`${formatJourneyTime(p.time)} — ${where}`} onChange={(e) => p.onTime(Number(e.target.value))} data-testid="j-range" />
      <p className="jwhere" role="status" aria-live="polite" data-testid="j-where"><strong>{t('whereNow')}</strong> {where}{pos.approximate && <><br /><span className="note warn">{t('jApprox')}</span></>}</p>

      {seg && (
        <section className="jdetail" aria-label={t('segmentDetails')} data-testid="seg-detail">
          <h3>{t('segmentDetails')}: {stops.get(seg.from)!.name.split(' — ')[0]} → {stops.get(seg.to)!.name.split(' — ')[0]}</h3>
          <p><span className={`badge rc ${seg.routeCertainty}`}>{t(('leg_'+seg.routeCertainty) as Key)}</span> {t(`rc_${seg.routeCertainty}` as Key)}</p>
          <dl>
            <dt>{t('year')}</dt><dd>{formatJourneyTime(seg.departYear, seg.timingUncertaintyYears)} – {formatJourneyTime(seg.arriveYear)} · {t(`tk_${seg.timingKind}` as Key)}</dd>
            <dt>{t('jTimingUnc')}</dt><dd>±{seg.timingUncertaintyYears}</dd>
            <dt>{t('jGeometrySource')}</dt><dd>{seg.geometrySource}</dd>
          </dl>
          {isConnector(seg) && <p className="note warn" data-testid="seg-connector-note">{t('jConnectorNote')}</p>}
          <p>{seg.note}</p>
          <h4>{t('jEvidence')}</h4><Citations atlas={p.atlas} s={seg} t={t} />
          {!!seg.alternatives?.length && <><h4>{t('jAlternatives')}</h4><ul>{seg.alternatives.map((a, i) => <li key={i}><strong>{a.label}.</strong> {a.note}</li>)}</ul></>}
        </section>
      )}

      {stop && (
        <section className="jdetail" aria-label={t('stopDetails')} data-testid="stop-detail">
          <h3>{t('stopDetails')}: {stop.name}</h3>
          <p><StopMarkerGlyph presence={stop.presence} disputed={stop.disputed} /> {t(`pres_${stop.presence}` as Key)}{stop.disputed ? ` · ${t('jDisputed')}` : ''}{!stop.onRoute ? ` · ${t('jOffRoute')}` : ''}</p>
          {stop.note && <p className="note">{stop.note}</p>}
          <h4>{t('newKnowledge')}</h4>
          {!sk.acquired.length && <p className="note" data-testid="stop-none-yet">{t('jNoneYet')}</p>}
          <ul className="claims">
            {sk.acquired.map((c) => (
              <li key={c.id} className="claim active">
                <header><span className="badge">{t(`cls_${c.knowledgeType === 'indirect_report' ? 'indirect' : c.knowledgeType}` as Key)}</span><span className={`badge conf ${c.confidence}`}>{t(`conf_${c.confidence}` as Key)}</span>{isRetrospective(c) && <span className="badge retro" title={t('jRetroHint')}>{t('jRetro')}</span>}<span className={`badge cver ${c.verification.level}`}>{t(`cver_${c.verification.level}` as Key)}</span></header>
                <p>{c.description}</p>
                <ul className="srcs">{c.citations.map((ct, i) => { const src = p.atlas.sources.find((x) => x.id === ct.sourceId); return <li key={i} className="src">{src?.author}, <cite>{src?.title}</cite> — {ct.locator}</li> })}</ul>
                {c.verification.uncertainty && <p className="note">{c.verification.uncertainty}</p>}
              </li>
            ))}
          </ul>
          {!!sk.later.length && (
            <>
              <h4>{t('jLater')}</h4>
              <p className="note">{t('jLaterNote')}</p>
              <ul className="claims later" data-testid="stop-later">{sk.later.map((c) => <li key={c.id} className="claim"><p>{c.description}</p><p className="note">{t('jDatedFrom')} {formatJourneyTime(c.firstDocumentedYear)}</p></li>)}</ul>
            </>
          )}
        </section>
      )}
      <h2>{j.title}</h2>
      <p>{j.summary}</p>
      <fieldset className="jview"><legend>{t('jvLabel')}</legend>
        {(['both', 'location', 'knowledge'] as JourneyView[]).map((v) => (
          <label key={v}><input type="radio" name="jview" checked={p.view === v} onChange={() => p.onView(v)} data-testid={`jv-${v}`} /> {t(`jv${v[0].toUpperCase()}${v.slice(1)}` as Key)}</label>
        ))}
        <p className="note">{t('jvHint')}</p>
      </fieldset>

      <details className="caveats"><summary>{t('jCaveats')} ({j.caveats.length})</summary><ul>{j.caveats.map((c, i) => <li key={i}>{c}</li>)}</ul></details>
      <p className="note">{persp?.description}</p>

      <h3>{t('itinerary')}</h3>
      <ol className="itinerary" data-testid="itinerary">
        {j.segments.map((s, i) => {
          const st = segmentState(s, p.time), to = stops.get(s.to)!, from = stops.get(s.from)!
          return (
            <li key={s.id} className={`${st}${i === idx ? ' now' : ''}${p.selectedSeg === s.id ? ' sel' : ''}`}>
              <button onClick={() => { p.onSeg(s.id); p.onStop(null); p.onTime(s.departYear) }} aria-current={i === idx ? 'step' : undefined} data-seg={s.id}>
                <span className="it-time">{formatJourneyTime(s.departYear, s.timingUncertaintyYears)}</span>
                <span className="it-main">{from.name.split(' — ')[0].split(' (')[0]} → {to.name.split(' — ')[0].split(' (')[0]}</span>
                <span className={`badge rc ${s.routeCertainty}`}>{t(('leg_'+s.routeCertainty) as Key)}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <h3>{t('legend')}</h3>
      <ul className="jlegend">
        <li><strong>{t('jLegendLines')}.</strong> {t('rcHint')}</li>
        {(['documented', 'inferred', 'illustrative'] as const).map((k) => <li key={k}><span className={`jline ${k}`} aria-hidden /> {t(`rc_${k}` as Key)}</li>)}
        <li><strong>{t('jLegendPlaces')}.</strong></li>
        {(['attested_present', 'route_inferred', 'reported'] as const).map((k) => <li key={k}><StopMarkerGlyph presence={k} /> {t(`pres_${k}` as Key)}</li>)}
        <li><StopMarkerGlyph presence="attested_present" disputed /> {t('jDisputed')}</li>
      </ul>
    </div>
  )
}
