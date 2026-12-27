import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useRef, useState } from 'react';
import { ROLES } from '../lib/figure';
import { isLocalId, localIdOf, perspectiveFor, zoneIdOf } from '../lib/local';
import { claimState } from '../lib/resolve';
import { activeAt, locate, zoneOf } from '../lib/settlement';
import { formatYear, fromAstronomical, MAX_YEAR, MIN_YEAR, toAstronomical } from '../lib/years';
import { Folio } from './Folio';
import { YearField } from './Timeline';
import CompareSummary from './CompareSummary';
const dated = (p, year) => p.existsFrom <= year && year <= p.existsTo;
/** Only supply a default when entering the mode. Explicit links may compare
 * one perspective at different dates, or deliberately show an evidence gap. */
export function comparisonView(s, data, explicit) {
    if (s.mode !== 'compare')
        return s;
    const { settlement, atlas, land } = data;
    const yearB = s.linkDates ? s.year : s.yearB;
    const docs = atlas.perspectives.filter(p => p.type !== 'aggregate');
    const doc = docs.find(p => p.id === s.compareB);
    const zone = isLocalId(s.compareB) && zoneOf(settlement, zoneIdOf(s.compareB));
    if (explicit && (doc || zone))
        return { ...s, yearB };
    const loc = s.figure && !s.figureLock && locate(settlement, land, s.figure, s.year);
    const a = s.figureLock || (loc && loc.status === 'ok' ? localIdOf(loc.primary.id) : s.perspectiveId);
    const available = (p) => dated(p, yearB) && atlas.claims.some(c => c.perspectiveId === p.id && ['active', 'inferred'].includes(claimState(c, yearB)));
    if ((a !== s.compareB || yearB !== s.year) && ((doc && available(doc)) || (zone && activeAt(zone, yearB))))
        return { ...s, yearB };
    const partner = docs.find(p => p.id !== a && available(p));
    if (partner)
        return { ...s, compareB: partner.id, yearB };
    // Beyond the period of the written corpus all B options used to disappear.
    const regions = settlement.zones.filter(z => activeAt(z, yearB) && localIdOf(z.id) !== a);
    const other = regions.find(z => !z.generic) ?? regions[0];
    return { ...s, yearB, compareB: other ? localIdOf(other.id) : docs[0].id };
}
export function ComparePartner({ t, s, data, lang, b, patch, pause }) {
    const [editing, edit] = useState(false);
    const year = s.linkDates ? s.year : s.yearB;
    const { atlas, settlement } = data;
    const groups = useMemo(() => {
        const docs = atlas.perspectives.filter(p => p.type !== 'aggregate');
        const local = settlement.zones.map(z => ({ ...perspectiveFor(z, settlement, lang), generic: z.generic }));
        const collator = new Intl.Collator(lang);
        local.sort((a, b) => collator.compare(a.shortName, b.shortName));
        return { docs, local };
    }, [atlas, settlement, lang]);
    const active = groups.local.filter(p => dated(p, year));
    const otherPeriods = [...groups.docs, ...groups.local.filter(p => p.id === s.compareB)].filter(p => !dated(p, year));
    const option = (p) => _jsx("option", { value: p.id, children: p.shortName }, p.id);
    const setB = (yearB) => patch({ linkDates: false, yearB });
    return _jsxs(_Fragment, { children: [_jsxs("label", { className: "cmp-pick", children: [_jsx("b", { "aria-hidden": true, children: "B" }), _jsxs("select", { value: s.compareB, "aria-label": t('perspectiveB'), title: b.name, "data-testid": "compare-b", "aria-describedby": isLocalId(s.compareB) ? 'cmp-region' : undefined, onChange: e => { pause(); patch({ compareB: e.target.value }); }, children: [_jsx("optgroup", { label: t('cmpDocumented'), children: groups.docs.filter(p => dated(p, year)).map(option) }), _jsx("optgroup", { label: t('cmpLocal'), children: active.filter(p => !p.generic).map(option) }), _jsx("optgroup", { label: t('cmpRegional'), children: active.filter(p => p.generic).map(option) }), _jsx("optgroup", { label: t('cmpOutOfTime'), children: otherPeriods.map(option) })] })] }), _jsxs("button", { className: "yearlink cmp-b-year", "data-testid": "compare-dates", "aria-haspopup": "dialog", title: t('cmpDates'), "aria-label": `B · ${formatYear(year)} · ${s.linkDates ? t('linkDates') : t('cmpDates')}`, onClick: () => { pause(); edit(true); }, children: [_jsx("span", { "aria-hidden": true, children: s.linkDates ? '=' : '≠' }), " ", formatYear(year)] }), editing && _jsx(Folio, { title: t('cmpDates'), closeLabel: t('close'), onClose: () => edit(false), children: _jsxs("div", { className: "cmp-dates", children: [_jsxs("p", { children: ["A \u00B7 ", formatYear(s.year)] }), _jsxs("label", { children: [_jsx("input", { "data-testid": "compare-link", type: "checkbox", checked: s.linkDates, onChange: e => patch({ linkDates: e.target.checked, yearB: s.year }) }), " ", t('linkDates')] }), _jsx("p", { className: "note", children: t('cmpDateHint') }), _jsxs("h3", { children: ["B \u00B7 ", b.shortName, " \u00B7 ", formatYear(year)] }), _jsxs("p", { children: [t('existsBetween'), " ", formatYear(b.existsFrom), " \u2013 ", formatYear(b.existsTo)] }), !s.linkDates && _jsxs(_Fragment, { children: [_jsx(YearField, { t: t, year: year, onYear: setB, id: "year-b" }), _jsx("input", { type: "range", min: toAstronomical(MIN_YEAR), max: MAX_YEAR, value: toAstronomical(year), "aria-label": t('perspectiveB') + ' · ' + t('year'), "aria-valuetext": formatYear(year), onChange: e => setB(fromAstronomical(+e.target.value)) })] }), !dated(b, year) && _jsxs("button", { onClick: () => setB(year < b.existsFrom ? b.existsFrom : b.existsTo), children: [t('jumpTo'), " ", formatYear(year < b.existsFrom ? b.existsFrom : b.existsTo)] })] }) })] });
}
/** Use the resolved observer, not the mere presence of a figure. A manual
 * documentary choice can leave the figure on the map without using it. */
