import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * A cosmological concept drawn in its OWN coordinate space (concentric layers in a 200×200 box). It has no latitude or
 * longitude and is never placed on the Earth map. Ring sizes carry no distance information.
 */
export default function CosmologyDiagram({ t, d, title }) {
    const n = d.layers.length, step = 80 / n;
    return (_jsxs("figure", { className: "cosmo", "data-testid": "cosmology-diagram", children: [_jsxs("svg", { viewBox: "0 0 200 200", role: "img", "aria-label": `${title}. ${t('diagramAria')}`, width: "180", height: "180", children: [d.layers.map((l, i) => {
                        const r = 96 - i * step;
                        return _jsx("circle", { cx: "100", cy: "100", r: r, fill: i === 0 ? 'none' : 'currentColor', fillOpacity: i === 0 ? 0 : 0.08, stroke: "currentColor", strokeWidth: i === 0 ? 5 : 1.5, strokeDasharray: i === 0 ? '4 3' : undefined }, l.label);
                    }), d.layers.map((l, i) => l.divisions && _jsxs("g", { children: [_jsx("line", { x1: "100", y1: 100 - (96 - i * step - step), x2: "100", y2: 100 + (96 - i * step - step), stroke: "currentColor", strokeWidth: "1" }), _jsx("text", { x: "100", y: "92", textAnchor: "middle", fontSize: "9", fill: "currentColor", children: l.divisions[0] }), _jsx("text", { x: "100", y: "116", textAnchor: "middle", fontSize: "9", fill: "currentColor", children: l.divisions[1] ?? '' })] }, `d${i}`))] }), _jsxs("figcaption", { children: [_jsx("ul", { children: d.layers.map((l) => _jsxs("li", { children: [_jsx("b", { children: l.label }), l.note ? _jsxs(_Fragment, { children: [" \u2014 ", l.note] }) : null] }, l.label)) }), _jsx("small", { children: t('diagramNote') })] })] }));
}
