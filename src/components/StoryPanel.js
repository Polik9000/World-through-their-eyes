import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { loadStories } from '../lib/data';
import { clsKey } from '../lib/messages';
/** Story menu (storyId null) or the docked step card. Steps only point at existing atlas data; the claims shown are read from the atlas. */
export default function StoryPanel({ t, atlas, storyId, step, onOpen, onStep, onClose }) {
    const [stories, setStories] = useState(null);
    const [err, setErr] = useState(null);
    const ref = useRef(null);
    useEffect(() => { loadStories().then(setStories).catch((e) => setErr(String(e))); }, []);
    useEffect(() => { ref.current?.querySelector('button')?.focus(); }, [storyId]);
    const story = stories?.find((s) => s.id === storyId);
    if (!storyId) {
        return (_jsx("div", { className: "modal", role: "dialog", "aria-modal": "true", "aria-label": t('stTitle'), onKeyDown: (e) => { if (e.key === 'Escape')
                onClose(); }, ref: ref, children: _jsxs("div", { className: "modal-body", children: [_jsxs("header", { children: [_jsx("h2", { children: t('stTitle') }), _jsx("button", { className: "close", onClick: onClose, "aria-label": t('close'), children: "\u2715" })] }), _jsx("p", { className: "note", children: t('stIntro') }), err && _jsx("p", { role: "alert", children: err }), _jsx("ul", { className: "story-list", children: (atlas.storyIndex ?? []).map((s) => (_jsx("li", { children: _jsxs("button", { className: "story-open", onClick: () => onOpen(s.id), "data-story": s.id, children: [_jsx("b", { children: s.title }), _jsx("span", { children: s.summary }), _jsxs("small", { children: [s.steps, " ", t('stSteps')] })] }) }, s.id))) })] }) }));
    }
    if (!story)
        return _jsx("aside", { className: "story-card", "aria-live": "polite", children: _jsx("p", { className: "note", children: t('loading') }) });
    const n = Math.max(0, Math.min(story.steps.length - 1, step)), st = story.steps[n];
    const claims = (st.claimIds ?? []).map((id) => atlas.claims.find((c) => c.id === id)).filter(Boolean);
    return (_jsxs("aside", { className: "story-card", role: "region", "aria-label": story.title, "data-testid": "story-card", ref: ref, onKeyDown: (e) => { if (e.key === 'Escape')
            onClose(); }, children: [_jsxs("header", { children: [_jsxs("span", { className: "note", children: [story.title, " \u00B7 ", t('stStep').replace('{n}', String(n + 1)).replace('{m}', String(story.steps.length))] }), _jsx("button", { className: "close", onClick: onClose, "aria-label": t('stExit'), children: "\u2715" })] }), _jsx("h3", { children: st.title }), _jsx("p", { children: st.text }), st.caution && _jsxs("p", { className: "note caution", "data-testid": "story-caution", children: ["\u26A0 ", st.caution] }), claims.map((c) => (_jsxs("div", { className: "story-claim", children: [_jsxs("p", { children: [_jsx("span", { className: `badge kt ${c.knowledgeType}`, children: t(clsKey(c.knowledgeType)) }), " ", _jsx("span", { className: "badge", children: t(`conf_${c.confidence}`) }), " ", c.description] }), _jsx("ul", { className: "srcs", children: c.citations.map((ct, i) => { const s = atlas.sources.find((x) => x.id === ct.sourceId); return _jsxs("li", { className: "src", children: [_jsxs("span", { className: "src-main", children: [s ? _jsx("cite", { children: s.title.split('(')[0].slice(0, 80) }) : ct.sourceId, " \u2014 ", ct.locator] }), s && _jsx("span", { className: `badge ver ${c.verification.level === 'passage_supports' ? 'passage_supports' : s.verification}`, children: t(`ver_${s.verification}`) })] }, i); }) })] }, c.id))), _jsxs("nav", { className: "story-nav", children: [_jsxs("button", { onClick: onClose, children: [t('p6OpenAtlas'), " \u2197"] }), _jsx("button", { onClick: () => onStep(story, n - 1), disabled: n === 0, "data-testid": "story-prev", children: t('stPrev') }), _jsx("button", { onClick: () => onStep(story, n + 1), disabled: n === story.steps.length - 1, "data-testid": "story-next", children: t('stNext') })] })] }));
}
