import type { AppState } from './urlstate'

// Schematic bends and modern place anchors. Never feed these into knowledge inference.
const cusco = [-71.979, -13.517]
export const roads = [
  { to: 'Izcuchaca', record: 13336, via: 'Poroy',
    coordinates: [cusco, [-72.01,-13.503], [-72.043,-13.494], [-72.08,-13.478], [-72.149,-13.479]] },
  { to: 'Ccorca', record: 13720, via: 'Pukín',
    coordinates: [cusco, [-71.993,-13.533], [-72.035,-13.56], [-72.06,-13.571], [-72.059,-13.585]] },
]

// Editorial display window and local viewport filter, not historical boundaries.
export function localRoads(s: Pick<AppState,'mode'|'year'|'figure'|'perspectiveId'>) {
  if (s.mode !== 'known' || s.year < 1450 || s.year > 1532) return false
  return s.figure ? Math.hypot(s.figure.lon - cusco[0], s.figure.lat - cusco[1]) <= 0.55
    : s.perspectiveId === 'inca'
}

export const roadFeatures = {
  type: 'FeatureCollection' as const,
  features: [
    ...roads.map(({coordinates}, index) => ({
      type: 'Feature' as const, properties: {index}, geometry: {type: 'LineString' as const, coordinates}
    })),
    ...[cusco, ...roads.map(r => r.coordinates[r.coordinates.length-1])].map((coordinates, i) => ({
      type: 'Feature' as const, properties: {index: i-1}, geometry: {type: 'Point' as const, coordinates}
    })),
  ]
}
