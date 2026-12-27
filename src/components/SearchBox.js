import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { buildSearchIndex, search } from '../lib/search';
export default function SearchBox({ t, atlas, perspectiveId, onPick }) {
    const idx = useMemo(() => buildSearchIndex(atlas), [atlas]);
    const [q, setQ] = useState(''), [open, setOpen] = useState(false), [active, setActive] = useState(0);
    const hits = useMemo(() => search(idx, q, perspectiveId), [idx, q, perspectiveId]);
    const pick = (i) => { const h = hits[i]; if (!h)
        return; onPick(h.featureId); setQ(''); setOpen(false); };
    return (_jsxs("div", { className: "search", role: "search", children: [_jsx("input", { type: "search", value: q, placeholder: t('searchPlaceholder'), "aria-label": t('search'), role: "combobox", "aria-expanded": open && hits.length > 0, "aria-controls": "search-list", "aria-autocomplete": "list", onChange: (e) => { setQ(e.target.value); setOpen(true); setActive(0); }, onFocus: () => setOpen(true), onBlur: () => setTimeout(() => setOpen(false), 120), onKeyDown: (e) => { if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActive((a) => Math.min(hits.length - 1, a + 1));
                }
                else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActive((a) => Math.max(0, a - 1));
                }
                else if (e.key === 'Enter')
                    pick(active);
                else if (e.key === 'Escape') {
                    setOpen(false);
                    setQ('');
                } } }), open && hits.length > 0 && (_jsx("ul", { id: "search-list", className: "search-list", role: "listbox", children: hits.map((h, i) => (_jsxs("li", { role: "option", "aria-selected": i === active, className: i === active ? 'on' : '', onMouseDown: (e) => { e.preventDefault(); pick(i); }, children: [_jsx("strong", { children: h.matched }), h.matched !== h.label && _jsxs("span", { children: [" \u00B7 ", h.label] }), h.perspectiveIds.length > 0 && _jsx("small", { children: h.perspectiveIds.map((id) => atlas.perspectives.find((p) => p.id === id)?.shortName ?? id).join(', ') })] }, h.featureId))) }))] }));
}
