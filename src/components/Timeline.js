import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { MAX_YEAR, MIN_YEAR, addYears, fromAstronomical, parseYear, toAstronomical, yearToSlider, formatYear } from '../lib/years';
export const SPEEDS = [10, 25, 50, 100, 250];
export function YearField({ t, year, onYear, onTyped, id }) {
    const [text, setText] = useState(String(Math.abs(year)));
    const [bad, setBad] = useState(false);
    const era = year < 0 ? 'BCE' : 'CE';
    useEffect(() => { setText(String(Math.abs(year))); setBad(false); }, [year]);
    // A typed year without an era suffix is a year CE ("1000" means 1000 CE); BCE needs the suffix or the era button.
    const commit = (v) => {
        const y = parseYear(v, 'CE');
        if (y == null || y < MIN_YEAR || y > MAX_YEAR) {
            setBad(true);
            return;
        }
        setBad(false);
        (onTyped ?? onYear)(y);
    };
    const setEra = (e) => { const typed = parseYear(text, 'CE'); const n = typed != null ? Math.abs(typed) : Math.abs(year); onYear(Math.max(MIN_YEAR, Math.min(MAX_YEAR, e === 'BCE' ? -n : n))); };
    return (_jsxs("span", { className: "yearfield", children: [_jsx("input", { id: id, className: "year-input", type: "text", inputMode: "numeric", value: text, "aria-label": t('yearInput'), "aria-invalid": bad, "aria-describedby": bad ? `${id}-err` : `${id}-hint`, onChange: (e) => setText(e.target.value), onFocus: (e) => e.target.select(), onBlur: () => { if (text !== String(Math.abs(year)))
                    commit(text); }, onKeyDown: (e) => { if (e.key === 'Enter' && text !== String(Math.abs(year)))
                    commit(text); } }), _jsxs("span", { className: "era-toggle", role: "group", "aria-label": t('era'), children: [_jsx("button", { type: "button", className: "era-btn", "aria-pressed": era === 'BCE', onClick: () => setEra('BCE'), children: t('p6EraBce') }), _jsx("button", { type: "button", className: "era-btn", "aria-pressed": era === 'CE', onClick: () => setEra('CE'), children: t('p6EraCe') })] }), _jsx("span", { id: `${id}-hint`, className: "sr", children: t('yearHint') }), bad && _jsx("span", { id: `${id}-err`, className: "err", role: "alert", children: t('invalidYear') })] }));
}
export default function Timeline(p) {
    const { t } = p;
    const start = p.modern ? 1800 : MIN_YEAR;
    const at = (y) => yearToSlider(Math.max(start, y), start);
    const minA = toAstronomical(start), maxA = toAstronomical(MAX_YEAR);
    const step = (e) => {
        const k = e.key;
        if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown')
            return;
        if (!e.shiftKey && !e.ctrlKey && !e.metaKey)
            return; // native ±1 year
        e.preventDefault();
        const n = (e.ctrlKey || e.metaKey ? 100 : 10) * (k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : 1);
        p.onYear(Math.max(start, Math.min(MAX_YEAR, addYears(p.year, n))));
    };
    const per = p.perspective;
    const band = per && per.existsTo >= start ? { left: at(per.existsFrom) * 100, width: Math.max(0.3, (at(per.existsTo) - at(per.existsFrom)) * 100) } : null;
    const ticks = p.modern ? [1800, 1850, 1900, 1950, 2000] : [-3000, -2000, -1000, 1, 1000, 2000];
    const rangeRef = useRef(null);
    const previous = t(p.localYears ? 'prevModelYear' : 'prevEvent');
    const next = t(p.localYears ? 'nextModelYear' : 'nextEvent');
    const eraAt = (at(-1) + at(1)) / 2;
    return (_jsxs("section", { className: `timeline${p.compact ? ' compact' : ''}`, "aria-label": p.label ?? t('timeline'), children: [_jsxs("div", { className: "tl-row", children: [_jsx("button", { className: "icon-btn", onClick: p.onPrev, "aria-label": previous, title: `${previous} (,)`, children: "\u2039" }), _jsx("button", { className: "icon-btn play", onClick: () => p.onPlay(!p.playing), "aria-label": p.playing ? t('pause') : t('play'), "aria-pressed": p.playing, title: `${p.playing ? t('pause') : t('play')} (P)`, children: p.playing ? 'Ⅱ' : '▷' }), _jsx("button", { className: "icon-btn", onClick: p.onNext, "aria-label": next, title: `${next} (.)`, children: "\u203A" }), _jsx(YearField, { t: t, year: p.year, onYear: p.onYear, onTyped: p.onTyped, id: `year-${p.label ?? 'a'}` }), !p.hideSpeed && _jsxs("label", { className: "speed", children: [_jsx("span", { className: "sr", children: t('speed') }), _jsx("select", { "aria-label": t('speed'), value: p.speed, onChange: (e) => p.onSpeed(Number(e.target.value)), children: SPEEDS.map((s) => _jsxs("option", { value: s, children: [s, " ", t('yearsPerSecond')] }, s)) })] }), _jsx("span", { className: "tl-readout", "aria-live": "polite", children: formatYear(p.year) })] }), _jsxs("div", { className: "tl-track", children: [band && _jsx("div", { className: "tl-band", style: { left: `${band.left}%`, width: `${band.width}%` }, "aria-hidden": true }), _jsx("input", { ref: rangeRef, type: "range", className: "tl-range", min: minA, max: maxA, step: 1, value: toAstronomical(p.year), "aria-label": t('year'), "aria-valuetext": formatYear(p.year), onKeyDown: step, onChange: (e) => p.onYear(fromAstronomical(Number(e.target.value))) }), !p.modern && _jsxs("div", { className: "tl-era", style: { left: `${eraAt * 100}%` }, "aria-hidden": true, "data-testid": "era-divider", children: [_jsx("i", {}), _jsxs("span", { className: "bce", children: [t('p6EraBce'), " \u25C2"] }), _jsxs("span", { className: "ce", children: ["\u25B8 ", t('p6EraCe')] })] }), p.localYears ? _jsx("div", { className: "tl-events tl-local-years", "data-testid": "local-years", "aria-hidden": "true", children: p.localYears.filter(y => y >= start).map(y => _jsx("i", { style: { left: `${at(y) * 100}%` } }, y)) }) : _jsx("div", { className: "tl-events", children: p.events.filter(ev => ev.year >= start).map((ev) => (_jsx("button", { className: `tl-event${p.relevant.has(ev.id) ? ' rel' : ''}`, style: { left: `${at(ev.year) * 100}%` }, title: `${formatYear(ev.year)}${ev.approximate ? ` (${t('tlApprox')})` : ''} — ${ev.title}`, "aria-label": `${ev.title}, ${formatYear(ev.year)}`, onClick: () => p.onYear(ev.year) }, ev.id))) })] }), p.strip && p.strip.length > 0 && (_jsx("div", { className: "tl-strip", role: "group", "aria-label": t('tlStripLabel'), "data-testid": "culture-strip", children: p.strip.filter(b => b.to >= start).map((b) => {
                    const l = at(b.from), r = at(b.to) + 1 / (maxA - minA);
                    return _jsx("button", { type: "button", className: `tl-seg${b.id ? '' : ' none'}${b.generic ? ' generic' : ''}${b.current ? ' current' : ''}`, "data-cert": b.certainty ?? '', "data-zone": b.id ?? '', style: { left: `${l * 100}%`, width: `${Math.max(0.4, (Math.min(1, r) - l) * 100)}%` }, title: `${b.name} · ${formatYear(b.from)} – ${formatYear(b.to)}`, onClick: () => p.onYear(Math.max(b.from, start)), children: _jsx("span", { children: b.name }) }, b.from);
                }) })), _jsx("div", { className: "tl-ticks", "aria-hidden": true, children: ticks.map((y) => _jsx("span", { style: { left: `${at(y) * 100}%`, transform: at(y) < 0.04 ? 'none' : at(y) > 0.96 ? 'translateX(-100%)' : undefined }, children: formatYear(y) }, y)) })] }));
}
