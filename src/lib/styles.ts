import type { Resolution, CompareEntry, ResolvedFeature } from './resolve'
import { compareResolutions } from './resolve'
import { fillOpacity, PALETTE, type FeatureStyle, type Theme } from './palette'
import { drawTarget, type GeoCatalog } from './coverage'
import { localInk, continentInk } from './atlasWash'
import { yearsBetween } from './years'
import { isHorizon } from './modern'
import type { Coverage, Feature } from './types'

// Only the single-observer atlas uses the simplified key. Do not recalculate
// membership, stretch a local claim over its parent, or tint negative evidence.
export const atlasInk = { light: '#007267', dark: '#68dbbd' }
// Only the default model supplies this endpoint. Fade the ink as support
// runs out. Keep the final year selectable and preserve the original tier.
function witnessInk(f: ResolvedFeature, year: number) {
  const m = f.primary.claim.recon?.memory
  if (m?.witnessUntil == null) return 1
  const remaining = yearsBetween(year, m.witnessUntil)
  return .25 + .75 * remaining / Math.max(1, yearsBetween(m.lastYear, m.witnessUntil))
}

export function simpleAtlas(styles: Map<string, FeatureStyle>, res: Resolution, theme: Theme) {
  const ink = atlasInk[theme], result = new Map<string, FeatureStyle>()
  for (const [id, style] of styles) {
    const f = res.features.get(style.base)!
    const outline = style.unresolved || ['documented_unknown', 'misconception', 'legendary'].includes(f.cls)
    const broad = isHorizon(style.base)
    const weak = f.status !== 'documented' || style.dashed || f.cls === 'mentioned'
    const opacity = outline ? 0 : broad ? continentInk : localInk * witnessInk(f, res.year)
    result.set(id, { ...style, color: outline ? 'transparent' : ink, opacity,
      line: outline ? PALETTE[theme].landLine : 'transparent', dashed: false, pattern: '',
      tone: outline ? 'outline' : broad ? 'broad' : weak ? 'weak' : 'strong' })
  }
  return result
}

/** Partial coverage is drawn lighter AND with a dashed outline, so it never reads as a solid region of full knowledge. */
const COVER_FACTOR: Record<Coverage, number> = { full: 1, partial: 0.6, coastal: 0.7, point: 1, local: 0.7 }

/** Shapes that are approximations (not literal extents) are always drawn with a dashed outline so uncertainty is visible. */
const APPROX = new Set(['approximate_region', 'schematic_circle', 'coastline', 'route'])
export const isApproximate = (f?: Feature) => !!f?.geometryQuality && APPROX.has(f.geometryQuality)

/** Styles are keyed by the id of the geometry that is DRAWN (a coverage variant such as `gaul~coastal`), with `base` the feature id. */
export function styleResolution(res: Resolution, theme: Theme, features: Map<string, Feature> | undefined, cat: GeoCatalog): Map<string, FeatureStyle> {
  const pal = PALETTE[theme], out = new Map<string, FeatureStyle>()
  for (const [id, f] of res.features) {
    const color = pal[f.cls]
    const possible = f.status === 'possible' || f.status === 'lapsed'
    const community = f.via === 'community'
    const cov = f.primary.claim.coverage
    const t = drawTarget(id, cov, cat)
    if (f.status === 'reconstructed') {
      // A modelled estimate, never a record: its own colour, dashed outline, lighter fill; the weaker the estimate, the lighter and the more patterned.
      const probable = f.tier === 'probable'
      if (isHorizon(id)) {
        // A quiet base wash, below any more specific local evidence.
        out.set(t.id, { base: id, coverage: cov, color: pal.horizon, line: 'transparent',
          opacity: probable ? 0.6 : 0.36, pattern: '', dashed: false })
        continue
      }
      out.set(t.id, { base: id, coverage: cov, unresolved: false, color: pal.recon, line: pal.recon, opacity: (probable ? 0.34 : 0.2) * witnessInk(f, res.year), pattern: probable ? '' : 'recon', dashed: true })
      continue
    }
    out.set(t.id, {
      base: id, coverage: cov, unresolved: t.unresolved,
      color, line: color,
      opacity: t.unresolved ? 0 : possible ? 0.2 : fillOpacity(f.cls) * (COVER_FACTOR[cov ?? 'full'] ?? 1),
      pattern: f.cls === 'misconception' ? 'hatch' : f.cls === 'legendary' ? 'dots' : f.cls === 'documented_unknown' ? 'cross' : '',
      dashed: possible || community || t.narrowed || t.unresolved || cov === 'partial' || isApproximate(features?.get(id)),
    })
  }
  return out
}

