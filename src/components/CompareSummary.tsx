import { useState } from 'react'
import type { CompareEntry, CompareRelation } from '../lib/resolve'
import type { Key, T } from '../i18n'
import { Folio } from './Folio'

const order: CompareRelation[] = [
  'both_agree', 'both_differ', 'one_misconception_a', 'one_misconception_b', 'both_misconception',
  'one_legendary_a', 'one_legendary_b', 'same_feature_different_extent', 'involves_reconstruction',
  'only_a', 'only_b', 'a_explicit_unknown', 'b_explicit_unknown',
]

/** Open the full list only on demand. A name leads to the evidence on the corresponding side. */
export default function CompareSummary({ t, entries, names, onSelect, single, regionalA, regionalB, pause }: {
  t: T; entries: Map<string, CompareEntry>; names: Map<string, string>; single: boolean
  regionalA: boolean; regionalB: boolean
  onSelect: (id: string, side: 'A' | 'B') => void; pause: () => void
}) {
  const [open, setOpen] = useState(false)
  const by = new Map<CompareRelation, string[]>()
  if (open) for (const [id, e] of entries) {
    if (!by.has(e.relation)) by.set(e.relation, [])
    by.get(e.relation)!.push(id)
  }
  return <>
    <button type="button" className="cmp-open-summary" data-testid="compare-toggle" aria-haspopup="dialog"
      aria-expanded={open} onClick={() => { pause(); setOpen(true) }}>{t('cmpSummary')} <span>({entries.size})</span></button>
    {open && <Folio title={t('cmpHeading')} closeLabel={t('close')} onClose={() => setOpen(false)}>
      <section data-testid="compare-summary" className="cmp-relations">
        {single && <p className="warn">{t('cmpSingle')}</p>}
        {regionalA && <p className="note">{t('cmpRegionHintA')}</p>}
        {regionalB && <p className="note">{t('cmpRegionHint')}</p>}
        <p className="note">{t('cmpNote')}</p>
        {order.filter(r => by.has(r)).map(r => <section key={r} data-rel={r}>
          <h3>{t(`rel_${r}` as Key)} ({by.get(r)!.length})</h3>
          {by.get(r)!.map(id => {
            const side = entries.get(id)?.state === 'onlyB' ? 'B' : 'A'
            return <button key={id} data-side={side} onClick={() => { setOpen(false); onSelect(id, side) }}>
              {names.get(id) ?? id} ↗
            </button>
          })}
        </section>)}
      </section>
    </Folio>}
  </>
}
