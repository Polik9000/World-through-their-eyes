export const extentOf = (c) => (c === 'coastal' ? 'coast' : c === 'point' || c === 'local' ? 'place' : 'region');
export const baseIdOf = (id) => id.split('~')[0];
export function catalogOf(fc) {
    const have = new Set(), points = new Set();
    for (const f of fc.features) {
        const id = String(f.id ?? f.properties?.id);
        have.add(id);
        if (f.geometry.type === 'Point' && !id.includes('~'))
            points.add(id);
    }
    return { have, points };
}
export function drawTarget(id, coverage, cat) {
    const whole = { id, baseId: id, narrowed: false, unresolved: false };
    const ext = extentOf(coverage);
    if (ext === 'region' || cat.points.has(id) || !cat.have.has(id))
        return whole; // point and unlocated features have nothing to narrow
    const v = `${id}~${ext === 'coast' ? 'coastal' : 'point'}`;
    return cat.have.has(v) ? { id: v, baseId: id, narrowed: true, unresolved: false } : { id, baseId: id, narrowed: false, unresolved: true };
}