/**
 * Overlay comparison. Each side's claim is first narrowed to the geometry its own coverage supports. Only when BOTH sides
 * resolve to the SAME drawn geometry is it drawn as shared. If the sides know the same named feature with a different extent
 * (A the coast, B the whole region) each is drawn on its own geometry and nothing is coloured "shared": knowing the same
 * name is not knowing the same extent, and no intersection is computed.
 */
export function styleCompare(a: Resolution, b: Resolution, theme: Theme, cat: GeoCatalog): { styles: Map<string, FeatureStyle>; state: Map<string, CompareEntry> } {
  const pal = PALETTE[theme], state = compareResolutions(a, b), styles = new Map<string, FeatureStyle>()
  const put = (t: ReturnType<typeof drawTarget>, kind: 'both' | 'onlyA' | 'onlyB', hatch: boolean, cov: Coverage | undefined) => {
    const color = pal[kind]
    styles.set(t.id, { base: t.baseId, coverage: cov, unresolved: t.unresolved, color, line: color, opacity: t.unresolved ? 0 : kind === 'both' ? 0.72 : 0.78, pattern: hatch ? 'hatch' : '', dashed: t.narrowed || t.unresolved || cov === 'partial' })
  }
  // Anything that rests on a modelled estimate is drawn lighter, dashed and with its own pattern: never as plainly as a record.
  const estimate = (id: string) => { const x = styles.get(id); if (x) styles.set(id, { ...x, opacity: Math.min(x.opacity, 0.4), pattern: 'recon', dashed: true }) }
  for (const [id, s] of state) {
    const fa: ResolvedFeature | undefined = a.features.get(id), fb: ResolvedFeature | undefined = b.features.get(id)
    const ca = fa?.primary.claim.coverage, cb = fb?.primary.claim.coverage
    const ta = fa ? drawTarget(id, ca, cat) : null, tb = fb ? drawTarget(id, cb, cat) : null
    if (s.state === 'both' && ta && tb) {
      // The same drawn shape is not proof of the same area: when the claims cover different extents it is drawn faint and dashed, never as plainly shared.
      if (ta.id === tb.id && !ta.unresolved && s.relation === 'same_feature_different_extent') { put(ta, 'both', false, ca); const x = styles.get(ta.id)!; styles.set(ta.id, { ...x, opacity: 0.35, dashed: true }) }
      else if (ta.id === tb.id && !ta.unresolved) put(ta, 'both', !s.sameClass, ca)
      else { put(ta, 'onlyA', false, ca); if (tb.id !== ta.id) put(tb, 'onlyB', false, cb) }
    } else if (s.state === 'onlyA' && ta) put(ta, 'onlyA', false, ca)
    else if (s.state === 'onlyB' && tb) put(tb, 'onlyB', false, cb)
    if (s.recon) { if (ta) estimate(ta.id); if (tb) estimate(tb.id) }
  }
  return { styles, state }
}

/** Short label for a resolved feature: the first historical name of the primary claim, else the modern name. */
export function labelFor(res: Resolution, featureNames: Map<string, string>): Map<string, string> {
  const out = new Map<string, string>()
  for (const [id, f] of res.features) out.set(id, (f.primary.claim.historicalName || featureNames.get(id) || id).split(' / ')[0])
  return out
}

/** Labels keyed by drawn id, so a label sits on the geometry that is actually drawn. */
export function labelsForStyles(styles: Map<string, FeatureStyle>, ...from: Map<string, string>[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const [id, s] of styles) { for (const m of from) { const l = m.get(s.base); if (l) { out.set(id, l); break } } }
  return out
}
