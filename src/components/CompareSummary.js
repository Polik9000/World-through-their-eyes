import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Folio } from './Folio';
const order = [
    'both_agree', 'both_differ', 'one_misconception_a', 'one_misconception_b', 'both_misconception',
    'one_legendary_a', 'one_legendary_b', 'same_feature_different_extent', 'involves_reconstruction',
    'only_a', 'only_b', 'a_explicit_unknown', 'b_explicit_unknown',
];
/** Open the full list only on demand. A name leads to the evidence on the corresponding side. */
export default function CompareSummary({ t, entries, names, onSelect, single, regionalB, pause }) {
    const [open, setOpen] = useState(false);
    const by = new Map();
    if (open)
        for (const [id, e] of entries) {
            if (!by.has(e.relation))
                by.set(e.relation, []);
            by.get(e.relation).push(id);
        }
    return _jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: "cmp-open-summary", "data-testid": "compare-toggle", "aria-haspopup": "dialog", "aria-expanded": open, onClick: () => { pause(); setOpen(true); }, children: [t('cmpSummary'), " ", _jsxs("span", { children: ["(", entries.size, ")"] })] }), open && _jsx(Folio, { title: t('cmpHeading'), closeLabel: t('close'), onClose: () => setOpen(false), children: _jsxs("section", { "data-testid": "compare-summary", className: "cmp-relations", children: [single && _jsx("p", { className: "warn", children: t('cmpSingle') }), regionalB && _jsx("p", { className: "note", children: t('cmpRegionHint') }), _jsx("p", { className: "note", children: t('cmpNote') }), order.filter(r => by.has(r)).map(r => _jsxs("section", { "data-rel": r, children: [_jsxs("h3", { children: [t(`rel_${r}`), " (", by.get(r).length, ")"] }), by.get(r).map(id => {
                                    const side = entries.get(id)?.state === 'onlyB' ? 'B' : 'A';
                                    return _jsxs("button", { "data-side": side, onClick: () => { setOpen(false); onSelect(id, side); }, children: [names.get(id) ?? id, " \u2197"] }, id);
                                })] }, r))] }) })] });
}
