import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { geoArea, geoCircle, geoEqualEarth, geoGraticule10, geoPath } from 'd3-geo';
import { isHorizon } from '../lib/modern';
import { makeT } from '../i18n';
export const home = { x: 550, y: 267.5, k: 1 };
const projection = geoEqualEarth().fitExtent([[24, 14], [1076, 520]], { type: 'Sphere' });
const path = geoPath(projection);
const scaleAt = (lat) => Math.abs(projection([1, lat])[0] - projection([0, lat])[0]);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const viewportScale = (s) => Math.min(s.width / 1100, s.height / 535) || 1;
export const detailCamera = (c, s) => {
    const p = projection.invert([c.x, c.y]) ?? [0, 0], center = [clamp(p[0], -180, 180), clamp(p[1], -80, 80)];
    return { center, zoom: clamp(Math.log2(viewportScale(s) * c.k * scaleAt(center[1]) * 360 / 512), .6, 8) };
};
export const overviewCamera = (v, s) => {
    const center = [clamp(v.center[0], -180, 180), clamp(v.center[1], -80, 80)];
    const [x, y] = projection(center) ?? [home.x, home.y];
    return { x, y, k: clamp(512 * 2 ** v.zoom / (viewportScale(s) * 360 * scaleAt(center[1])), 1, 12) };
};
// D3 uses spherical clockwise exterior rings. Normalize only the drawing copy, never the atlas geometry.
export function forProjection(g) {
    const polygon = (coordinates) => geoArea({ type: 'Polygon', coordinates }) > 2 * Math.PI ? coordinates.map(r => [...r].reverse()) : coordinates;
    if (g.type === 'Polygon')
        return { ...g, coordinates: polygon(g.coordinates) };
    if (g.type === 'MultiPolygon')
        return { ...g, coordinates: g.coordinates.map(polygon) };
    if (g.type === 'GeometryCollection')
        return { ...g, geometries: g.geometries.map(forProjection) };
    return g;
}
export function worldShapes(data) {
    const out = new Map();
    for (const f of data.geometry.features) {
        if (!f.geometry)
            continue;
        const g = forProjection(f.geometry), id = String(f.id ?? f.properties?.id ?? '');
        if (!id)
            continue;
        const label = f.properties?.label;
        const xy = Array.isArray(label) && label.length === 2 ? projection([Number(label[0]), Number(label[1])]) : path.centroid(g);
        const d = path(g);
        if (d && xy && xy.every(Number.isFinite))
            out.set(id, { d, xy: [xy[0], xy[1]], type: g.type });
    }
    return out;
}
export default function World({ data, styles, labels, selected, onSelect, cam, onCam, lang, title, frameKey, figure, placing, onFigure, figureLabel, reach }) {
    const uid = useId().replace(/:/g, ''), ref = useRef(null), drag = useRef(null), moved = useRef(false), points = useRef(new Map()), framed = useRef(''), [size, setSize] = useState({ width: 0, height: 0 });
    const shapes = useMemo(() => worldShapes(data), [data]), land = useMemo(() => path(forProjection(data.land.geometry)), [data]), grid = useMemo(() => path(geoGraticule10()), []);
    const uncertain = useMemo(() => new Set(data.atlas.features.filter(f => f.disputed).map(f => f.id)), [data]);
    const base = viewportScale(size), scale = base * cam.k;
    const set = (x, y, k) => onCam({ x: clamp(x, 0, 1100), y: clamp(y, 0, 535), k: clamp(k, 1, 12) });
    const zoom = (factor) => { const k = clamp(cam.k * factor, 1, 12); if (k === 1)
        onCam(home);
    else
        set(cam.x, cam.y, k); };
    const drawOrder = (id) => isHorizon(id) ? 0 : shapes.get(id).type === 'Point' ? 3 : id.startsWith('area-') ? 1 : 2;
    const rows = [...styles].filter(([id]) => shapes.has(id)).sort(([a], [b]) => drawOrder(a) - drawOrder(b));
    const fitEvidence = () => { const p = rows.map(([id]) => shapes.get(id).xy); if (!p.length)
        return; const xs = p.map(x => x[0]), ys = p.map(x => x[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys); set((a + b) / 2, (c + d) / 2, Math.min(8, (size.width - 54) / base / Math.max(1, b - a), (size.height - 100) / base / Math.max(1, d - c))); };
    useEffect(() => { const el = ref.current; const measure = () => { const r = el.getBoundingClientRect(); setSize({ width: r.width, height: r.height }); }; measure(); const ro = new ResizeObserver(measure); ro.observe(el); return () => ro.disconnect(); }, []);
    useEffect(() => { if (!size.width || !size.height || framed.current === frameKey)
        return; framed.current = frameKey; if (frameKey !== 'compare' && !figure && size.width < 600)
        fitEvidence(); }, [frameKey, size.width, size.height]);
    useEffect(() => { const el = ref.current; const wheel = (e) => { e.preventDefault(); if (fig.current)
        return; zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -450, 450) * .002)); }; el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel); }, [cam]);
    const metrics = () => { const p = [...points.current.values()]; return { x: p.reduce((a, v) => a + v[0], 0) / p.length, y: p.reduce((a, v) => a + v[1], 0) / p.length, dist: p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0 }; };
    const marker = figure ? projection([figure.lon, figure.lat]) : null;
    const boxes = [], callouts = [];
    const rank = (id) => { const s = styles.get(id); return (s.base === selected ? 1000 : 0) + (shapes.get(id).type === 'Point' ? 30 : 0) + (s.unresolved ? 0 : 10) + s.opacity; };
    for (const [id, s] of [...rows].sort(([a], [b]) => rank(b) - rank(a) || a.localeCompare(b))) {
        const name = labels.get(id);
        if (!name)
            continue;
        const [ax, ay] = shapes.get(id).xy, x = (ax - cam.x) * scale + size.width / 2, y = (ay - cam.y) * scale + size.height / 2;
        if (x < 0 || y < 0 || x > size.width || y > size.height)
            continue;
        const text = name + (uncertain.has(s.base) ? ' ?' : ''), w = text.length * 7.5 + 10;
        const broad = isHorizon(id);
        if (broad && size.width < 510 && cam.k < 1.6 && s.base !== selected)
            continue;
        const positions = broad ? [[-w / 2, 4], [-w / 2, 20], [-w / 2, -13]] : [[10, -9], [10, 21], [-w - 10, -9], [-w - 10, 21]];
        for (const [dx, dy] of positions) {
            const left = x + dx, top = y + dy;
            if (marker) {
                const fx = (marker[0] - cam.x) * scale + size.width / 2, fy = (marker[1] - cam.y) * scale + size.height / 2;
                if (left < fx + 15 && left + w > fx - 15 && top > fy - 27 && top < fy + 22)
                    continue;
            }
            if (left < 4 || left + w > size.width - 4 || top < 20 || top > size.height - (size.width < 600 ? 20 : 65) || boxes.some(b => left < b.x + b.w && left + w > b.x && Math.abs(top - b.y) < 19))
                continue;
            boxes.push({ x: left, y: top, w });
            callouts.push({ id, text, x: cam.x + (left - size.width / 2) / scale, y: cam.y + (top - size.height / 2) / scale, ax, ay });
            break;
        }
        if (callouts.length >= Math.min(32, Math.ceil(size.width / 285) + Math.ceil(cam.k * 1.6)))
            break;
    }
    const t = makeT(lang);
    // Keep the grab offset in screen pixels. Only a drop changes the atlas and its layout.
    const fig = useRef(null);
    const cancelFigure = (el, id) => {
        if (fig.current?.id !== id)
            return;
        el.setAttribute('transform', fig.current.original);
        fig.current = null;
    };
    const toLonLat = (cx, cy) => {
        const el = ref.current;
        const m = el?.getScreenCTM();
        if (!el || !m)
            return null;
        const pt = el.createSVGPoint();
        pt.x = cx;
        pt.y = cy;
        const q = pt.matrixTransform(m.inverse()), ll = projection.invert([q.x, q.y]);
        if (!ll || !ll.every(Number.isFinite) || Math.abs(ll[1]) > 85)
            return null;
        // D3 can wrap a coordinate in the outer margin through the antimeridian.
        const projected = projection(ll);
        return projected && Math.hypot(projected[0] - q.x, projected[1] - q.y) < .01 ? { lon: ll[0], lat: ll[1] } : null;
    };
    const reachD = reach ? path(geoCircle().center([reach.lon, reach.lat]).radius(reach.km / 111.2)()) : null;
    const figXY = marker;
    return _jsxs("div", { className: "world", "data-testid": "equal-earth", "data-awareness": t('horizonLabel'), "data-zoom": cam.k, children: [_jsxs("svg", { ref: ref, tabIndex: 0, role: "group", "aria-label": title + ' · Equal Earth', viewBox: `${cam.x - 550 / cam.k} ${cam.y - 267.5 / cam.k} ${1100 / cam.k} ${535 / cam.k}`, onDoubleClick: () => { if (!placing)
                    zoom(1.7); }, onClick: e => { if (placing && onFigure && !moved.current) {
                    const ll = toLonLat(e.clientX, e.clientY);
                    if (ll)
                        onFigure(ll);
                } }, "data-placing": placing ? '1' : undefined, onKeyDown: e => { const d = 50 / cam.k; if (e.key === '+' || e.key === '=')
                    zoom(1.5);
                else if (e.key === '-')
                    zoom(1 / 1.5);
                else if (e.key === 'Home')
                    onCam(home);
                else if (e.key.startsWith('Arrow'))
                    set(cam.x + (e.key === 'ArrowRight' ? d : e.key === 'ArrowLeft' ? -d : 0), cam.y + (e.key === 'ArrowDown' ? d : e.key === 'ArrowUp' ? -d : 0), cam.k);
                else
                    return; e.preventDefault(); }, onPointerDown: e => { if (fig.current)
                    return; points.current.set(e.pointerId, [e.clientX, e.clientY]); drag.current = { ...metrics(), c: cam }; moved.current = false; }, onPointerMove: e => { if (!points.current.has(e.pointerId) || !drag.current)
                    return; points.current.set(e.pointerId, [e.clientX, e.clientY]); const p = metrics(), d = drag.current, dx = p.x - d.x, dy = p.y - d.y; if (Math.abs(dx) + Math.abs(dy) > 4 || p.dist)
                    moved.current = true; if (!moved.current)
                    return; e.currentTarget.setPointerCapture(e.pointerId); const r = e.currentTarget.getBoundingClientRect(), s = viewportScale({ width: r.width, height: r.height }) * d.c.k; set(d.c.x - dx / s, d.c.y - dy / s, d.c.k * (p.dist && d.dist ? p.dist / d.dist : 1)); }, onPointerUp: e => { points.current.delete(e.pointerId); drag.current = points.current.size ? { ...metrics(), c: cam } : null; }, onPointerCancel: () => { points.current.clear(); drag.current = null; }, onPointerLeave: e => { if (e.buttons === 0) {
                    points.current.clear();
                    drag.current = null;
                } }, children: [_jsx("defs", { children: ['hatch', 'dots', 'cross', 'recon'].map(k => _jsx("pattern", { id: uid + k, width: 6 / cam.k, height: 6 / cam.k, patternUnits: "userSpaceOnUse", children: k === 'dots' ? _jsx("circle", { cx: 2 / cam.k, cy: 2 / cam.k, r: 1 / cam.k, fill: "var(--text)" }) : _jsx("path", { d: `M0 0l${6 / cam.k} ${6 / cam.k}` + (k === 'cross' ? `M0 ${6 / cam.k}l${6 / cam.k} -${6 / cam.k}` : ''), stroke: "var(--text)", strokeWidth: .75 / cam.k }) }, k)) }), _jsx("path", { d: path({ type: 'Sphere' }) ?? '', fill: "var(--ocean)", stroke: "var(--map-line)" }), _jsx("path", { d: land ?? '', fill: "var(--land)", stroke: "var(--coast)", strokeWidth: ".65", vectorEffect: "non-scaling-stroke" }), _jsx("path", { d: grid ?? '', fill: "none", stroke: "var(--map-line)", opacity: ".55", strokeWidth: ".7", vectorEffect: "non-scaling-stroke" }), rows.map(([id, s]) => { const g = shapes.get(id), point = g.type === 'Point', hot = selected === s.base; return _jsxs("g", { className: "territory", "data-geo": id, tabIndex: 0, role: "button", "aria-label": labels.get(id) || s.base, onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (!placing)
                                onSelect(s.base);
                        } }, onClick: () => { if (!moved.current && !placing)
                            onSelect(s.base); }, children: [_jsx("title", { children: labels.get(id) || s.base }), point ? _jsxs(_Fragment, { children: [_jsx("circle", { cx: g.xy[0], cy: g.xy[1], r: 20 / scale, fill: "transparent" }), _jsx("circle", { cx: g.xy[0], cy: g.xy[1], r: (hot ? 5 : 3.6) / scale, stroke: "var(--text)", strokeWidth: 1 / scale, fill: s.color })] }) : _jsxs(_Fragment, { children: [_jsx("path", { d: g.d, fill: g.type.includes('Line') ? 'none' : s.color, fillOpacity: s.unresolved ? 0 : s.opacity * .83, stroke: hot ? 'var(--text)' : s.line, strokeWidth: hot ? 2 : 1.1, strokeDasharray: s.dashed ? '3 2' : undefined, vectorEffect: "non-scaling-stroke" }), s.pattern && !s.unresolved && !g.type.includes('Line') && _jsx("path", { d: g.d, opacity: ".7", fill: `url(#${uid + s.pattern})` })] })] }, id); }), reachD && _jsx("path", { "data-testid": "reach-circle", d: reachD, fill: "var(--text)", fillOpacity: ".05", stroke: "var(--text)", strokeOpacity: ".75", strokeDasharray: "2 4", strokeWidth: "1.6", vectorEffect: "non-scaling-stroke", pointerEvents: "none" }), callouts.map(l => _jsxs("g", { className: "map-callout", "data-label": l.id, pointerEvents: "none", children: [!isHorizon(l.id) && _jsx("path", { d: `M${l.ax} ${l.ay}L${l.x} ${l.y}`, stroke: "var(--muted)", strokeWidth: .65 / scale }), _jsx("text", { x: l.x, y: l.y, fontSize: 13 / scale, children: l.text })] }, l.id)), figXY && figure && _jsxs("g", { className: "figure-pawn", "data-testid": "figure-pawn", role: "img", "aria-label": figureLabel, transform: `translate(${figXY[0]} ${figXY[1]}) scale(${1 / scale})`, style: { cursor: 'grab' }, onPointerDown: e => {
                            e.stopPropagation();
                            const el = e.currentTarget, m = el.getScreenCTM();
                            if (!m || fig.current || points.current.size || e.button !== 0)
                                return;
                            fig.current = { id: e.pointerId, dx: m.e - e.clientX, dy: m.f - e.clientY, original: el.getAttribute('transform') };
                            el.setPointerCapture(e.pointerId);
                        }, onPointerMove: e => {
                            const f = fig.current;
                            if (!f || f.id !== e.pointerId)
                                return;
                            const ll = toLonLat(e.clientX + f.dx, e.clientY + f.dy);
                            if (!ll)
                                return;
                            const xy = projection([ll.lon, ll.lat]);
                            f.drop = ll;
                            e.currentTarget.setAttribute('transform', `translate(${xy[0]} ${xy[1]}) scale(${1 / scale})`);
                        }, onPointerCancel: e => cancelFigure(e.currentTarget, e.pointerId), onLostPointerCapture: e => cancelFigure(e.currentTarget, e.pointerId), onDoubleClick: e => e.stopPropagation(), onPointerUp: e => {
                            e.stopPropagation();
                            const f = fig.current;
                            if (f?.id !== e.pointerId)
                                return;
                            fig.current = null;
                            if (f.drop)
                                onFigure?.(f.drop);
                        }, onClick: e => e.stopPropagation(), children: [_jsx("circle", { r: "15", fill: "transparent" }), _jsx("circle", { cx: "0", cy: "-17", r: "5.5", fill: "var(--accent)", stroke: "var(--bg,#000)", strokeWidth: "1.5" }), _jsx("path", { d: "M0 -11 C-8 -11 -9 -2 -7 5 L7 5 C9 -2 8 -11 0 -11Z", fill: "var(--accent)", stroke: "var(--bg,#000)", strokeWidth: "1.5" }), _jsx("circle", { r: "2.2", fill: "var(--bg,#000)" })] })] }), _jsxs("div", { className: "world-nav", children: [_jsx("button", { onClick: () => zoom(1.6), "aria-label": t('p6ZoomIn'), children: "\uFF0B" }), _jsx("button", { onClick: () => zoom(1 / 1.6), "aria-label": t('p6ZoomOut'), children: "\u2212" }), _jsx("button", { onClick: () => onCam(home), "aria-label": t('p6WholeWorld'), children: "\u25CE" }), _jsx("button", { onClick: fitEvidence, disabled: !rows.length, children: t('p6FitEvidence') })] }), _jsx("small", { style: { position: 'absolute', right: 8, bottom: 3, fontSize: 10 }, children: t('p6ReferenceGeometryNaturalEarthPleiades') })] });
}
