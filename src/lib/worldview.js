import { geoEqualEarth } from 'd3-geo';
export const DEFAULT_WITNESS = 'ptolemy';
export function pickWitness(works, id) {
    return works.find(w => w.id === id) ?? works.find(w => w.id === DEFAULT_WITNESS);
}
export const REFERENCE_SIZE = [960, 540];
export function referenceProjection(id) {
    // Keep the Pacific together for Tupaia. North is always up on this side.
    return geoEqualEarth().rotate([id === 'tupaia' ? 155 : -45, 0])
        .fitExtent([[16, 16], [REFERENCE_SIZE[0] - 16, REFERENCE_SIZE[1] - 16]], { type: 'Sphere' });
}
export function modernPoint(detail, features) {
    const loc = detail.target?.location;
    if (!loc)
        return null;
    if (Array.isArray(loc))
        return loc;
    const g = features.features.find(f => (f.id ?? f.properties?.id) === loc.feature)?.geometry;
    return g?.type === 'Point' ? [g.coordinates[0], g.coordinates[1]] : null;
}
