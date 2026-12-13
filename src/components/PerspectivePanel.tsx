import { useState } from 'react'
import type { Perspective, PerspectiveType } from '../lib/types'
import { formatYear } from '../lib/years'
import { perspectiveExistsAt } from '../lib/resolve'
import type { Atlas } from '../lib/types'
import type { T, Key } from '../i18n'

const GROUPS: { type: PerspectiveType; label: string; short: string }[] = [
  { type: 'aggregate', label: 'Aggregate', short: 'All peoples' }, { type: 'civilization', label: 'Civilizations & political entities', short: 'Civilizations' }, { type: 'community', label: 'Cultural communities', short: 'Communities' },
  { type: 'social_group', label: 'Social & professional groups', short: 'Groups' }, { type: 'individual', label: 'Historical individuals', short: 'Individuals' },
]
interface Props {
  t: T; atlas: Atlas; year: number; selected: string; onSelect: (id: string) => void; includeCommunity: boolean; includePossible: boolean
  onCommunity: (v: boolean) => void; onPossible: (v: boolean) => void; label?: string; hideToggles?: boolean
}
export default function PerspectivePanel(p: Props) {
  const sel = p.atlas.perspectives.find((x) => x.id === p.selected)
  const [q, setQ] = useState('')
  const [tf, setTf] = useState<PerspectiveType | 'all'>('all')
  const nClaims = (id: string) => p.atlas.claims.reduce((n, c) => n + (c.perspectiveId === id ? 1 : 0), 0)
  const match = (x: Perspective) => (tf === 'all' || x.type === tf) && (!q.trim() || `${x.name} ${x.shortName} ${x.description}`.toLowerCase().includes(q.trim().toLowerCase()))
  const any = p.atlas.perspectives.some(match)
  return (
    <nav className="persp" aria-label={p.label ?? p.t('perspectives')}>
      <input className="persp-filter" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={p.t('filterPerspectives')} aria-label={p.t('filterPerspectives')} />
      <div className="persp-types" role="group" aria-label={p.t('filterByType')}>
        {(['all', ...GROUPS.map((g) => g.type)] as const).map((k) => <button key={k} className={tf === k ? 'on' : ''} aria-pressed={tf === k} onClick={() => setTf(k)} data-type={k}>{k === 'all' ? p.t('filterAll') : p.t(`p6Persp_${k}_short` as Key)}</button>)}
      </div>
      {!any && <p className="note">{p.t('noPerspectiveMatch')}</p>}
      {GROUPS.map((g) => {
        const items = p.atlas.perspectives.filter((x) => x.type === g.type && match(x)).sort((a, b) => a.existsFrom - b.existsFrom)
        if (!items.length) return null
        return (
          <div key={g.type} className="persp-group">
            <h3>{p.t(`p6Persp_${g.type}_label` as Key)}</h3>
            <ul>
              {items.map((x: Perspective) => {
                const here = perspectiveExistsAt(x, p.year, p.atlas)
                return (
                  <li key={x.id}>
                    <button className={`persp-item${x.id === p.selected ? ' on' : ''}${here ? '' : ' away'}`} aria-pressed={x.id === p.selected} onClick={() => p.onSelect(x.id)} data-id={x.id}>
                      <span className="pname">{x.name}</span>
                      <span className="pyears">{formatYear(x.existsFrom)} – {formatYear(x.existsTo)} · {nClaims(x.id)} {p.t('peCitations').replace('citations','claims')}{here ? '' : ' · '+p.t('p6Jump')}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      {!p.hideToggles && (
        <div className="persp-opts">
          {!!sel?.communityIds?.length && (
            <label title={p.t('includeCommunityHint')}><input type="checkbox" checked={p.includeCommunity} onChange={(e) => p.onCommunity(e.target.checked)} /> {p.t('includeCommunity')}<small>{p.t('includeCommunityHint')}</small></label>
          )}
          <label title={p.t('showPossibleHint')}><input type="checkbox" checked={p.includePossible} onChange={(e) => p.onPossible(e.target.checked)} /> {p.t('showPossible')}<small>{p.t('showPossibleHint')}</small></label>
        </div>
      )}
    </nav>
  )
}
