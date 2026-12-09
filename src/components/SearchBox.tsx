import { useMemo, useState } from 'react'
import type { Atlas } from '../lib/types'
import { buildSearchIndex, search } from '../lib/search'
import type { T } from '../i18n'

export default function SearchBox({ t, atlas, perspectiveId, onPick }: { t: T; atlas: Atlas; perspectiveId: string; onPick: (featureId: string) => void }) {
  const idx = useMemo(() => buildSearchIndex(atlas), [atlas])
  const [q, setQ] = useState(''), [open, setOpen] = useState(false), [active, setActive] = useState(0)
  const hits = useMemo(() => search(idx, q, perspectiveId), [idx, q, perspectiveId])
  const pick = (i: number) => { const h = hits[i]; if (!h) return; onPick(h.featureId); setQ(''); setOpen(false) }
  return (
    <div className="search" role="search">
      <input type="search" value={q} placeholder={t('searchPlaceholder')} aria-label={t('search')} role="combobox" aria-expanded={open && hits.length > 0} aria-controls="search-list" aria-autocomplete="list"
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(hits.length - 1, a + 1)) } else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) } else if (e.key === 'Enter') pick(active); else if (e.key === 'Escape') { setOpen(false); setQ('') } }} />
      {open && hits.length > 0 && (
        <ul id="search-list" className="search-list" role="listbox">
          {hits.map((h, i) => (
            <li key={h.featureId} role="option" aria-selected={i === active} className={i === active ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); pick(i) }}>
              <strong>{h.matched}</strong>{h.matched !== h.label && <span> · {h.label}</span>}
              {h.perspectiveIds.length > 0 && <small>{h.perspectiveIds.map((id) => atlas.perspectives.find((p) => p.id === id)?.shortName ?? id).join(', ')}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
