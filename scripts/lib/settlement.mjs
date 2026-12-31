// Settlement layer (data/settlement/*): geographic areas, culture zones, exchange networks and uninhabited places.
// This module turns the authored files into the runtime file public/data/settlement.json and into map shapes
// (area polygons clipped to land) that join public/data/geometry.json. Shared by the build, validation and tests.
import fs from 'node:fs'
import { loadContacts } from './contacts.mjs'
import path from 'node:path'
import polygonClipping from 'polygon-clipping'
import { ROOT, inlineProps } from './data.mjs'

/** Years the local-perspective model covers. Keep the limit explicit even when the atlas timeline advances. */
export const MODEL_RANGE = { from: -3000, to: 2026 }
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
  const contacts = loadContacts(d)
  return {
    channels: [...readIf(path.join(d,'channels.json'), []), ...contacts.channels],
    epochs: readIf(path.join(d,'epochs.json'), []),
    bibliography: { ...readIf(path.join(d,'information-sources.json'), {}), ...contacts.bibliography },
    areas: readIf(path.join(d, 'areas.json'), []), zones: readIf(path.join(d, 'zones.json'), []), networks: readIf(path.join(d, 'networks.json'), []), uninhabited: readIf(path.join(d, 'uninhabited.json'), []), islands: readIf(path.join(d, 'islands.json'), []) }
}
const bboxOf = (rings) => { let w = 181, s = 91, e = -181, n = -91; for (const r of rings) for (const [x, y] of r) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y } return [w, s, e, n] }
/** Bounding box of an island disc (degrees; the longitude span widens towards the poles). */
const discBox = (i) => { const dl = i.radiusKm / 111.2, dx = dl / Math.max(0.2, Math.cos((i.lat * Math.PI) / 180)); return [i.lon - dx, i.lat - dl, i.lon + dx, i.lat + dl] }
/** A disc of radius radiusKm around an island as a closed ring (24 points). */
export const discRing = (i, n = 24) => { const ring = []; for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n, dl = i.radiusKm / 111.2; ring.push([Math.round((i.lon + (dl * Math.sin(a)) / Math.max(0.2, Math.cos((i.lat * Math.PI) / 180))) * 1e4) / 1e4, Math.round((i.lat + dl * Math.cos(a)) * 1e4) / 1e4]) } ring.push(ring[0]); return ring }
const ringArea = (r) => { let a = 0; for (let i = 0; i + 1 < r.length; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(a) / 2 }
const sizeOf = (polys) => polys.reduce((t, p) => t + ringArea(p), 0)

/** Network members may be written as plain area ids; the runtime shape is always an object with a contact level (core: probable, extended: hypothetical, unless the data says otherwise). */
const member = (m, dflt) => (typeof m === 'string' ? { area: m, contact: dflt } : { ...m, contact: m.contact ?? dflt })
const normaliseNetwork = (n) => ({ ...n, core: n.core.map((m) => member(m, 'probable')), extended: n.extended.map((m) => member(m, 'hypothetical')) })

/** Expand authored data into the runtime shape: generic regional zones from area phases, adjacency from overlapping areas, bounding boxes and sizes. */
export function buildSettlement(raw) {
  const areas = raw.areas.map((a) => ({ ...a, bbox: bboxOf([a.polygon]), adjacent: [] }))
  // The regional footprint is a coarse settlement proxy. Historical economies,
  // polities and exchange networks retain their original end dates.
  for (const a of areas) {
    if (a.phases.at(-1)?.to === 1800)
      a.phases = [...a.phases, { from: 1801, to: MODEL_RANGE.to, economy: 'mixed' }]
  }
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
    if (ph.from === 1801) {
      zones.push({ id: `regional:${a.id}:1801`, name: { en: `Regional population · ${a.name.en}`, cs: `Obyvatelstvo regionu · ${a.name.cs}` },
        ...ph, certainty: 'uncertain', areaIds: [a.id], precedence: 0, refs: [], generic: true })
      continue
    }
    const eco = ECONOMY[ph.economy]
    const to = a.phases.some((o) => o !== ph && o.from === ph.to) ? dec(ph.to) : ph.to // phases written [a,b],[b,c] change at b
    zones.push({ id: `regional:${a.id}:${ph.from}`, name: { en: `Local people of ${a.name.en} (${eco.en})`, cs: `Místní obyvatelé oblasti ${a.name.cs} (${eco.cs})` }, from: ph.from, to, certainty: 'uncertain', areaIds: [a.id], economy: ph.economy, precedence: 0, refs: ['renfrew-bahn-2014', 'mcevedy-jones-1978'], generic: true,
      note: 'Regional model: a general picture of how people lived in this area in this period, not a named culture.' })
  }
  for (const z of raw.zones) zones.push({ ...z, generic: false })
  const full = zones.map((z) => { const polys = polysOf(z); return { ...z, bbox: bboxOf(polys), size: sizeOf(polys) } })
  return { range: MODEL_RANGE, channels: raw.channels, epochs: raw.epochs, bibliography: raw.bibliography, areas: areas.map(({ phases, ...a }) => ({ ...a, phases })), zones: full, networks: raw.networks.map(normaliseNetwork), islands: (raw.islands ?? []).map((i) => ({ ...i, bbox: discBox(i) })), uninhabited: raw.uninhabited.map((u) => ({ ...u, bbox: bboxOf([u.polygon]) })) }
}

