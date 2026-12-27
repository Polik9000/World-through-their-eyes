import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { formatYear } from '../lib/years';
import { perspectiveExistsAt } from '../lib/resolve';
const GROUPS = [{ type: 'aggregate' }, { type: 'civilization' }, { type: 'community' }, { type: 'social_group' }, { type: 'individual' }];
export default function PerspectivePanel(p) {
    const sel = p.atlas.perspectives.find((x) => x.id === p.selected);
    const [q, setQ] = useState('');
    const [tf, setTf] = useState('all');
    const nClaims = (id) => p.atlas.claims.reduce((n, c) => n + (c.perspectiveId === id ? 1 : 0), 0);
    const match = (x) => (tf === 'all' || x.type === tf) && (!q.trim() || `${x.name} ${x.shortName} ${x.description}`.toLowerCase().includes(q.trim().toLowerCase()));
    const any = p.atlas.perspectives.some(match);
    return (_jsxs("nav", { className: "persp", "aria-label": p.label ?? p.t('perspectives'), children: [_jsx("input", { className: "persp-filter", type: "search", value: q, onChange: (e) => setQ(e.target.value), placeholder: p.t('filterPerspectives'), "aria-label": p.t('filterPerspectives') }), _jsx("div", { className: "persp-types", role: "group", "aria-label": p.t('filterByType'), children: ['all', ...GROUPS.map((g) => g.type)].map((k) => _jsx("button", { className: tf === k ? 'on' : '', "aria-pressed": tf === k, onClick: () => setTf(k), "data-type": k, children: k === 'all' ? p.t('filterAll') : p.t(`p6Persp_${k}_short`) }, k)) }), !any && _jsx("p", { className: "note", children: p.t('noPerspectiveMatch') }), GROUPS.map((g) => {
                const items = p.atlas.perspectives.filter((x) => x.type === g.type && match(x)).sort((a, b) => a.existsFrom - b.existsFrom);
                if (!items.length)
                    return null;
                return (_jsxs("div", { className: "persp-group", children: [_jsx("h3", { children: p.t(`p6Persp_${g.type}_label`) }), _jsx("ul", { children: items.map((x) => {
                                const here = perspectiveExistsAt(x, p.year, p.atlas);
                                return (_jsx("li", { children: _jsxs("button", { className: `persp-item${x.id === p.selected ? ' on' : ''}${here ? '' : ' away'}`, "aria-pressed": x.id === p.selected, onClick: () => p.onSelect(x.id), "data-id": x.id, children: [_jsx("span", { className: "pname", children: x.name }), _jsxs("span", { className: "pyears", children: [formatYear(x.existsFrom), " \u2013 ", formatYear(x.existsTo), " \u00B7 ", nClaims(x.id), " ", p.t('claimsCount'), here ? '' : ' · ' + p.t('p6Jump')] })] }) }, x.id));
                            }) })] }, g.type));
            }), !p.hideToggles && (_jsxs("div", { className: "persp-opts", children: [!!sel?.communityIds?.length && (_jsxs("label", { title: p.t('includeCommunityHint'), children: [_jsx("input", { type: "checkbox", checked: p.includeCommunity, onChange: (e) => p.onCommunity(e.target.checked) }), " ", p.t('includeCommunity'), _jsx("small", { children: p.t('includeCommunityHint') })] })), _jsxs("label", { title: p.t('showPossibleHint'), children: [_jsx("input", { type: "checkbox", checked: p.includePossible, onChange: (e) => p.onPossible(e.target.checked) }), " ", p.t('showPossible'), _jsx("small", { children: p.t('showPossibleHint') })] })] }))] }));
}
