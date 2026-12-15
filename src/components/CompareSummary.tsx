import { useState } from 'react'
import type { CompareEntry, CompareRelation } from '../lib/resolve'
import type { Key, T } from '../i18n'

/** Counts of each comparison relation, with the rule that absence of evidence is not ignorance. Collapsed to a chip by default so it never hides the maps. */
export default function CompareSummary({ t, entries, names }: { t: T; entries: Map<string, CompareEntry>; names: Map<string, string> }) {
  const [open, setOpen] = useState(false)
  const by = new Map<CompareRelation, string[]>()
  for (const [id, e] of entries) by.set(e.relation, [...(by.get(e.relation) ?? []), names.get(id) ?? names.get(id.split('~')[0]) ?? id.split('~')[0].replace(/-/g, ' ')])
  const order: CompareRelation[] = ['both_agree', 'both_differ', 'one_misconception_a', 'one_misconception_b', 'both_misconception', 'one_legendary_a', 'one_legendary_b', 'same_feature_different_extent', 'involves_reconstruction', 'only_a', 'only_b', 'a_explicit_unknown', 'b_explicit_unknown']
  return (
    <section className={`cmp-summary${open ? ' open' : ''}`} aria-label={t('cmpHeading')} data-testid="compare-summary">
      <button type="button" className="cmp-toggle" data-testid="compare-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? `× ${t('cmpHide')}` : `${t('cmpShow')} (${entries.size})`}</button>
      {open && <>
        <h3>{t('cmpHeading')}</h3>
        <ul>{order.filter((r) => by.has(r)).map((r) => <li key={r} data-rel={r}><b>{by.get(r)!.length}</b> {t(`rel_${r}` as Key)}<small>{by.get(r)!.slice(0, 6).join(', ')}{by.get(r)!.length > 6 ? '…' : ''}</small></li>)}</ul>
        <p className="note">{t('cmpNote')}</p>
      </>}
    </section>
  )
}
