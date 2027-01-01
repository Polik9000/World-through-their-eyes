import { analytics } from '../lib/analytics'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import type { Key, Lang, T } from '../i18n'
import type { Loaded } from '../lib/data'
import { formatPos } from '../lib/figure'
import { editViewer, viewer, type Side } from '../lib/comparison'
import type { ResolvedViewer } from '../lib/resolveViewer'
import { isLocalId, localIdOf, perspectiveFor, zoneIdOf } from '../lib/local'
import { claimState, type CompareEntry, type Resolution } from '../lib/resolve'
import { activeAt, locate, zoneOf } from '../lib/settlement'
import type { Perspective } from '../lib/types'
import type { AppState } from '../lib/urlstate'
import { formatYear, fromAstronomical, MAX_YEAR, MIN_YEAR, toAstronomical } from '../lib/years'
import { Folio } from './Folio'
import { YearField } from './Timeline'
import CompareSummary from './CompareSummary'

type Patch = (changes: Partial<AppState>) => void
type Pair = { s: AppState; patch: Patch; t: T }
const dated = (p: Perspective, year: number) => p.existsFrom <= year && year <= p.existsTo

/** Only supply a default when entering the mode. Explicit links may compare
 * one perspective at different dates, or deliberately show an evidence gap. */
export function comparisonView(s: AppState, data: Loaded, explicit: boolean): AppState {
  if (s.mode !== 'compare') return s
  s = editViewer(s, 'A', {})
  const { settlement, atlas, land } = data
  const yearB = s.linkDates ? s.year : s.yearB
  const docs = atlas.perspectives.filter(p => p.type !== 'aggregate')
  const doc = atlas.perspectives.find(p => p.id === s.compareB)
  const zone = isLocalId(s.compareB) && zoneOf(settlement, zoneIdOf(s.compareB))
  if ((explicit || s.observerB?.figure) && (doc || zone)) return { ...s, yearB }
  const loc = s.figure && !s.figureLock && locate(settlement, land, s.figure, s.year)
  const a = s.figureLock || (loc && loc.status === 'ok' ? localIdOf(loc.primary.id) : s.perspectiveId)
  const available = (p: Perspective) => dated(p, yearB) && atlas.claims.some(c =>
    c.perspectiveId === p.id && ['active', 'inferred'].includes(claimState(c, yearB)))
  if ((a !== s.compareB || yearB !== s.year) && ((doc && available(doc)) || (zone && activeAt(zone, yearB)))) return { ...s, yearB }
  const partner = docs.find(p => p.id !== a && available(p))
  if (partner) return { ...s, compareB: partner.id, yearB }
  // Beyond the period of the written corpus all B options used to disappear.
  const regions = settlement.zones.filter(z => activeAt(z, yearB) && localIdOf(z.id) !== a)
  const other = regions.find(z => !z.generic) ?? regions[0]
  return { ...s, yearB, compareB: other ? localIdOf(other.id) : docs[0].id }
}

export function ComparePartner({ t, s, data, lang, b, patch, pause, editSide }: Pair & {
  editSide: (side: Side) => void
  data: Loaded; lang: Lang; b: Perspective; pause: () => void
}) {
  const [editing, edit] = useState(false)
  const year = s.linkDates ? s.year : s.yearB
  const { atlas, settlement } = data
  const groups = useMemo(() => {
    const docs = atlas.perspectives
    const local = settlement.zones.map(z => ({ ...perspectiveFor(z, settlement, lang), generic: z.generic }))
    const collator = new Intl.Collator(lang)
    local.sort((a, b) => collator.compare(a.shortName, b.shortName))
    return { docs, local }
  }, [atlas, settlement, lang])
  const active = groups.local.filter(p => dated(p, year))
  const otherPeriods = [...groups.docs, ...groups.local.filter(p => p.id === s.compareB)].filter(p => !dated(p, year))
  const option = (p: Perspective) => <option value={p.id} key={p.id}>{p.shortName}</option>
  const setB = (yearB: number) => { analytics.year(yearB); patch({ linkDates: false, yearB }) }
  return <>
    <div className="cmp-pick">
      <button className="observer-tab" data-testid="edit-B" aria-haspopup="dialog" aria-label={'B · '+t('cmpObservers')} onClick={() => editSide('B')}>B</button>
      {s.observerB?.figure ? <button title={b.name} data-testid="compare-b-point" onClick={() => editSide('B')}>{b.shortName} ⌄</button> :
      <select value={s.compareB} aria-label={t('perspectiveB')} title={b.name} data-testid="compare-b"
        aria-describedby={isLocalId(s.compareB) ? 'cmp-region' : undefined}
        onChange={e => { pause(); patch({ compareB: e.target.value }) }}>
        <optgroup label={t('cmpDocumented')}>{groups.docs.filter(p => dated(p, year)).map(option)}</optgroup>
        <optgroup label={t('cmpLocal')}>{active.filter(p => !p.generic).map(option)}</optgroup>
        <optgroup label={t('cmpRegional')}>{active.filter(p => p.generic).map(option)}</optgroup>
        <optgroup label={t('cmpOutOfTime')}>{otherPeriods.map(option)}</optgroup>
      </select>}
    </div>
    <button className="yearlink cmp-b-year" data-testid="compare-dates" aria-haspopup="dialog"
      title={t('cmpDates')} aria-label={`B · ${formatYear(year)} · ${s.linkDates ? t('linkDates') : t('cmpDates')}`}
      onClick={() => { pause(); edit(true) }}>
      <span aria-hidden>{s.linkDates ? '=' : '≠'}</span> {formatYear(year)}
    </button>
    {editing && <Folio title={t('cmpDates')} closeLabel={t('close')} onClose={() => edit(false)}>
      <div className="cmp-dates">
        <p>A · {formatYear(s.year)}</p>
        <label><input data-testid="compare-link" type="checkbox" checked={s.linkDates}
          onChange={e => patch({ linkDates: e.target.checked, yearB: s.year })} /> {t('linkDates')}</label>
        <p className="note">{t('cmpDateHint')}</p>
        <h3>B · {b.shortName} · {formatYear(year)}</h3>
        <p>{t('existsBetween')} {formatYear(b.existsFrom)} – {formatYear(b.existsTo)}</p>
        {!s.linkDates && <>
          <YearField t={t} year={year} onYear={setB} id="year-b" />
          <input type="range" min={toAstronomical(MIN_YEAR)} max={MAX_YEAR} value={toAstronomical(year)}
            aria-label={t('perspectiveB') + ' · ' + t('year')} aria-valuetext={formatYear(year)}
            onChange={e => setB(fromAstronomical(+e.target.value))} />
        </>}
        {!dated(b, year) && <button onClick={() => setB(year < b.existsFrom ? b.existsFrom : b.existsTo)}>
          {t('jumpTo')} {formatYear(year < b.existsFrom ? b.existsFrom : b.existsTo)}
        </button>}
      </div>
    </Folio>}
  </>
}

