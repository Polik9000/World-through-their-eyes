import type { FeatureStyle } from './palette'

// A single ink layer. Paint opaque mask values, weakest first, so that the
// last value in an overlap is the maximum, never a sum of transparencies.
export const atlasOpacity = .74
export const maskLevel = (opacity: number) => Math.round(255 * opacity / atlasOpacity)
export const maskColor = (value: number) => `rgb(${value},0,0)`
export const edgeFloor = .36 // keep small islands and thin coastal strips visible
export const feather = 6 // nominal CSS pixels, independent of evidence strength

export function washAreas(styles: Map<string, FeatureStyle>, typeOf: (id: string) => string | undefined) {
  return [...styles].filter(([id, s]) => s.tone && s.tone !== 'outline' && s.opacity > 0 &&
    !s.unresolved && typeOf(id)?.endsWith('Polygon')).sort((a, b) => a[1].opacity - b[1].opacity)
}

export function inkRGB(hex: string) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
}
