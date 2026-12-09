import type { Resolution, CompareEntry } from './resolve'
import { compareResolutions } from './resolve'
import { fillOpacity, PALETTE, type FeatureStyle, type Theme } from './palette'
import type { Coverage, Feature } from './types'

const COVER_FACTOR: Record<Coverage, number> = { full: 1, partial: 0.78, coastal: 0.7, point: 1, local: 0.42 }

/** Shapes that are approximations (not literal extents) are always drawn with a dashed outline so uncertainty is visible. */
const APPROX = new Set(['approximate_region', 'schematic_circle', 'coastline', 'route'])
export const isApproximate = (f?: Feature) => !!f?.geometryQuality && APPROX.has(f.geometryQuality)

export function styleResolution(res: Resolution, theme: Theme, features?: Map<string, Feature>): Map<string, FeatureStyle> {
  const pal = PALETTE[theme], out = new Map<string, FeatureStyle>()
  for (const [id, f] of res.features) {
    const color = pal[f.cls]
    const possible = f.status === 'possible' || f.status === 'lapsed'
    const community = f.via === 'community'
    const factor = COVER_FACTOR[f.primary.claim.coverage] ?? 1
    out.set(id, {
      coverage: f.primary.claim.coverage,
      color, line: color,
      opacity: possible ? 0.2 : fillOpacity(f.cls) * factor,
      pattern: f.cls === 'misconception' ? 'hatch' : f.cls === 'legendary' ? 'dots' : f.cls === 'documented_unknown' ? 'cross' : '',
      dashed: possible || community || isApproximate(features?.get(id)),
    })
  }
  return out
}

export function styleCompare(a: Resolution, b: Resolution, theme: Theme): { styles: Map<string, FeatureStyle>; state: Map<string, CompareEntry> } {
  const pal = PALETTE[theme], state = compareResolutions(a, b), styles = new Map<string, FeatureStyle>()
  for (const [id, s] of state) {
    const color = pal[s.state]
    styles.set(id, { color, line: color, opacity: s.state === 'both' ? 0.72 : 0.78, pattern: s.state === 'both' && !s.sameClass ? 'hatch' : '', dashed: false })
  }
  return { styles, state }
}

/** Short label shown on the map for a resolved feature: the first historical name of the primary claim, else the modern name. */
export function labelFor(res: Resolution, featureNames: Map<string, string>): Map<string, string> {
  const out = new Map<string, string>()
  for (const [id, f] of res.features) out.set(id, (f.primary.claim.historicalName || featureNames.get(id) || id).split(' / ')[0])
  return out
}
