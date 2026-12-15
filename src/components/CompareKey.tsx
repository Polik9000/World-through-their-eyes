import type { CompareEntry, Resolution } from '../lib/resolve'
import { CLASS_KEYS, type Theme } from '../lib/palette'
import type { Key, T } from '../i18n'
import { Swatch } from './Legend'

/** The key of a comparison, built from what is actually drawn: A and B by name and year, and only the kinds of shading present in these two maps. */
export default function CompareKey({ t, theme, overlay, nameA, nameB, yearA, yearB, entries, resA, resB }: {
  t: T; theme: Theme; overlay: boolean; nameA: string; nameB: string; yearA: string; yearB: string
  entries: Map<string, CompareEntry> | null; resA: Resolution; resB: Resolution | null
}) {
  const rel = (r: string) => [...(entries?.values() ?? [])].some((e) => e.relation === r)
  const has = (st: string) => [...(entries?.values() ?? [])].some((e) => e.state === st)
  const present = (r: Resolution | null) => CLASS_KEYS.filter((c) => r && [...r.features.values()].some((f) => f.cls === c))
  return (
    <section className="cmp-key" data-testid="compare-key" data-layout={overlay ? 'overlay' : 'side'} aria-label={t('cmpKeyTitle')}>
      {overlay ? (
        <ul>
          <li data-key="onlyA"><Swatch cls="onlyA" theme={theme} />{t('cmpKeyOnlyA').replace('{name}', nameA).replace('{year}', yearA)}</li>
          <li data-key="onlyB"><Swatch cls="onlyB" theme={theme} />{t('cmpKeyOnlyB').replace('{name}', nameB).replace('{year}', yearB)}</li>
          {has('both') && <li data-key="both"><Swatch cls="both" theme={theme} />{t('cmpKeyBoth')}</li>}
          {(rel('both_differ') || rel('one_misconception_a') || rel('one_misconception_b') || rel('both_misconception') || rel('one_legendary_a') || rel('one_legendary_b')) && <li data-key="differ"><Swatch cls="misconception" theme={theme} />{t('cmpKeyDiffer')}</li>}
          {rel('same_feature_different_extent') && <li data-key="extent"><span className="swatch extent" aria-hidden />{t('cmpKeyExtent')}</li>}
          <li data-key="grey"><Swatch cls="fog" theme={theme} />{t('cmpKeyGrey')}</li>
        </ul>
      ) : (
        <>
          <p className="note">{t('cmpKeySide').replace('{a}', `${nameA}, ${yearA}`).replace('{b}', `${nameB}, ${yearB}`)}</p>
          {([['A', resA], ['B', resB]] as const).map(([k, r]) => (
            <ul key={k} data-pane={k}>{present(r).map((c) => <li key={c}><Swatch cls={c} theme={theme} />{k} · {t(`cls_${c}` as Key)}</li>)}<li><Swatch cls="fog" theme={theme} />{k} · {t('cls_no_evidence')}</li></ul>
          ))}
        </>
      )}
      <p className="note">{t('cmpKeyGeom')}</p>
    </section>
  )
}
