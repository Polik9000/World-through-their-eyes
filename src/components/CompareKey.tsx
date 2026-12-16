import type { CompareEntry, Resolution } from '../lib/resolve'
import { CLASS_KEYS, PALETTE, type FeatureStyle, type Theme } from '../lib/palette'
import type { Key, T } from '../i18n'
import { Swatch } from './Legend'

/** What the overlay comparison actually draws, read from the styles themselves (not from the comparison relations). */
export function overlayKinds(styles: Map<string, FeatureStyle>, theme: Theme) {
  const pal = PALETTE[theme], estimated = [...styles.values()].some((s) => s.opacity > 0 && s.pattern === 'recon'), all = [...styles.values()].filter((s) => s.opacity > 0 && s.pattern !== 'recon')
  const withColor = (c: string) => all.filter((s) => s.color === c)
  const both = withColor(pal.both)
  // Same name and drawing but different extent: one shared shape, faint and dashed. Hatched "both": same extent, understood differently.
  const extentFaint = both.filter((s) => s.dashed && s.opacity < 0.5)
  const bothDiffer = both.filter((s) => s.pattern === 'hatch')
  const bothPlain = both.filter((s) => !extentFaint.includes(s) && !bothDiffer.includes(s))
  // Same feature drawn on two different shapes: one style per side with the same base, A and B coloured, nothing shared.
  const sideOf = (s: FeatureStyle) => (s.color === pal.onlyA ? 'A' : s.color === pal.onlyB ? 'B' : '')
  const bases = new Map<string, Set<string>>()
  for (const s of all) { const k = sideOf(s); if (k) bases.set(s.base, (bases.get(s.base) ?? new Set()).add(k)) }
  const separate = [...bases.values()].some((v) => v.size === 2)
  return { estimate: estimated, onlyA: withColor(pal.onlyA).length > 0, onlyB: withColor(pal.onlyB).length > 0, both: bothPlain.length > 0, differ: bothDiffer.length > 0, extent: extentFaint.length > 0, separate }
}
/** Knowledge classes that are really drawn in one pane of the side-by-side layout. */
export function paneClasses(styles: Map<string, FeatureStyle>, res: Resolution | null) {
  const out = new Set<string>()
  for (const s of styles.values()) if (s.opacity > 0) { const f = res?.features.get(s.base); if (f && f.status !== 'reconstructed') out.add(f.cls) }
  return CLASS_KEYS.filter((c) => out.has(c))
}
/** Is a modelled estimate (reconstructed local perspective) drawn in this pane? */
export const paneHasEstimate = (styles: Map<string, FeatureStyle>, res: Resolution | null) => [...styles.values()].some((s) => s.opacity > 0 && res?.features.get(s.base)?.status === 'reconstructed')

/** The key of a comparison, built from what is actually drawn: A and B by name and year, and only the shadings present in these two maps. The old general legend is not shown beside it. */
export default function CompareKey({ t, theme, overlay, nameA, nameB, yearA, yearB, entries, resA, resB, stylesA, stylesB }: {
  t: T; theme: Theme; overlay: boolean; nameA: string; nameB: string; yearA: string; yearB: string
  entries: Map<string, CompareEntry> | null; resA: Resolution; resB: Resolution | null
  /** Overlay: the combined styles (stylesA). Side by side: one set per pane. */
  stylesA: Map<string, FeatureStyle>; stylesB: Map<string, FeatureStyle>
}) {
  const pal = PALETTE[theme]
  const explicitUnknown = [...(entries?.values() ?? [])].some((e) => e.relation === 'a_explicit_unknown' || e.relation === 'b_explicit_unknown')
  const k = overlay ? overlayKinds(stylesA, theme) : null
  const hatchSwatch = <span className="swatch" aria-hidden style={{ background: `repeating-linear-gradient(45deg,transparent 0 3px,${pal.pattern} 3px 4px),${pal.both}`, borderColor: pal.both }} />
  const dashSwatch = <span className="swatch extent" aria-hidden style={{ borderColor: pal.both, background: pal.both, opacity: 0.35, borderStyle: 'dashed' }} />
  return (
    <section className="cmp-key" data-testid="compare-key" data-layout={overlay ? 'overlay' : 'side'} aria-label={t('cmpKeyTitle')}>
      {k ? (
        <ul>
          {k.onlyA && <li data-key="onlyA"><Swatch cls="onlyA" theme={theme} />{t('cmpKeyOnlyA').replace('{name}', nameA).replace('{year}', yearA)}</li>}
          {k.onlyB && <li data-key="onlyB"><Swatch cls="onlyB" theme={theme} />{t('cmpKeyOnlyB').replace('{name}', nameB).replace('{year}', yearB)}</li>}
          {k.both && <li data-key="both"><Swatch cls="both" theme={theme} />{t('cmpKeyBoth')}</li>}
          {k.differ && <li data-key="differ">{hatchSwatch}{t('cmpKeyDiffer')}</li>}
          {k.extent && <li data-key="extent">{dashSwatch}{t('cmpKeyExtent')}</li>}
          {k.separate && <li data-key="separate"><Swatch cls="onlyA" theme={theme} /><Swatch cls="onlyB" theme={theme} />{t('cmpKeySeparate')}</li>}
          {k.estimate && <li data-key="estimate"><Swatch cls="recon" theme={theme} />{t('cmpKeyEstimate')}</li>}
          <li data-key="grey"><Swatch cls="fog" theme={theme} />{t('cmpKeyGrey')}</li>
        </ul>
      ) : (
        <>
          <p className="note">{t('cmpKeySide').replace('{a}', `${nameA}, ${yearA}`).replace('{b}', `${nameB}, ${yearB}`)}</p>
          {([['A', paneClasses(stylesA, resA)], ['B', paneClasses(stylesB, resB)]] as const).map(([p, cls]) => (
            <ul key={p} data-pane={p}>{cls.map((c) => <li key={c} data-key={c}><Swatch cls={c} theme={theme} />{p} · {t(`cls_${c}` as Key)}</li>)}{paneHasEstimate(p === 'A' ? stylesA : stylesB, p === 'A' ? resA : resB) && <li data-key="estimate"><Swatch cls="recon" theme={theme} />{p} · {t('cmpKeyEstimate')}</li>}<li><Swatch cls="fog" theme={theme} />{p} · {t('cls_no_evidence')}</li></ul>
          ))}
        </>
      )}
      {explicitUnknown && <p className="note" data-key="explicit-unknown">{t('cmpKeyUnknown')}</p>}
      <p className="note">{t('legendCoverage')}</p>
      <p className="note">{t('cmpKeyGeom')}</p>
    </section>
  )
}
