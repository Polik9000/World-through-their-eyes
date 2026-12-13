import { useState } from 'react'
import type { Perspective, PerspectiveType } from '../lib/types'
import { formatYear } from '../lib/years'
import { perspectiveExistsAt } from '../lib/resolve'
import type { Atlas } from '../lib/types'
import type { T } from '../i18n'

const GROUPS: { type: PerspectiveType; label: string; short: string }[] = [
  { type: 'aggregate', label: 'Aggregate', short: 'All peoples' }, { type: 'civilization', label: 'Civilizations & political entities', short: 'Civilizations' }, { type: 'community', label: 'Cultural communities', short: 'Communities' },
  { type: 'social_group', label: 'Social & professional groups', short: 'Groups' }, { type: 'individual', label: 'Historical individuals', short: 'Individuals' },
]
const GROUPS_CS: Record<PerspectiveType,{label:string;short:string}> = {
  aggregate:{label:'Souhrnné pohledy',short:'Všechny národy'},
  civilization:{label:'Civilizace a politické celky',short:'Civilizace'},
  community:{label:'Kulturní komunity',short:'Komunity'},
  social_group:{label:'Společenské a profesní skupiny',short:'Skupiny'},
  individual:{label:'Historické osobnosti',short:'Osobnosti'}
}
interface Props {
  t: T; atlas: Atlas; year: number; selected: string; onSelect: (id: string) => void; includeCommunity: boolean; includePossible: boolean
  onCommunity: (v: boolean) => void; onPossible: (v: boolean) => void; label?: string; hideToggles?: boolean
}
export default function PerspectivePanel(p: Props) {
  const cs = document.documentElement.lang === 'cs'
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
        {(['all', ...GROUPS.map((g) => g.type)] as const).map((k) => <button key={k} className={tf === k ? 'on' : ''} aria-pressed={tf === k} onClick={() => setTf(k)} data-type={k}>{k === 'all' ? p.t('filterAll') : (cs ? GROUPS_CS[k].short : GROUPS.find((g) => g.type === k)!.short)}</button>)}
      </div>
      {!any && <p className="note">{p.t('noPerspectiveMatch')}</p>}
      {GROUPS.map((g) => {
        const items = p.atlas.perspectives.filter((x) => x.type === g.type && match(x)).sort((a, b) => a.existsFrom - b.existsFrom)
        if (!items.length) return null
        return (
          <div key={g.type} className="persp-group">
            <h3>{cs ? GROUPS_CS[g.type].label : g.label}</h3>
            <ul>
              {items.map((x: Perspective) => {
                const here = perspectiveExistsAt(x, p.year, p.atlas)
                return (
                  <li key={x.id}>
                    <button className={`persp-item${x.id === p.selected ? ' on' : ''}${here ? '' : ' away'}`} aria-pressed={x.id === p.selected} onClick={() => p.onSelect(x.id)} data-id={x.id}>
                      <span className="pname">{x.name}</span>
                      <span className="pyears">{formatYear(x.existsFrom)} – {formatYear(x.existsTo)} · {nClaims(x.id)} {p.t('peCitations').replace('citations','claims')}{here ? '' : cs ? ' · přejít' : ' · jump'}</span>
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
