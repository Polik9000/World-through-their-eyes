import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { CLASS_KEYS, PALETTE } from '../lib/palette';
import { Swatch } from './Legend';
/** What the overlay comparison actually draws, read from the styles themselves (not from the comparison relations). */
export function overlayKinds(styles, theme) {
    const pal = PALETTE[theme], estimated = [...styles.values()].some((s) => s.opacity > 0 && s.pattern === 'recon'), all = [...styles.values()].filter((s) => s.opacity > 0 && s.pattern !== 'recon');
    const withColor = (c) => all.filter((s) => s.color === c);
    const both = withColor(pal.both);
    // Same name and drawing but different extent: one shared shape, faint and dashed. Hatched "both": same extent, understood differently.
    const extentFaint = both.filter((s) => s.dashed && s.opacity < 0.5);
    const bothDiffer = both.filter((s) => s.pattern === 'hatch');
    const bothPlain = both.filter((s) => !extentFaint.includes(s) && !bothDiffer.includes(s));
    // Same feature drawn on two different shapes: one style per side with the same base, A and B coloured, nothing shared.
    const sideOf = (s) => (s.color === pal.onlyA ? 'A' : s.color === pal.onlyB ? 'B' : '');
    const bases = new Map();
    for (const s of all) {
        const k = sideOf(s);
        if (k)
            bases.set(s.base, (bases.get(s.base) ?? new Set()).add(k));
    }
    const separate = [...bases.values()].some((v) => v.size === 2);
    return { estimate: estimated, onlyA: withColor(pal.onlyA).length > 0, onlyB: withColor(pal.onlyB).length > 0, both: bothPlain.length > 0, differ: bothDiffer.length > 0, extent: extentFaint.length > 0, separate };
}
/** Knowledge classes that are really drawn in one pane of the side-by-side layout. */
export function paneClasses(styles, res) {
    const out = new Set();
    for (const s of styles.values())
        if (s.opacity > 0) {
            const f = res?.features.get(s.base);
            if (f && f.status !== 'reconstructed')
                out.add(f.cls);
        }
    return CLASS_KEYS.filter((c) => out.has(c));
}
/** Is a modelled estimate (reconstructed local perspective) drawn in this pane? */
export const paneHasEstimate = (styles, res) => [...styles.values()].some((s) => s.opacity > 0 && res?.features.get(s.base)?.status === 'reconstructed');
/** The key of a comparison, built from what is actually drawn: A and B by name and year, and only the shadings present in these two maps. The old general legend is not shown beside it. */
export default function CompareKey({ t, theme, overlay, nameA, nameB, yearA, yearB, entries, resA, resB, stylesA, stylesB }) {
    const pal = PALETTE[theme];
    const explicitUnknown = [...(entries?.values() ?? [])].some((e) => e.relation === 'a_explicit_unknown' || e.relation === 'b_explicit_unknown');
    const k = overlay ? overlayKinds(stylesA, theme) : null;
    const hatchSwatch = _jsx("span", { className: "swatch", "aria-hidden": true, style: { background: `repeating-linear-gradient(45deg,transparent 0 3px,${pal.pattern} 3px 4px),${pal.both}`, borderColor: pal.both } });
    const dashSwatch = _jsx("span", { className: "swatch extent", "aria-hidden": true, style: { borderColor: pal.both, background: pal.both, opacity: 0.35, borderStyle: 'dashed' } });
    return (_jsxs("section", { className: "cmp-key", "data-testid": "compare-key", "data-layout": overlay ? 'overlay' : 'side', "aria-label": t('cmpKeyTitle'), children: [k ? (_jsxs("ul", { children: [k.onlyA && _jsxs("li", { "data-key": "onlyA", children: [_jsx(Swatch, { cls: "onlyA", theme: theme }), t('cmpKeyOnlyA').replace('{name}', nameA).replace('{year}', yearA)] }), k.onlyB && _jsxs("li", { "data-key": "onlyB", children: [_jsx(Swatch, { cls: "onlyB", theme: theme }), t('cmpKeyOnlyB').replace('{name}', nameB).replace('{year}', yearB)] }), k.both && _jsxs("li", { "data-key": "both", children: [_jsx(Swatch, { cls: "both", theme: theme }), t('cmpKeyBoth')] }), k.differ && _jsxs("li", { "data-key": "differ", children: [hatchSwatch, t('cmpKeyDiffer')] }), k.extent && _jsxs("li", { "data-key": "extent", children: [dashSwatch, t('cmpKeyExtent')] }), k.separate && _jsxs("li", { "data-key": "separate", children: [_jsx(Swatch, { cls: "onlyA", theme: theme }), _jsx(Swatch, { cls: "onlyB", theme: theme }), t('cmpKeySeparate')] }), k.estimate && _jsxs("li", { "data-key": "estimate", children: [_jsx(Swatch, { cls: "recon", theme: theme }), t('cmpKeyEstimate')] }), _jsxs("li", { "data-key": "grey", children: [_jsx(Swatch, { cls: "fog", theme: theme }), t('cmpKeyGrey')] })] })) : (_jsxs(_Fragment, { children: [_jsx("p", { className: "note", children: t('cmpKeySide').replace('{a}', `${nameA}, ${yearA}`).replace('{b}', `${nameB}, ${yearB}`) }), [['A', paneClasses(stylesA, resA)], ['B', paneClasses(stylesB, resB)]].map(([p, cls]) => (_jsxs("ul", { "data-pane": p, children: [cls.map((c) => _jsxs("li", { "data-key": c, children: [_jsx(Swatch, { cls: c, theme: theme }), p, " \u00B7 ", t(`cls_${c}`)] }, c)), paneHasEstimate(p === 'A' ? stylesA : stylesB, p === 'A' ? resA : resB) && _jsxs("li", { "data-key": "estimate", children: [_jsx(Swatch, { cls: "recon", theme: theme }), p, " \u00B7 ", t('cmpKeyEstimate')] }), _jsxs("li", { children: [_jsx(Swatch, { cls: "fog", theme: theme }), p, " \u00B7 ", t('cls_no_evidence')] })] }, p)))] })), explicitUnknown && _jsx("p", { className: "note", "data-key": "explicit-unknown", children: t('cmpKeyUnknown') }), _jsx("p", { className: "note", children: t('legendCoverage') }), _jsx("p", { className: "note", children: t('cmpKeyGeom') })] }));
}
