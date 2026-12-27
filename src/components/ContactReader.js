import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useState } from 'react';
import { txt } from '../lib/settlement';
import { ROLES } from '../lib/roles';
import { formatYear } from '../lib/years';
// Read the actual channel records so that a new direction automatically gets a
// working entry point. The suggested role is always eligible under baseline access.
export default function ContactReader({ lang, t, settlement, visit }) {
    const events = new Map();
    for (const c of settlement.channels) {
        if (!c.id || !c.site)
            continue;
        const id = c.id.split(':')[0];
        if (!events.has(id))
            events.set(id, []);
        events.get(id).push(c);
    }
    const [id, setId] = useState('taino-return');
    const rows = events.get(id) ?? [...events.values()][0];
    if (!rows)
        return null;
    const event = rows[0];
    return _jsxs("section", { className: "contact-reader", "data-testid": "contact-reader", children: [_jsx("select", { "aria-label": t('contactSelect'), value: id, onChange: e => setId(e.target.value), children: [...events].map(([key, [c]]) => _jsxs("option", { value: key, children: [formatYear(c.evidenceYear), " \u00B7 ", txt(c.name, lang)] }, key)) }), _jsx("h3", { children: txt(event.name, lang) }), event.context && _jsx("p", { children: txt(event.context, lang) }), _jsxs("p", { className: "note", children: [t('contactHint'), " ", t('traceEnd')] }), _jsx("div", { className: "contact-directions", children: rows.map(c => {
                    const role = ROLES.find(r => c.roles[r] === 'probable') ?? ROLES.find(r => c.roles[r]);
                    const { lon, lat, name } = c.site;
                    return _jsxs("button", { "data-testid": 'visit-' + c.id, onClick: () => visit({ lon, lat }, c.from, role, c.targets[0]), children: [_jsxs("strong", { children: [txt(name, lang), " \u00B7 ", formatYear(c.from)] }), _jsxs("span", { children: [t(('fgRole_' + role)), " \u2192"] })] }, c.id);
                }) }), _jsxs("details", { children: [_jsx("summary", { children: t('originSource') }), _jsx("ul", { children: event.refs.map(ref => {
                            const { url, title } = settlement.bibliography[ref];
                            return _jsx("li", { children: _jsx("a", { href: url, target: "_blank", rel: "noreferrer", children: title }) }, ref);
                        }) })] })] });
}
