import { yearsBetween } from './years';
/** Fraction (0–1) of a route that is "complete" at a year. Linear between start and end; uncertainty widens the lead-in. */
export function routeProgress(t, year) {
    const lead = t.timingUncertaintyYears;
    if (year < t.startYear - lead)
        return 0;
    if (year >= t.endYear)
        return 1;
    const span = Math.max(1, yearsBetween(t.startYear, t.endYear));
    return Math.max(0, Math.min(1, yearsBetween(t.startYear, year) / span));
}
export function slicePath(coords, fraction) {
    if (fraction <= 0)
        return [];
    if (fraction >= 1)
        return coords;
    const lens = coords.slice(1).map((c, i) => Math.hypot(c[0] - coords[i][0], c[1] - coords[i][1]));
    const total = lens.reduce((a, b) => a + b, 0);
    let target = total * fraction;
    const out = [coords[0]];
    for (let i = 0; i < lens.length; i++) {
        if (target > lens[i]) {
            out.push(coords[i + 1]);
            target -= lens[i];
        }
        else {
            const f = target / lens[i];
            out.push([coords[i][0] + (coords[i + 1][0] - coords[i][0]) * f, coords[i][1] + (coords[i + 1][1] - coords[i][1]) * f]);
            break;
        }
    }
    return out;
}
