import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { areaFeatureId } from '../lib/local';
import { txt } from '../lib/settlement';
import { formatYear } from '../lib/years';
import { aroundOf, lensOf, lifeOf, whyAbsent } from '../lib/knowledge/explain';
/** Runs a search in short slices, once the reader has stopped moving the figure or the timeline. */
function useSearch(start, paused) {
    const [found, setFound] = useState(null);
    useEffect(() => {
        if (paused)
            return;
        const search = start();
        let timer = window.setTimeout(function slice() {
            for (const until = performance.now() + 8; performance.now() < until;) {
                const step = search.next();
                if (step.done) {
                    setFound({ start, value: step.value });
                    return;
                }
            }
            timer = window.setTimeout(slice);
        }, 150);
        return () => window.clearTimeout(timer);
    }, [start, paused]);
    return found?.start === start ? found.value : null;
}
/** A line of the explanation in the language of the page. */
export function sentence({ key, text, values }, { t, lang, names }) {
    if (!key)
        return text ? txt(text, lang) : '';
    const show = (v) => typeof v === 'number' ? formatYear(v) : typeof v === 'string' ? v
        : 'path' in v ? v.path.map(a => names.get(areaFeatureId(a)) ?? a).join(' → ')
            : 'features' in v ? v.features.map(id => names.get(id) ?? id).join(', ')
                : 'roles' in v ? v.roles.map(r => `${t(`fgRole_${r.role}`)} (${t(`strength_${r.tier}`)})`).join(', ')
                    : txt(v, lang);
    // Czech years end in a full stop of their own.
    return Object.entries(values ?? {}).reduce((s, [k, v]) => s.replace(`{${k}}`, () => show(v)), t(key)).replace(/\.\.(?=\s|$)/g, '.');
}
function Story({ title, facts, refs, open, props }) {
    const { t, ctx, atlas } = props, groups = [];
    for (const f of facts) {
        const last = groups[groups.length - 1];
        if (last?.[0].label === f.label)
            last.push(f);
        else
            groups.push([f]);
    }
    const sources = [...new Set([...refs, ...facts.flatMap(f => f.refs)])].flatMap(id => {
        const ref = ctx.S.bibliography[id] ?? atlas.sources.find(s => s.id === id);
        return ref ? [{ id, title: ref.title, url: ref.url }] : [];
    });
    return _jsxs(_Fragment, { children: [groups.length > 0 && _jsxs("section", { className: "story", "data-testid": "knowledge-story", children: [_jsx("h3", { children: t(title) }), _jsx("dl", { children: groups.map((g, i) => _jsxs("div", { children: [_jsx("dt", { children: t(g[0].label) }), g.map((f, j) => _jsxs("dd", { "data-fact": f.key ?? 'text', "data-support": f.support, children: [sentence(f, props), f.support && _jsxs(_Fragment, { children: [" ", _jsx("small", { children: t(`fact_${f.support}`) })] })] }, j))] }, i)) })] }), sources.length > 0 && _jsxs("details", { open: open, "data-testid": "evidence-links", children: [_jsx("summary", { children: t('originSource') }), _jsx("p", { className: "note", children: t('cModelLimit') }), _jsx("ul", { children: sources.map(s => _jsx("li", { children: s.url ? _jsx("a", { href: s.url, target: "_blank", rel: "noreferrer", children: s.title }) : _jsx("cite", { children: s.title }) }, s.id)) })] })] });
}
/** Where a modelled estimate comes from, what keeps it, who else had it here and for how long. `said` is a sentence the page already shows. */
export function KnowledgeStory({ refs, open, said, ...props }) {
    const { ctx, land, observer, featureId, pick, playing } = props;
    const facts = useMemo(() => lifeOf(ctx, observer, featureId), [ctx, observer, featureId]);
    const around = useSearch(useCallback(() => aroundOf(lensOf(ctx, land, observer, pick), observer, featureId), [ctx, land, observer, pick, featureId]), playing);
    return _jsx(Story, { title: "lifeTitle", facts: [...facts.filter(f => !said || f.text?.en !== said), ...(around ?? [])], refs: [...refs, ...facts.flatMap(f => f.refs)], open: open, props: props });
}
/** Why a place is missing: what ended, who else had it and which way was closed. */
export function KnowledgeGap(props) {
    const { ctx, land, observer, featureId, pick, playing } = props;
    const facts = useSearch(useCallback(() => whyAbsent(lensOf(ctx, land, observer, pick), observer, featureId), [ctx, land, observer, pick, featureId]), playing);
    return facts && _jsx(Story, { title: "gapTitle", facts: facts, refs: [], open: false, props: props });
}