/** Use the resolved observer, not the mere presence of a figure. A manual
 * documentary choice can leave the figure on the map without using it. */
export function CompareScope({ t, a, b }: { t: T; a: ResolvedViewer; b: ResolvedViewer }) {
  const scope = (v: ResolvedViewer) => v.point ? v.obs ? 'cmpPoint' : 'fgNoPerspShort'
    : isLocalId(v.res.perspectiveId) ? 'cmpRegion' : 'cmpRecord'
  const A = scope(a), B = scope(b)
  if (A === 'cmpRecord' && B === 'cmpRecord') return null
  const exact = a.point && b.point
  const label = (v: ResolvedViewer) => exact && v.obs?.pos ? formatPos(v.obs.pos).replaceAll('° ', '°') : t(scope(v))
  const labels = <><span>A · {label(a)}</span><span>B · {label(b)}</span></>
  return A === 'cmpRegion' || B === 'cmpRegion' ? <details className="cmp-scope" data-testid="compare-scope">
    <summary>{labels}</summary>
    <p id="cmp-region">{A === 'cmpRegion' && t('cmpRegionHintA')} {B === 'cmpRegion' && t('cmpRegionHint')}</p>
  </details> : <div className="cmp-scope" data-testid="compare-scope">{labels}</div>
}

/** Missing evidence is described in the frame, never over the other side's
 * map. Picking a repair date for B preserves A by unlinking the dates. */
export function CompareGap({ t, side, res, perspective, jump, onYear, missing }: {
  missing?: string
  t: T; side: 'A' | 'B'; res: Resolution; perspective: Perspective; jump?: number | null; onYear: (y: number) => void
}) {
  if (res.exists && res.features.size) return null
  const y = jump ?? (!res.exists ? (res.year < perspective.existsFrom ? perspective.existsFrom : perspective.existsTo) : null)
  return <div className="cmp-gap" data-testid={'compare-gap-' + side} role="status">
    <strong>{side}</strong> {missing ?? (res.exists ? t('yearEmptyTitle') : t('notExistTitle'))}
    {y != null && y !== res.year && <button className="linkish" onClick={() => onYear(y)}>{t('jumpTo')} {formatYear(y)}</button>}
  </div>
}

