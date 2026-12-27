import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useMemo, useState } from 'react';
import { geoGraticule10, geoPath } from 'd3-geo';
import { witnesses } from '../../data/worldviews';
import { modernPoint, pickWitness, REFERENCE_SIZE, referenceProjection } from '../lib/worldview';
import { forProjection } from './World';
import { HistoricalPlate } from './WorldviewPlates';
import '../worldview.css';
function ReferenceMap({ data, work, current, lang }) {
    const projection = useMemo(() => referenceProjection(work.id), [work.id]);
    const base = useMemo(() => {
        const path = geoPath(projection);
        return _jsxs(_Fragment, { children: [_jsx("path", { d: path({ type: 'Sphere' }) ?? '', fill: "var(--ocean)", stroke: "var(--map-line)" }), _jsx("path", { d: path(forProjection(data.land.geometry)) ?? '', fill: "var(--land)", stroke: "var(--coast)", strokeWidth: ".8" }), _jsx("path", { d: path(geoGraticule10()) ?? '', stroke: "var(--map-line)", strokeWidth: ".7", opacity: ".6", fill: "none" })] });
    }, [data.land, projection]);
    const point = modernPoint(current, data.geometry);
    const pin = point && projection(point);
    const label = current.target?.name[lang];
    const left = !!pin && pin[0] > 685;
    return _jsxs(_Fragment, { children: [base, pin && _jsxs("g", { transform: `translate(${pin[0]} ${pin[1]})`, children: [_jsx("circle", { r: 17, fill: "none", stroke: "var(--focus)", strokeWidth: "2.5", strokeDasharray: current.target?.disputed ? '5 4' : undefined }), _jsx("circle", { r: 5, fill: "var(--accent)", stroke: "var(--bg)", strokeWidth: 2 }), _jsx("path", { d: left ? 'M-12 -12 L-36 -36 H-57' : 'M12 -12 L36 -36 H57', stroke: "var(--text)", fill: "none", strokeWidth: "2" }), _jsxs("text", { className: "wv-reference-label", x: left ? -64 : 64, y: -27, textAnchor: left ? 'end' : 'start', children: [label, current.target?.disputed ? ' ?' : ''] })] })] });
}
function Sheet({ data, lang, modern, work }) {
    // Remount for a different document. Comparing maps deliberately keeps the selected question.
    const [index, setIndex] = useState(0);
    const detail = work.details[index];
    const cs = lang === 'cs';
    const [width, height] = modern ? REFERENCE_SIZE : work.size;
    const insight = {
        depiction: cs ? 'Na předloze' : 'On the map',
        interpretation: cs ? 'Odborný výklad' : 'Interpretation',
        contested: cs ? 'Sporný výklad' : 'Contested reading',
    }[detail.evidence];
    const group = cs ? 'Co na mapě hledat' : 'What to look for';
    const modernLabel = detail.target?.name[lang] ?? (cs ? 'Bez přímého protějšku' : 'No direct match');
    const sources = useId();
    const description = modern ? modernLabel + '. ' + detail.comparison[lang] : work.description[lang];
    return _jsxs(_Fragment, { children: [_jsxs("figure", { className: "wv-figure", children: [_jsx("div", { className: "wv-frame", children: _jsxs("div", { className: "wv-sheet", style: { '--ratio': width / height }, children: [_jsxs("svg", { "data-testid": "wv-map", className: "wv-plate", viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": description, children: [_jsx("title", { children: description }), modern ? _jsx(ReferenceMap, { data: data, work: work, current: detail, lang: lang })
                                            : _jsx(HistoricalPlate, { id: work.id, lang: lang })] }), !modern && work.details.map((d, i) => _jsx("button", { type: "button", className: "wv-pin", "aria-pressed": i === index, style: { left: d.pin[0] / width * 100 + '%', top: d.pin[1] / height * 100 + '%' }, "aria-label": `${i + 1} · ${d.label[lang]}`, title: d.label[lang], onClick: () => setIndex(i), children: _jsx("span", { children: i + 1 }) }, i))] }) }), _jsx("figcaption", { className: "wv-caption", children: modern ? _jsxs(_Fragment, { children: [_jsx("span", { children: cs ? 'Dnešní pobřeží · sever nahoře' : 'Modern coastlines · north up' }), _jsxs("span", { children: ["Equal Earth \u00B7 Natural Earth", work.id === 'babylon' && detail.target && ' · Pleiades'] })] }) : _jsxs(_Fragment, { children: [_jsx("span", { children: cs ? 'Vlastní schéma bez měřítka' : 'Our schematic · not to scale' }), _jsx("span", { children: work.orientation[lang] })] }) })] }), _jsxs("aside", { className: "wv-notes", "aria-label": group, children: [_jsxs("div", { className: "wv-heading", children: [_jsx("h2", { children: work.title[lang] }), _jsx("p", { children: work.context[lang] })] }), _jsx("div", { className: "wv-choices", role: "group", "aria-label": group, children: work.details.map((d, i) => _jsxs("button", { type: "button", "data-testid": 'wv-point-' + (i + 1), "aria-pressed": i === index, onClick: () => setIndex(i), children: [_jsx("span", { children: i + 1 }), d.label[lang]] }, i)) }), _jsxs("div", { className: "wv-reading", "data-testid": "wv-reading", "aria-live": "polite", "aria-atomic": "true", children: [_jsx("strong", { children: modern ? modernLabel + (detail.target?.disputed ? ' ?' : '') : insight }), _jsxs("p", { children: [modern ? detail.comparison[lang] : detail.reading[lang], " ", _jsxs("sup", { "aria-describedby": sources, children: ["[", detail.refs.join(', '), "]"] })] })] }), _jsxs("details", { id: sources, "data-testid": "wv-sources", className: "wv-sources", children: [_jsxs("summary", { children: [cs ? 'Prameny a výklad' : 'Sources and reading', " (", work.sources.length, ")"] }), _jsx("ol", { children: work.sources.map((s, i) => _jsxs("li", { children: [_jsxs("a", { href: s.url, target: "_blank", rel: "noreferrer", children: [s.title, " \u2197"] }), _jsx("small", { children: s.locator })] }, s.url)) })] }), _jsx("p", { className: "wv-limit", children: cs
                            ? 'Každé datum vybírá konkrétní mapu. Schéma zachycuje vybrané rysy tohoto díla. Nelze z něj vyčíst, jak se měnily představy celé společnosti.'
                            : 'Each date selects a specific map. The diagram highlights features of that work. It cannot show how an entire society’s worldview changed over time.' })] })] });
}
export default function Worldview({ data, lang, witness, modern, onChange }) {
    const work = pickWitness(witnesses, witness);
    const cs = lang === 'cs';
    const n = witnesses.indexOf(work);
    const date = cs ? 'Období a předloha' : 'Period and map';
    return _jsxs("section", { className: "wv", "aria-label": cs ? 'Historické představy o světě' : 'Historical Worldview', "data-testid": "worldview", "data-witness": work.id, "data-layer": modern ? 'modern' : 'historical', children: [_jsxs("div", { className: "wv-header", children: [_jsxs("span", { className: "wv-kicker", "data-testid": "wv-scope", children: [cs ? 'Rekonstrukce vybrané mapy' : 'Selected map reconstruction', " \u00B7 Beta"] }), _jsxs("div", { className: "wv-picker", children: [_jsx("button", { type: "button", disabled: !n, "aria-label": cs ? 'Starší mapa' : 'Earlier map', onClick: () => onChange(witnesses[n - 1].id, modern), children: "\u2039" }), _jsx("select", { "data-testid": "wv-select", "aria-label": date, value: work.id, onChange: e => onChange(e.target.value, modern), children: witnesses.map(w => _jsxs("option", { value: w.id, children: [w.date[lang], " \u00B7 ", w.name[lang]] }, w.id)) }), _jsx("button", { type: "button", disabled: n === witnesses.length - 1, "aria-label": cs ? 'Pozdější mapa' : 'Later map', onClick: () => onChange(witnesses[n + 1].id, modern), children: "\u203A" })] }), _jsxs("div", { className: "wv-layers", role: "group", "aria-label": cs ? 'Porovnat s dneškem' : 'Compare with today', children: [_jsx("button", { type: "button", "data-testid": "wv-historical", "aria-pressed": !modern, onClick: () => onChange(work.id, false), children: cs ? 'Historické schéma' : 'Historical diagram' }), _jsx("button", { type: "button", "data-testid": "wv-modern", "aria-pressed": modern, onClick: () => onChange(work.id, true), children: cs ? 'Dnešní mapa' : 'Modern map' })] })] }), _jsx(Sheet, { work: work, data: data, lang: lang, modern: modern }, work.id)] });
}
