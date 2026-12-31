import maplibregl from 'maplibre-gl'
import type { FeatureStyle } from './palette'
import { edgeFloor, feather, inkRGB, atlasOpacity, maskColor, maskLevel, washAreas } from './atlasWash'

// A local raster source lets MapLibre drape the same mask on the globe and
// the flat map. It makes no network requests. Keep the original features in
// the vector layer for selection, outlines, labels, fitting and inspection.
const size = 256
const padding = Math.ceil(feather * Math.sqrt(3))
const width = size + padding * 2
const id = 'atlas-wash'
let counter = 0

type Shape = { path: Path2D; left: number; top: number; right: number; bottom: number }
const paths = new WeakMap<GeoJSON.Geometry, Shape>()
function projected(g: GeoJSON.Geometry) {
  const cached = paths.get(g)
  if (cached) return cached
  const path = new Path2D()
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
  for (const polygon of polygons) for (const ring of polygon) {
    for (let i = 0; i < ring.length; i++) {
      const [lon, lat] = ring[i]
      const x = (lon + 180) / 360
      const y = .5 - Math.asinh(Math.tan(Math.max(-85.051129, Math.min(85.051129, lat)) * Math.PI / 180)) / (2 * Math.PI)
      left = Math.min(left, x); right = Math.max(right, x)
      top = Math.min(top, y); bottom = Math.max(bottom, y)
      if (i) path.lineTo(x, y)
      else path.moveTo(x, y)
    }
    path.closePath()
  }
  const shape = { path, left, top, right, bottom }
  paths.set(g, shape)
  return shape
}

type Patch = { shape: Shape; value: number }

// Sample a margin on all four sides BEFORE cropping. An integral image
// keeps the cost linear and prevents seams along tile boundaries.
function tile(patches: Patch[], rgb: number[], z: number, x: number, y: number, land: Shape[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const scale = size * 2 ** z, tx = padding - x * size, ty = padding - y * size
  context.setTransform(scale, 0, 0, scale, tx, ty)
  const touches = (shape: Shape) => shape.left * scale + tx < width && shape.right * scale + tx > 0 &&
    shape.top * scale + ty < width && shape.bottom * scale + ty > 0
  let painted = false
  for (const { shape, value } of patches) {
    if (!touches(shape)) continue
    if (!painted) {
      // Only uncovered land (green) contributes to the fade. Water and
      // known places are both zero in this channel, as in the SVG filter.
      context.fillStyle = '#00ff00'
      for (const part of land) if (touches(part)) context.fill(part.path, 'evenodd')
    }
    context.fillStyle = maskColor(value)
    context.fill(shape.path, 'evenodd')
    painted = true
  }
  if (painted) {
    const image = context.getImageData(0, 0, width, width)
    const pixels = image.data, step = width + 1
    const sum = new Uint32Array(step * step)
    for (let row = 0; row < width; row++) {
      let total = 0
      for (let col = 0; col < width; col++) {
        const i = 4 * (row * width + col)
        total += Math.round(pixels[i+1] * pixels[i+3] / 255)
        sum[(row+1) * step + col+1] = sum[row * step + col+1] + total
      }
    }
    const span = 2 * padding + 1, [r, g, b] = rgb
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
      const i = 4 * ((row + padding) * width + col + padding)
      if (!pixels[i+3]) continue
      if (!pixels[i]) { pixels[i+3] = 0; continue }
      const a = row * step + col, c = a + span * step
      const mean = (sum[c+span] - sum[c] - sum[a+span] + sum[a]) / (span * span)
      const ink = pixels[i]
      pixels[i+3] *= atlasOpacity * ink * Math.max(edgeFloor, 1 - 2 * mean / 255) / 255
      pixels[i] = r; pixels[i+1] = g; pixels[i+2] = b
    }
    context.putImageData(image, 0, 0)
  }
  return createImageBitmap(canvas, padding, padding, size, size)
}

export function mountWash(map: maplibregl.Map, geometry: GeoJSON.FeatureCollection, landGeometry: GeoJSON.Geometry) {
  const land = landGeometry.type === 'MultiPolygon'
    ? landGeometry.coordinates.map(coordinates => projected({type:'Polygon',coordinates}))
    : [projected(landGeometry)]
  const byId = new Map(geometry.features.map(f => [String(f.properties?.id ?? f.id), f.geometry]))
  const protocol = 'atlasink' + (++counter)
  let patches: Patch[] = [], rgb: number[] = [], signature = '', revision = 0
  maplibregl.addProtocol(protocol, async ({ url }, controller) => {
    const [z,x,y] = url.split('/').slice(-3).map(Number)
    const bitmap = await tile(patches, rgb, z, x, y, land)
    if (controller.signal.aborted) {
      bitmap.close()
      throw new DOMException('Aborted', 'AbortError')
    }
    return { data: bitmap }
  })
  return {
    remove: () => maplibregl.removeProtocol(protocol),
    update(styles: Map<string, FeatureStyle>) {
      const areas = washAreas(styles, key => byId.get(key)?.type)
      const key = areas.map(([key,s]) => key + ':' + maskLevel(s.opacity) + s.color).join('|')
      if (signature === key) return
      signature = key
      if (!areas.length) {
        map.removeLayer(id)
        map.removeSource(id)
        patches = []
        return
      }
      patches = areas.map(([key,s]) => ({ shape: projected(byId.get(key)!), value: maskLevel(s.opacity) }))
      rgb = inkRGB(areas[0][1].color)
      const tiles = [protocol + '://' + (++revision) + '/{z}/{x}/{y}']
      const source = map.getSource<maplibregl.RasterTileSource>(id)
      if (source) source.setTiles(tiles)
      else {
        map.addSource(id, { type: 'raster', tiles, tileSize: size, maxzoom: 9 })
        map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-fade-duration': 0 } }, 'land-line')
      }
    },
  }
}
