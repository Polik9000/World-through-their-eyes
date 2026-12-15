// Settlement layer (data/settlement/*): geographic areas, culture zones, exchange networks and uninhabited places.
// This module turns the authored files into the runtime file public/data/settlement.json and into map shapes
// (area polygons clipped to land) that join public/data/geometry.json. Shared by the build, validation and tests.
import fs from 'node:fs'
import path from 'node:path'
import polygonClipping from 'polygon-clipping'
import { ROOT, inlineProps } from './data.mjs'

/** Years the local-perspective model covers. The atlas timeline is longer; beyond this the model says so instead of guessing. */
export const MODEL_RANGE = { from: -3000, to: 1800 }
export const ECONOMY = {
  foragers: { en: 'hunter-gatherer and fishing communities', cs: 'komunity lovců, sběračů a rybářů' },
  farmers: { en: 'farming communities', cs: 'zemědělské komunity' },
  pastoralists: { en: 'herding communities', cs: 'pastevecké komunity' },
  chiefdoms: { en: 'chiefdoms and farming villages', cs: 'náčelnictví a zemědělské vesnice' },
  states: { en: 'people of early states and cities', cs: 'obyvatelé raných států a měst' },
  maritime: { en: 'seafaring and coastal communities', cs: 'námořní a pobřežní komunity' },
  mixed: { en: 'mixed farming, herding and foraging communities', cs: 'smíšené zemědělské, pastevecké a sběračské komunity' },
}
const readIf = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d)
export function loadSettlementRaw(dataDir = path.join(ROOT, 'data')) {
  const d = path.join(dataDir, 'settlement')
  return { areas: readIf(path.join(d, 'areas.json'), []), zones: readIf(path.join(d, 'zones.json'), []), networks: readIf(path.join(d, 'networks.json'), []), uninhabited: readIf(path.join(d, 'uninhabited.json'), []) }
}
const bboxOf = (rings) => { let w = 181, s = 91, e = -181, n = -91; for (const r of rings) for (const [x, y] of r) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y } return [w, s, e, n] }
const ringArea = (r) => { let a = 0; for (let i = 0; i + 1 < r.length; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(a) / 2 }
const sizeOf = (polys) => polys.reduce((t, p) => t + ringArea(p), 0)

/** Expand authored data into the runtime shape: generic regional zones from area phases, adjacency from overlapping areas, bounding boxes and sizes. */
export function buildSettlement(raw) {
  const areas = raw.areas.map((a) => ({ ...a, bbox: bboxOf([a.polygon]), adjacent: [] }))
  const byId = new Map(areas.map((a) => [a.id, a]))
  for (let i = 0; i < areas.length; i++) for (let j = i + 1; j < areas.length; j++) {
    const a = areas[i], b = areas[j]
    if (a.bbox[2] < b.bbox[0] || b.bbox[2] < a.bbox[0] || a.bbox[3] < b.bbox[1] || b.bbox[3] < a.bbox[1]) continue
    let touch = false
    try { touch = polygonClipping.intersection([a.polygon], [b.polygon]).length > 0 } catch { touch = true }
    if (touch) { a.adjacent.push(b.id); b.adjacent.push(a.id) }
  }
  const polysOf = (z) => (z.polygons?.length ? z.polygons : z.areaIds.map((id) => byId.get(id).polygon))
  const zones = []
  const dec = (y) => (y === 1 ? -1 : y - 1) // the year before y; there is no year 0
  for (const a of areas) for (const ph of a.phases) {
    const eco = ECONOMY[ph.economy]
    const to = a.phases.some((o) => o !== ph && o.from === ph.to) ? dec(ph.to) : ph.to // phases written [a,b],[b,c] change at b
    zones.push({ id: `regional:${a.id}:${ph.from}`, name: { en: `Local people of ${a.name.en} (${eco.en})`, cs: `Místní obyvatelé oblasti ${a.name.cs} (${eco.cs})` }, from: ph.from, to, certainty: 'uncertain', areaIds: [a.id], economy: ph.economy, precedence: 0, refs: ['renfrew-bahn-2014', 'mcevedy-jones-1978'], generic: true,
      note: 'Regional model: a general picture of how people lived in this area in this period, not a named culture.' })
  }
  for (const z of raw.zones) zones.push({ ...z, generic: false })
  const full = zones.map((z) => { const polys = polysOf(z); return { ...z, bbox: bboxOf(polys), size: sizeOf(polys) } })
  return { range: MODEL_RANGE, areas: areas.map(({ phases, ...a }) => ({ ...a, phases })), zones: full, networks: raw.networks, uninhabited: raw.uninhabited.map((u) => ({ ...u, bbox: bboxOf([u.polygon]) })) }
}

/** Area polygons clipped to land: map shapes with ids `area-<id>`. Island areas keep their own outline when the coarse land data has no island there. */
export function areaFeatures(settlement, landFeature) {
  const landCoords = landFeature?.geometry?.coordinates
  return settlement.areas.map((a) => {
    let coords
    try { coords = landCoords ? polygonClipping.intersection([a.polygon], landCoords) : [[a.polygon]] } catch { coords = [[a.polygon]] }
    // the largest piece first: its centroid anchors the label
    const sz = (poly) => Math.abs(poly[0].reduce((t, c, i, r) => (i + 1 < r.length ? t + c[0] * r[i + 1][1] - r[i + 1][0] * c[1] : t), 0))
    const geometry = coords.length ? { type: 'MultiPolygon', coordinates: [...coords].sort((x, y) => sz(y) - sz(x)) } : { type: 'Polygon', coordinates: [a.polygon] }
    const props = inlineProps({ id: `area-${a.id}`, modernName: a.name.en, kind: 'region' }, geometry)
    return { type: 'Feature', id: `area-${a.id}`, properties: { ...props, kind: 'area', approximate: true }, geometry }
  })
}
export function writeSettlement(root = ROOT, raw = loadSettlementRaw(path.join(root, 'data'))) {
  const settlement = buildSettlement(raw)
  fs.writeFileSync(path.join(root, 'public', 'data', 'settlement.json'), JSON.stringify(settlement))
  return settlement
}