export function CompareScope({ t, pointA, regionalB, noPerspective }) {
    if (!pointA && !regionalB)
        return null;
    const labels = _jsxs(_Fragment, { children: [_jsxs("span", { children: ["A \u00B7 ", t(pointA ? 'cmpPoint' : noPerspective ? 'fgNoPerspShort' : 'cmpRecord')] }), _jsxs("span", { children: ["B \u00B7 ", t(regionalB ? 'cmpRegion' : 'cmpRecord')] })] });
    return regionalB ? _jsxs("details", { className: "cmp-scope", "data-testid": "compare-scope", children: [_jsx("summary", { children: labels }), _jsx("p", { id: "cmp-region", children: t('cmpRegionHint') })] }) : _jsx("div", { className: "cmp-scope", "data-testid": "compare-scope", children: labels });
}
/** Missing evidence is described in the frame, never over the other side's
 * map. Picking a repair date for B preserves A by unlinking the dates. */
export function CompareGap({ t, side, res, perspective, jump, onYear }) {
    if (res.exists && res.features.size)
        return null;
    const y = jump ?? (!res.exists ? (res.year < perspective.existsFrom ? perspective.existsFrom : perspective.existsTo) : null);
    return _jsxs("div", { className: "cmp-gap", "data-testid": 'compare-gap-' + side, role: "status", children: [_jsx("strong", { children: side }), " ", res.exists ? t('yearEmptyTitle') : t('notExistTitle'), y != null && y !== res.year && _jsxs("button", { className: "linkish", onClick: () => onYear(y), children: [t('jumpTo'), " ", formatYear(y)] })] });
}
export function CompareDock({ t, s, patch, children, entries, names, onSelect, single, fog, globe, quiet, svg, onQuiet, onFog, onGlobe, fit, cite, share, pause }) {
    const [tools, showTools] = useState(false);
    const legend = useRef(null);
    const fitLabel = svg ? t('p6WholeWorld') : t('fitKnown');
    const action = (run) => () => { showTools(false); run(); };
    return _jsxs("div", { className: "cmp-dock", role: "group", "aria-label": t('compare'), children: [_jsx("span", { className: "seg", role: "group", "aria-label": t('p6Layout'), children: ['side', 'overlay'].map(layout => {
                    const name = layout === 'side' ? t('cmpSplit') : t('overlay');
                    return _jsxs("button", { "aria-label": name, title: name, "aria-pressed": s.layout === layout, "data-testid": 'compare-' + layout, onClick: () => patch({ layout }), children: [_jsx("svg", { width: "20", height: "18", viewBox: "0 0 20 18", fill: "none", stroke: "currentColor", strokeWidth: "1.5", "aria-hidden": true, children: layout === 'side' ? _jsxs(_Fragment, { children: [_jsx("rect", { x: "1", y: "2", width: "7", height: "14" }), _jsx("rect", { x: "12", y: "2", width: "7", height: "14" })] })
                                    : _jsxs(_Fragment, { children: [_jsx("rect", { x: "1", y: "1", width: "13", height: "11" }), _jsx("rect", { x: "6", y: "6", width: "13", height: "11" })] }) }), _jsx("span", { children: name })] }, layout);
                }) }), _jsx("button", { "data-testid": "compare-legend", "aria-haspopup": "dialog", onClick: () => { pause(); legend.current?.showModal(); }, children: t('legend') }), _jsxs("dialog", { className: "folio cmp-legend", ref: legend, "aria-label": t('cmpKeyTitle'), children: [_jsxs("header", { children: [_jsx("h2", { children: t('cmpKeyTitle') }), _jsx("button", { "aria-label": t('close'), onClick: () => legend.current?.close(), children: "\u00D7" })] }), children] }), _jsx(CompareSummary, { t: t, entries: entries, names: names, single: single, regionalB: isLocalId(s.compareB), onSelect: onSelect, pause: pause }), _jsx("button", { className: "cmp-fit", "data-testid": "compare-fit", onClick: fit, children: fitLabel }), _jsx("button", { "data-testid": "compare-tools", "aria-haspopup": "dialog", "aria-label": t('cmpTools'), title: t('cmpTools'), onClick: () => { pause(); showTools(true); }, children: "\u2022\u2022\u2022" }), _jsx("button", { "data-testid": "focus-map", "aria-pressed": quiet, "aria-label": t('p6FocusMap'), title: t('p6FocusMap'), onClick: onQuiet, children: quiet ? '↙' : '⛶' }), tools && _jsx(Folio, { title: t('cmpTools'), closeLabel: t('close'), onClose: () => showTools(false), children: _jsxs("div", { className: "contents cmp-options", children: [(s.figure || isLocalId(s.compareB)) && _jsxs(_Fragment, { children: [_jsxs("label", { children: [t('fgRole'), " ", _jsx("select", { "data-testid": "role-select", value: s.role, onChange: e => patch({ role: e.target.value }), children: ROLES.map(r => _jsx("option", { value: r, children: t(`fgRole_${r}`) }, r)) })] }), _jsxs("label", { children: [t('fgAccess'), " ", _jsxs("select", { value: s.access, onChange: e => patch({ access: e.target.value }), children: [_jsx("option", { value: "baseline", children: t('fgBaseline') }), _jsx("option", { value: "restricted", children: t('fgRestricted') }), _jsx("option", { value: "connected", children: t('fgConnected') })] })] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: s.evidence === 'attested', onChange: e => patch({ evidence: e.target.checked ? 'attested' : 'reconstruction' }) }), " ", t('fgEvAttested')] }), _jsx("p", { className: "note", children: t('cmpLocalHint') }), isLocalId(s.compareB) && _jsx("p", { className: "note", children: t('cmpRegionHint') })] }), _jsx("button", { onClick: action(fit), children: fitLabel }), !svg && _jsxs(_Fragment, { children: [_jsx("button", { "data-testid": "toggle-fog", "aria-pressed": fog, onClick: action(onFog), children: t('fog') }), _jsx("button", { "data-testid": "toggle-globe", "aria-pressed": globe, onClick: action(onGlobe), children: t('globe') })] }), _jsx("button", { onClick: action(share), children: t('share') }), _jsx("button", { "data-testid": "cite-compare", onClick: action(cite), children: t('citeBtn') })] }) })] });
}
export function CompareHeader({ t, s, patch, data, lang, a, b, pause, openA, time, layers, index, placing, place, exit }) {
    const figure = s.figure ? t('fgMove') : t('fgPlace');
    return _jsxs("div", { className: "cmp-header", role: "group", "aria-label": t('compare'), children: [_jsxs("div", { className: "cmp-pick", children: [_jsx("b", { "aria-hidden": true, children: "A" }), _jsxs("button", { title: a.name, "data-testid": "choose-perspective", "aria-haspopup": "dialog", onClick: openA, children: [a.shortName, " ", _jsx("span", { children: "\u2304" })] })] }), _jsx("button", { className: "yearlink cmp-a-year", "data-testid": "expand-time", onClick: time, "aria-haspopup": "dialog", children: formatYear(s.year) }), _jsx(ComparePartner, { t, s, patch, data, lang, b, pause }), _jsxs("button", { className: "cmp-place", "data-testid": "figure-place", "aria-label": 'A · ' + figure, "aria-pressed": placing, onClick: place, title: figure, children: [_jsxs("svg", { width: "20", height: "22", viewBox: "0 0 20 22", fill: "none", stroke: "currentColor", strokeWidth: "1.7", "aria-hidden": true, children: [_jsx("circle", { cx: "10", cy: "5", r: "3.5" }), _jsx("path", { d: "M4 20v-4a6 6 0 0 1 12 0v4z" })] }), _jsx("span", { children: figure })] }), _jsx("button", { className: "cmp-index", "data-testid": "open-index", onClick: index, "aria-label": t('overview'), title: t('overview'), children: "\u2263" }), _jsx("button", { className: "cmp-layers", "data-testid": "open-layers", "aria-label": t('p6MapLayers'), title: t('p6MapLayers'), onClick: layers, "aria-haspopup": "dialog", children: "\u25EB" }), _jsxs("button", { className: "cmp-exit", "data-testid": "compare-exit", "aria-label": t('p6EndComparison'), title: t('p6EndComparison'), onClick: exit, children: ["\u00D7 ", _jsx("span", { children: t('p6EndComparison') })] })] });
}