// The overlapping rectangles are inputs to settlement and adjacency, not
// coastlines. Split the drawing copies down the Gulf and through Hormuz so
// clipping to land cannot pick up the opposite shore. These waypoints only
// allocate land to map features, not historical or political boundaries.
const gulf = [[44,30],[48.5,30],[50.5,27.8],[52.4,26.6],[54.8,26.05],
  [55.6,26.27],[56.42,26.5],[57.5,24.85],[60,24.5]]
const shoreMasks = new Map([
  ['iran-plateau', [...gulf,[62,24.5],[62,40],[44,40],gulf[0]]],
  // Continue along the Red Sea and Gulf of Aden, as in the continental split.
  ['arabia', [...gulf,[60,12],[52,14],[43.3,12.5],[38.8,21.5],[34.3,27.8],[34.3,30],gulf[0]]],
])

/** Area polygons clipped to land: map shapes with ids `area-<id>`. Island regions are drawn as their islands (land outline + island masks), never as the whole rectangle. */
export function areaFeatures(settlement, landFeature) {
  const landCoords = landFeature?.geometry?.coordinates
  const parts = landCoords?.map(poly => ({ poly, box: bboxOf([poly[0]]) }))
  const sz = (poly) => Math.abs(poly[0].reduce((t, c, i, r) => (i + 1 < r.length ? t + c[0] * r[i + 1][1] - r[i + 1][0] * c[1] : t), 0))
  return settlement.areas.map((a) => {
    const isles = (settlement.islands ?? []).filter((i) => i.areaId === a.id)
    let coords = [], modelRings
    const [w,s,e,n] = a.bbox
    const nearby = parts?.filter(({box:b}) => b[0]<=e && b[2]>=w && b[1]<=n && b[3]>=s).map(p=>p.poly)
    if (nearby?.length) {
      const shore = shoreMasks.get(a.id)
      coords = polygonClipping.intersection([a.polygon], nearby)
      if (shore) {
        // Preserve the established distance inputs independently of the
        // new drawing. Only the two split areas need this extra member.
        modelRings = coords.map(poly => poly[0])
        coords = polygonClipping.intersection(coords, [shore])
      }
    }
    // Island regions are mostly sea: the shape is the islands (coarse land inside the region, plus the island masks the land outline lacks), never the whole rectangle.
    if (isles.length) { try { coords = polygonClipping.union(coords, ...isles.map((i) => [discRing(i)])) } catch { coords = [...coords, ...isles.map((i) => [discRing(i)])] } }
    if (!landCoords && !a.island) coords = [[a.polygon]]
    // the largest piece first: its centroid anchors the label
    const geometry = coords.length ? { type: 'MultiPolygon', coordinates: [...coords].sort((x, y) => sz(y) - sz(x)) } : null
    if (!geometry) throw new Error(`area "${a.id}" has no land shape: add its islands to data/settlement/islands.json`)
    const props = inlineProps({ id: `area-${a.id}`, modernName: a.name.en, kind: 'region' }, geometry)
    return { type: 'Feature', id: `area-${a.id}`, ...(modelRings && {modelRings}), properties: { ...props, kind: 'area', approximate: true }, geometry }
  })
}
export function writeSettlement(root = ROOT, raw = loadSettlementRaw(path.join(root, 'data'))) {
  const settlement = buildSettlement(raw)
  fs.writeFileSync(path.join(root, 'public', 'data', 'settlement.json'), JSON.stringify(settlement))
  return settlement
}
