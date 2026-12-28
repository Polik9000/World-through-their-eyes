import { geoContains, geoDistance, geoOrthographic, geoProjection } from 'd3-geo'
import { erdapfel, historicalPins } from '../../data/behaim'
import { isLand, type Land } from './settlement'
import type { Point } from './worldview'

// Text of I.12 in McCrindle p. 21, not the slightly different table in n. 17.
// Modern control points are rounded editorial references. They are NOT
// precise identifications, especially of Issus. Measure longitude, not km.
export const stations = [
  { name: 'Calpe', lon: -5.35, lat: 36.14, delta: 0 },
  { name: 'Caralis', lon: 9.12, lat: 39.2, delta: 25 },
  { name: 'Lilybaeum', lon: 12.43, lat: 37.8, delta: 4.5 },
  { name: 'Pachynus', lon: 15.13, lat: 36.7, delta: 3 },
  { name: 'Taenarus', lon: 22.48, lat: 36.39, delta: 10 },
  { name: 'Rhodos', lon: 28.22, lat: 36.44, delta: 8.25 },
  { name: 'Issus', lon: 36.15, lat: 36.7, delta: 11.25 },
]
export const distances = stations.map((_, i) => stations.slice(0, i + 1).reduce((sum, s) => sum + s.delta, 0))

/** Piecewise affine in space only. The output is east of Calpe in drawing
 * degrees. Just outside the anchors resume unit slope for the map margins. */
export function eastOfCalpe(lon: number, modern = false) {
  if (modern || lon <= stations[0].lon) return lon - stations[0].lon
  for (let i = 1; i < stations.length; i++) {
    const { lon: right, delta } = stations[i], left = stations[i - 1].lon
    if (lon <= right) return distances[i - 1] + (lon - left) / (right - left) * delta
  }
  return distances.at(-1)! + lon - stations.at(-1)!.lon
}

export const medX = (lon: number, modern = false) => 92 + 12.4 * eastOfCalpe(lon, modern)
export function medProjection(modern: boolean) {
  const deg = 180 / Math.PI
  // Subtract the projection centre (longitude 0) as d3-geo recentres it.
  // Leave identical space per degree and an identical western margin on both sides.
  return geoProjection((lambda, phi) => [medX(lambda * deg, modern), 16 * phi * deg])
    .scale(1).translate([medX(0, modern), 814]).precision(.35)
    .clipExtent([[14, 25], [medX(stations.at(-1)!.lon, modern) + 77, 422]])
}
export const medDetails = [0, 2, 6]
export function legDetail(leg: number) {
  return leg < 2 ? 0 : leg < 4 ? 1 : 2
}

export function sphere(meridian: number) {
  return geoOrthographic().rotate([-meridian, -12, 0]).translate([360, 330]).scale(297).precision(.65)
}
export function spherePoint(meridian: number, p: Point): Point | null {
  return geoDistance([meridian, 12], p) < Math.PI / 2 ? sphere(meridian)(p) : null
}
export function globePins(meridian: number) {
  return historicalPins.map(p => spherePoint(meridian, p))
}

// A teaching device in two *different* drawing spaces. It cannot return
// distances, voyages or historical coordinates for real places.
export const probeLatitude = 25
export function sampleGlobes(land: Land, turn: number) {
  return {
    sketch: geoContains(erdapfel, [turn, probeLatitude]),
    today: isLand(land, {lon:turn, lat:probeLatitude}),
  }
}

// Taylor, Viṣṇu Purāṇa 2.2.5–7 and 2.4. The indexing is attested. A radial
// interpretation of width, treating the first radius as one unit, is our choice.
export const lands = ['Jambū', 'Plakṣa', 'Śālmala', 'Kuśa', 'Krauñca', 'Śāka', 'Puṣkara']
export const seas = {
  en: ['salt water', 'syrup', 'wine', 'ghee', 'whey', 'milk', 'fresh water'],
  cs: ['slaná voda', 'sirup', 'víno', 'přepuštěné máslo', 'syrovátka', 'mléko', 'sladká voda'],
}
export function rings(doubling: boolean) {
  const widths = lands.map((_, i) => doubling ? 2 ** i : 1)
  const scale = 284 / (2 * widths.reduce((a, b) => a + b))
  let inner = 0
  return widths.map(w => {
    const land = inner + w * scale, sea = land + w * scale
    const band = { inner, land, sea }
    inner = sea
    return band
  })
}

export interface Camera { x: number; y: number; k: number }
export const overview: Camera = { x: .5, y: .5, k: 1 }
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export function camera(k: number, x: number, y: number): Camera {
  k = clamp(k, 1, 6)
  const edge = .5 / k
  return { k, x: clamp(x, edge, 1 - edge), y: clamp(y, edge, 1 - edge) }
}
export function focusPin(k: number, pin: Point | null, [w, h]: Point) {
  return pin ? camera(k, pin[0] / w, pin[1] / h) : camera(k, .5, .5)
}
export function screenPoint(p: Point, size: Point, c: Camera): Point {
  return [(.5 + (p[0] / size[0] - c.x) * c.k) * 100, (.5 + (p[1] / size[1] - c.y) * c.k) * 100]
}
/** Temporary, lower-detail preview for motion only. Thin successive points
 * on the display copy, keeping the date line separate. Restore the complete
 * Natural Earth geometry at rest. Never use this for locating the observer. */
export function rotatingPreview(g: GeoJSON.Geometry): GeoJSON.Geometry {
  if (g.type !== 'MultiPolygon') return g
  const coordinates: GeoJSON.Position[][][] = []
  for (const [ring] of g.coordinates) {
    if (!ring?.length) continue
    const points = [ring[0]]
    for (let i=1; i<ring.length-1; i++) {
      const [x,y] = points.at(-1)!
      const next = ring[i]
      if (Math.abs(x-next[0]) + Math.abs(y-next[1]) >= 1.3) points.push(next)
    }
    if (points.length >= 3) coordinates.push([[...points, points[0]]])
  }
  return { type:'MultiPolygon', coordinates }
}