export function CompareDock({ t, s, patch, children, entries, names, onSelect, single, fog, globe, quiet, svg,
  onQuiet, onFog, onGlobe, fit, cite, share, pause, index, editSide }: Pair & {
  index: () => void; editSide: (side: Side) => void
  children: ReactNode; entries: Map<string, CompareEntry>; names: Map<string, string>; single: boolean
  onSelect: (id: string, side: 'A' | 'B') => void
  fog: boolean; globe: boolean; quiet: boolean; svg: boolean
  onQuiet: () => void; onFog: () => void; onGlobe: () => void
  fit: () => void; cite: () => void; share: () => void; pause: () => void
}) {
  const [tools, showTools] = useState(false)
  const legend = useRef<HTMLDialogElement>(null)
  const fitLabel = svg ? t('p6WholeWorld') : t('fitKnown')
  const action = (run: () => void) => () => { showTools(false); run() }
  return <div className="cmp-dock" role="group" aria-label={t('compare')}>
    <span className="seg" role="group" aria-label={t('p6Layout')}>
      {(['side', 'overlay'] as const).map(layout => {
        const name = layout === 'side' ? t('cmpSplit') : t('overlay')
        return <button key={layout} aria-label={name} title={name} aria-pressed={s.layout === layout}
          data-testid={'compare-' + layout} onClick={() => patch({ layout })}>
          <svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            {layout === 'side' ? <><rect x="1" y="2" width="7" height="14"/><rect x="12" y="2" width="7" height="14"/></>
              : <><rect x="1" y="1" width="13" height="11"/><rect x="6" y="6" width="13" height="11"/></>}
          </svg>
          <span>{name}</span>
        </button>
      })}
    </span>
    <button data-testid="compare-legend" aria-haspopup="dialog" onClick={() => { pause(); legend.current?.showModal() }}>{t('legend')}</button>
    <dialog className="folio cmp-legend" ref={legend} aria-label={t('cmpKeyTitle')}>
      <header><h2>{t('cmpKeyTitle')}</h2><button aria-label={t('close')} onClick={() => legend.current?.close()}>×</button></header>
      {children}
    </dialog>
    <CompareSummary t={t} entries={entries} names={names} single={single} regionalA={!s.figure && isLocalId(s.perspectiveId)} regionalB={!s.observerB?.figure && isLocalId(s.compareB)} onSelect={onSelect} pause={pause} />
    <button className="cmp-fit" data-testid="compare-fit" onClick={fit}>{fitLabel}</button>
    <button data-testid="compare-tools" aria-haspopup="dialog" aria-label={t('cmpTools')} title={t('cmpTools')} onClick={() => { pause(); showTools(true) }}>•••</button>
    <button data-testid="focus-map" aria-pressed={quiet} aria-label={t('p6FocusMap')} title={t('p6FocusMap')} onClick={onQuiet}>{quiet ? '↙' : '⛶'}</button>
    {tools && <Folio title={t('cmpTools')} closeLabel={t('close')} onClose={() => showTools(false)}>
      <div className="contents cmp-options">
        {(['A','B'] as const).map(side => <button key={side} onClick={action(() => editSide(side))}>{side} · {t('cmpObservers')}</button>)}
        <button data-testid="open-index" onClick={action(index)}>{t('overview')}</button>
        <button onClick={action(fit)}>{fitLabel}</button>
        {!svg && <>
          <button data-testid="toggle-fog" aria-pressed={fog} onClick={action(onFog)}>{t('fog')}</button>
          <button data-testid="toggle-globe" aria-pressed={globe} onClick={action(onGlobe)}>{t('globe')}</button>
        </>}
        <button onClick={action(share)}>{t('share')}</button>
        <button data-testid="cite-compare" onClick={action(cite)}>{t('citeBtn')}</button>
      </div>
    </Folio>}
  </div>
}

export function CompareHeader({ t, s, patch, data, lang, a, b, pause, openA, time, layers, editSide,
  placing, place, exit }: Pair & {
  data: Loaded; lang: Lang; a: Perspective; b: Perspective; placing: Side | null
  pause: () => void; openA: () => void; time: () => void; layers: () => void
  editSide: (side: Side) => void; place: (side: Side) => void; exit: () => void
}) {

  return <div className="cmp-header" role="group" aria-label={t('compare')}>
    <div className="cmp-pick">
      <button className="observer-tab" data-testid="edit-A" aria-haspopup="dialog" aria-label={'A · '+t('cmpObservers')} onClick={() => editSide('A')}>A</button>
      <button title={a.name} data-testid="choose-perspective" aria-haspopup="dialog" onClick={s.figure || isLocalId(s.perspectiveId) ? () => editSide('A') : openA}>{a.shortName} <span>⌄</span></button>
    </div>
    <button className="yearlink cmp-a-year" data-testid="expand-time" onClick={time} aria-haspopup="dialog">{formatYear(s.year)}</button>
    <ComparePartner {...{ t, s, patch, data, lang, b, pause, editSide }} />
    {(['A','B'] as const).map(side => {
      const label = side + ' · ' + t(viewer(s,side).figure ? 'fgMove' : 'fgPlace')
      return <button key={side} className={side === 'A' ? 'cmp-place' : 'cmp-index'} data-testid={side === 'A' ? 'figure-place' : 'figure-place-b'}
        aria-label={label} aria-pressed={placing === side} onClick={() => place(side)} title={label}>
        <svg width="16" height="19" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <circle cx="10" cy="5" r="3.5"/><path d="M4 20v-4a6 6 0 0 1 12 0v4z"/>
        </svg>{side}
      </button>
    })}
    <button className="cmp-layers" data-testid="open-layers" aria-label={t('p6MapLayers')} title={t('p6MapLayers')} onClick={layers} aria-haspopup="dialog">◫</button>
    <button className="cmp-exit" data-testid="compare-exit" aria-label={t('p6EndComparison')} title={t('p6EndComparison')} onClick={exit}>
      × <span>{t('p6EndComparison')}</span>
    </button>
  </div>
}
