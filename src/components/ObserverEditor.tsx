import { analytics } from '../lib/analytics'
import { useState } from 'react'
import type { FigurePos } from '../lib/figure'
import type { Lang, T } from '../i18n'
import { copyViewer, editViewer, linkable, swapViewers, viewer, type Side, type Viewer } from '../lib/comparison'
import type { Loaded } from '../lib/data'
import { ROLES, type RoleId } from '../lib/roles'
import { localIdOf, perspectiveFor } from '../lib/local'
import type { ResolvedViewer } from '../lib/resolveViewer'
import { txt } from '../lib/settlement'
import type { AppState } from '../lib/urlstate'
import { formatYear } from '../lib/years'
import Coordinates from './Coordinates'
import { Folio } from './Folio'
import { YearField } from './Timeline'

type Props = {
  s: AppState; t: T; lang: Lang; data: Loaded; side: Side; resolved: ResolvedViewer
  update: (fn: (s: AppState) => AppState) => void
  onCoordinates: (point: FigurePos) => void
  select: (side: Side) => void; close: () => void; place: () => void; share: () => void
}

export default function ObserverEditor({ s, t, lang, data, side, resolved, update, select, onCoordinates, close, place, share }: Props) {
  const v = viewer(s, side), other = side === 'A' ? 'B' : 'A'
  const { result, point, persp } = resolved
  const change = (patch: Partial<Viewer>) => update(old => editViewer(old, side, patch))
  const labels = { figure: t('locationTitle'), role: t('fgRole'), access: t('fgAccess'), evidence: t('fgEvidenceMode'), diffusion: t('fgDiffusion') }
  const links = s.links ?? []
  const docs = data.atlas.perspectives
  const regions = data.settlement.zones.filter(z => localIdOf(z.id) === v.perspectiveId || (v.year >= z.from && v.year <= z.to))
    .map(z => perspectiveFor(z, data.settlement, lang)).sort((a,b) => a.shortName.localeCompare(b.shortName, lang))
  const options = (list: typeof docs) => list.map(p => <option key={p.id} value={p.id}>{p.shortName}</option>)
  const choose = (id: string) => {
    if (id === 'auto' || id.startsWith('pin:')) change({ figureLock: id === 'auto' ? null : id.slice(4) })
    else change({ perspectiveId: id, figure: null, figureLock: null })
  }
  const n = result?.nearest
  const [move, setMove] = useState<{ side: Side; from: FigurePos; to: FigurePos } | null>(null)
  return <Folio title={t('cmpObservers')} closeLabel={t('close')} onClose={close}>
    <section className="observer-editor" data-testid="observer-editor">
      <div className="viewer-actions">
        {(['A','B'] as const).map(id => <button key={id} aria-pressed={id === side} onClick={() => select(id)}>
          {id} · {formatYear(viewer(s,id).year)}
        </button>)}
        <button data-testid="swap-observers" onClick={() => update(swapViewers)}>⇄ {t('cmpSwap')}</button>
      </div>
      <div key={side} className="viewer-fields">
        <h3>{side} · {persp?.shortName}</h3>
        <div className="viewer-actions">
          <button className="primary" data-testid="observer-place" onClick={place}>{t(v.figure ? 'fgMove' : 'fgPlace')}</button>
          {v.figure && <button data-testid="observer-remove" onClick={() => change({ figure: null, figureLock: null })}>{t('fgRemove')}</button>}
        </div>
        <Coordinates key={JSON.stringify(v.figure)} t={t} pos={v.figure} onPlace={onCoordinates} />
        {point && result && result.located.status !== 'ok' && <div role="status" className="note">
          {txt(result.located.reason, lang)}
          {n && n.km <= 8 && v.figure && <button data-testid="move-nearby" onClick={() => {
            const to = { lat:n.lat, lon:n.lon }
            setMove({ side, from:v.figure!, to })
            analytics.place(data, to)
            change({ figure: to, figureLock:null })
          }}>
            {t('fgGoNearest').replace('{km}', String(n.km))} · {n.lat.toFixed(4)}, {n.lon.toFixed(4)}
          </button>}
        </div>}
        {move?.side === side && move.to === v.figure && <button data-testid="undo-nearby" onClick={() => {
          change({ figure: move.from, figureLock:null })
          setMove(null)
        }}>{t('fgUndo')} · {move.from.lat.toFixed(4)}, {move.from.lon.toFixed(4)}</button>}
        <label>{t('p6HistoricalPerspective')}
          <select data-testid="observer-perspective" value={point ? (resolved.lock ? 'pin:' + resolved.lock : 'auto') : v.perspectiveId}
            onChange={e => choose(e.target.value)}>
            {result && <optgroup label={t('cmpPoint')}>
              <option value="auto">{t('fgAutoBadge')} · {result.located.status === 'ok' ? txt(result.located.primary.name, lang) : t('fgNoPerspShort')}</option>
              {result.candidates.map(z => <option key={z.id} value={'pin:' + localIdOf(z.id)}>{txt(z.name,lang)}</option>)}
            </optgroup>}
            <optgroup label={t('cmpDocumented')}>{options(docs)}</optgroup>
            <optgroup label={t('cmpRegion')}>{options(regions)}</optgroup>
          </select>
        </label>
        {v.figure && <small>{t('cmpChooseHint')}</small>}
        <div className="viewer-actions">
          <YearField t={t} id="observer-year" year={v.year} onYear={year => { analytics.year(year); change({year}) }} />
          <label><input type="checkbox" checked={s.linkDates} onChange={() => update(old => ({
            ...old, linkDates: !old.linkDates, year: viewer(old,side).year, yearB: viewer(old,side).year,
          }))} />{t('linkDates')}</label>
        </div>
        <label>{t('fgRole')}<select data-testid="observer-role" value={v.role} onChange={e => { analytics.role(e.target.value); change({ role: e.target.value as RoleId }) }}>
          {ROLES.map(r => <option key={r} value={r}>{t(`fgRole_${r}`)}</option>)}
        </select></label>
        <label>{t('fgAccess')}<select data-testid="observer-access" value={v.access} onChange={e => change({ access: e.target.value as Viewer['access'] })}>
          <option value="baseline">{t('fgBaseline')}</option><option value="restricted">{t('fgRestricted')}</option><option value="connected">{t('fgConnected')}</option>
        </select></label>
        <label>{t('fgEvidenceMode')}<select data-testid="observer-evidence" value={v.evidence} onChange={e => change({ evidence: e.target.value as Viewer['evidence'] })}>
          <option value="reconstruction">{t('fgEvRecon')}</option><option value="attested">{t('fgEvAttested')}</option>
        </select></label>
        <label><input type="checkbox" data-testid="observer-diffusion" checked={v.diffusion} onChange={() => change({ diffusion: !v.diffusion })} />{t('fgDiffusion')}</label>
        <small>{t(!point && !resolved.obs ? 'cmpLocalHint' : v.evidence === 'attested' ? 'fgEvAttestedHint' : v.diffusion ? 'fgDiffusionOn' : 'fgDiffusionOff')}</small>
      </div>
      <details>
        <summary>{t('cmpSync')} · {links.length}</summary>
        <p className="note">{t('cmpSyncHint').replace('{side}',side)}</p>
        {linkable.map(k => <label key={k}><input type="checkbox" data-testid={'sync-' + k} checked={links.includes(k)}
          onChange={() => update(old => editViewer(old, side, {}, links.includes(k) ? links.filter(l => l !== k) : [...links,k]))} />{labels[k]}</label>)}
      </details>
      <div className="viewer-actions viewer-footer">
        <button data-testid="copy-observer" onClick={() => { update(old => copyViewer(old,side)); select(other) }}>{t('cmpCopy')} {side} → {other}</button>
        <button data-testid="share-observers" onClick={() => { close(); share() }}>{t('share')}</button>
        <button onClick={close}>{t('cmpMaps')}</button>
      </div>
    </section>
  </Folio>
}
