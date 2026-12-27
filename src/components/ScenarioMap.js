import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Evidence map for a scenario. A small SVG in plain longitude/latitude over a modern coastline reference.
// Only sourced points and coastline polylines are drawn. Regions, seas and unlocated places are listed beside the map, never outlined:
// an outline would imply surveyed territory. Marker shape encodes the KIND of evidence, never how much a person knew.
import { useMemo } from 'react';
import { drawGeometry } from '../lib/scenario';
const W = 640, H = 360;
export default function ScenarioMap({ t, atlas, land, rows, selected, onSelect, label }) {
    const drawn = useMemo(() => rows.map((r) => ({ r, g: drawGeometry(atlas.features.find((f) => f.id === r.featureId)) })).filter((x) => !!x.g), [rows, atlas]);
    const undrawn = rows.filter((r) => !drawn.some((d) => d.r.featureId === r.featureId));
    const view = useMemo(() => {
        const pts = drawn.flatMap(({ g }) => (g.kind === 'point' ? [g.coordinates] : g.coordinates));
        if (!pts.length)
            return null;
        let [x0, y0, x1, y1] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
        const padX = Math.max(8, (x1 - x0) * 0.12), padY = Math.max(6, (y1 - y0) * 0.15);
        x0 -= padX;
        x1 += padX;
        y0 -= padY;
        y1 += padY;
        // keep the plate carrée proportions of the box matching the SVG so that shapes are not stretched
        const k = Math.cos((((y0 + y1) / 2) * Math.PI) / 180), wDeg = (x1 - x0) * k, hDeg = y1 - y0;
        if (wDeg / hDeg > W / H) {
            const need = (wDeg * H) / W - hDeg;
            y0 -= need / 2;
            y1 += need / 2;
        }
        else {
            const need = (hDeg * W) / H / k - (x1 - x0);
            x0 -= need / 2;
            x1 += need / 2;
        }
        return { x0, y0, x1, y1 };
    }, [drawn]);
    if (!view)
        return _jsx("p", { className: "note", role: "status", "data-testid": "scenario-map-empty", children: t('scNoDrawable') });
    const px = (p) => [((p[0] - view.x0) / (view.x1 - view.x0)) * W, H - ((p[1] - view.y0) / (view.y1 - view.y0)) * H];
    const landPath = (() => {
        if (!land)
            return '';
        const g = land.geometry;
        const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
        let d = '';
        for (const poly of polys)
            for (const ring of poly) {
                let inside = false;
                for (const c of ring)
                    if (c[0] >= view.x0 - 5 && c[0] <= view.x1 + 5 && c[1] >= view.y0 - 5 && c[1] <= view.y1 + 5) {
                        inside = true;
                        break;
                    }
                if (!inside)
                    continue;
                d += 'M' + ring.map((c) => px(c).map((n) => n.toFixed(1)).join(',')).join('L') + 'Z';
            }
        return d;
    })();
    const shape = (ev, x, y, sel) => {
        const common = { className: `sc-mark ev-${ev}${sel ? ' sel' : ''}` };
        if (ev === 'documented')
            return _jsx("circle", { cx: x, cy: y, r: 6, ...common });
        if (ev === 'access')
            return _jsx("circle", { cx: x, cy: y, r: 6, ...common });
        if (ev === 'assumption')
            return _jsx("circle", { cx: x, cy: y, r: 6, ...common });
        if (ev === 'gap')
            return _jsx("path", { d: `M${x - 5},${y - 5}L${x + 5},${y + 5}M${x - 5},${y + 5}L${x + 5},${y - 5}`, ...common });
        return _jsx("rect", { x: x - 5, y: y - 5, width: 10, height: 10, transform: `rotate(45 ${x} ${y})`, ...common });
    };
    return (_jsxs("div", { className: "sc-map-wrap", children: [_jsxs("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": label, className: "sc-map", "data-testid": "scenario-map", children: [_jsx("rect", { width: W, height: H, className: "sc-sea" }), _jsx("path", { d: landPath, className: "sc-land" }), drawn.filter((d) => d.g.kind === 'line').map(({ r, g }) => _jsx("polyline", { points: g.coordinates.map((c) => px(c).join(',')).join(' '), className: `sc-coast ev-${r.evidence}` }, r.featureId)), drawn.map(({ r, g }) => {
                        const p = g.kind === 'point' ? g.coordinates : g.coordinates[Math.floor(g.coordinates.length / 2)];
                        const [x, y] = px(p), sel = selected === r.featureId;
                        return (_jsxs("g", { role: "button", tabIndex: 0, "aria-pressed": sel, "aria-label": `${r.name}: ${r.categories.map((c) => t(`scCat_${c}`)).join(', ')}`, "data-feature": r.featureId, "data-evidence": r.evidence, onClick: () => onSelect(sel ? null : r.featureId), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onSelect(sel ? null : r.featureId);
                            } }, children: [r.hypothetical && _jsx("circle", { cx: x, cy: y, r: 11, className: "sc-hyp" }), shape(r.evidence, x, y, sel), _jsx("text", { x: x + 9, y: y + 4, className: "sc-lbl", children: r.name.replace(/ \(.*$/, '') })] }, r.featureId));
                    })] }), _jsxs("ul", { className: "sc-legend", "aria-label": t('scLegend'), children: [_jsxs("li", { children: [_jsx("svg", { width: "16", height: "16", "aria-hidden": "true", children: _jsx("circle", { cx: "8", cy: "8", r: "6", className: "sc-mark ev-documented" }) }), " ", t('scLeg_documented')] }), _jsxs("li", { children: [_jsx("svg", { width: "16", height: "16", "aria-hidden": "true", children: _jsx("circle", { cx: "8", cy: "8", r: "6", className: "sc-mark ev-access" }) }), " ", t('scLeg_access')] }), _jsxs("li", { children: [_jsx("svg", { width: "16", height: "16", "aria-hidden": "true", children: _jsx("circle", { cx: "8", cy: "8", r: "6", className: "sc-mark ev-assumption" }) }), " ", t('scLeg_assumption')] }), _jsxs("li", { children: [_jsx("svg", { width: "16", height: "16", "aria-hidden": "true", children: _jsx("path", { d: "M3,3L13,13M3,13L13,3", className: "sc-mark ev-gap" }) }), " ", t('scLeg_gap')] }), _jsxs("li", { children: [_jsx("svg", { width: "16", height: "16", "aria-hidden": "true", children: _jsx("rect", { x: "3", y: "3", width: "10", height: "10", transform: "rotate(45 8 8)", className: "sc-mark ev-hypothetical" }) }), " ", t('scLeg_hypothetical')] })] }), _jsx("p", { className: "note", children: t('scMapNote') }), undrawn.length > 0 && _jsxs("p", { className: "note", "data-testid": "scenario-undrawn", children: [_jsx("b", { children: t('scNotDrawn') }), " ", undrawn.map((r) => r.name.replace(/ \(.*$/, '')).join(', ')] })] }));
}
