import type { FeatureStyle } from './palette'

// A single ink layer. Paint opaque mask values, weakest first, so that the
// last value in an overlap is the maximum, never a sum of transparencies.
export const localInk = .48
export const continentInk = .25
export const maskLevel = (opacity: number) => Math.round(255 * opacity / localInk)
// Feather the base and the extra local ink independently. Otherwise a
// convex corner of a local area can fade below the surrounding continent.
export function maskColor(value: number) {
  const base = Math.min(value, maskLevel(continentInk))
  return 'rgb(' + base + ',' + (value - base) + ',0)'
}
export const edgeFloor = .24 // keep small islands and thin coastal strips visible
export const feather = 10 // nominal CSS pixels, independent of evidence strength

export function washAreas(styles: Map<string, FeatureStyle>, typeOf: (id: string) => string | undefined) {
  return [...styles].filter(([id, s]) => s.tone && s.tone !== 'outline' && s.opacity > 0 &&
    !s.unresolved && typeOf(id)?.endsWith('Polygon')).sort((a, b) => a[1].opacity - b[1].opacity)
}

export function inkRGB(hex: string) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
}
