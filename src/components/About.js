import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
import { atlasStats } from '../lib/stats';
import { msg } from '../lib/messages';
import knowledgeSources from '../../data/knowledge/sources.json';
const POINTS = ['abColour', 'abFog', 'abHatch', 'abOutlines', 'abShape', 'abVerif', 'abRecon', 'abIndiv'];
export default function About({ t, atlas, onClose }) {
    const ref = useRef(null);
    useEffect(() => { ref.current?.querySelector('button')?.focus(); }, []);
    const c = atlas.meta.counts, st = atlasStats(atlas);
    return (_jsx("div", { className: "modal", role: "dialog", "aria-modal": "true", "aria-label": t('about'), onKeyDown: (e) => { if (e.key === 'Escape')
            onClose(); }, ref: ref, children: _jsxs("div", { className: "modal-body", children: [_jsxs("header", { children: [_jsx("h2", { children: t('about') }), _jsx("button", { className: "close", onClick: onClose, "aria-label": t('close'), children: "\u2715" })] }), _jsx("p", { children: t('abIntro') }), _jsx("h3", { children: t('abReadTitle') }), _jsx("ul", { children: POINTS.map((p) => _jsxs("li", { children: [_jsx("strong", { children: t(`${p}T`) }), " ", t(p)] }, p)) }), _jsxs("h3", { children: [t('abStatus'), ": ", t(`abStatus_${atlas.meta.datasetStatus}`)] }), _jsxs("p", { children: [t('draftBanner'), " ", msg('abCounts', c), " ", msg('abReview', { checked: st.claimsByLevel.passage_supports ?? 0, claims: st.claims, expert: st.expertReviewed })] }), _jsx("p", { children: t('abRepo').split(/(\{[ab]\})/).map((x, i) => x === '{a}' ? _jsx("code", { children: "docs/HISTORICAL_METHODOLOGY.md" }, i) : x === '{b}' ? _jsx("code", { children: "CONTRIBUTING.md" }, i) : x) }), _jsxs("p", { className: "note", "data-testid": "data-credits", children: [t('abModernData'), ' ', ['kn-schooling', 'kn-literacy'].map(id => _jsxs("span", { children: [_jsx("a", { href: knowledgeSources[id].url, target: "_blank", rel: "noreferrer", children: knowledgeSources[id].title }), " \u00B7", ' '] }, id)), _jsx("a", { href: "https://creativecommons.org/licenses/by/4.0/", target: "_blank", rel: "noreferrer", children: "CC BY 4.0" })] }), _jsx("p", { className: "note", children: t('shortcuts') })] }) }));
}
