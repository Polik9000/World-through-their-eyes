import type { CompareEntry, CompareRelation } from '../lib/resolve'
import type { Key, T } from '../i18n'

/** Counts of each comparison relation, with the rule that absence of evidence is not ignorance. */
export default function CompareSummary({ t, entries, names }: { t: T; entries: Map<string, CompareEntry>; names: Map<string, string> }) {
  const by = new Map<CompareRelation, string[]>()
  for (const [id, e] of entries) by.set(e.relation, [...(by.get(e.relation) ?? []), names.get(id) ?? id])
  const order: CompareRelation[] = ['both_agree', 'both_differ', 'one_misconception_a', 'one_misconception_b', 'both_misconception', 'one_legendary_a', 'one_legendary_b', 'same_feature_different_extent', 'only_a', 'only_b', 'a_explicit_unknown', 'b_explicit_unknown']
  return (
    <section className="cmp-summary" aria-label={t('cmpHeading')} data-testid="compare-summary">
      <h3>{t('cmpHeading')}</h3>
      <ul>{order.filter((r) => by.has(r)).map((r) => <li key={r} data-rel={r}><b>{by.get(r)!.length}</b> {t(`rel_${r}` as Key)}<small>{by.get(r)!.slice(0, 6).join(', ')}{by.get(r)!.length > 6 ? '…' : ''}</small></li>)}</ul>
      <p className="note">{t('cmpNote')}</p>
    </section>
  )
}
