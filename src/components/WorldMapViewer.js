import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadWorldMaps } from '../lib/data';
const img = (file, w) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`;
const MIN = 1, MAX = 8;
/** Allowed relative difference between the loaded image's aspect ratio and the one the annotations were placed on. */
export const ASPECT_TOLERANCE = 0.03;
export function aspectOk(natW, natH, w, h) {
    if (!(natW > 0 && natH > 0))
        return false;
    return Math.abs(natW / natH - w / h) / (w / h) <= ASPECT_TOLERANCE;
}
/** One pannable, zoomable image pane. Annotation positions are normalised image coordinates; nothing here knows about longitude/latitude. */
function Pane({ t, atlas, wm, selected, onSelect, label }) {
    const box = useRef(null);
    const [cam, setCam] = useState({ k: 1, x: 0, y: 0 });
    const [size, setSize] = useState({ w: 600, h: 400 });
    const [imgState, setImgState] = useState('loading');
    const [attempt, setAttempt] = useState(0);
    const drag = useRef(null);
    const gm = atlas.maps.find((m) => m.id === wm.mapId);
    const { width, height } = wm.coordinateSpace;
    // fit the whole image in the box at k = 1
    const fitScale = Math.min(size.w / width, size.h / height);
    const iw = width * fitScale, ih = height * fitScale;
    useEffect(() => {
        const el = box.current;
        if (!el)
            return;
        const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
        ro.observe(el);
        setSize({ w: el.clientWidth, h: el.clientHeight });
        return () => ro.disconnect();
    }, []);
    const clamp = useCallback((c) => {
        const k = Math.max(MIN, Math.min(MAX, c.k));
        const sw = iw * k, sh = ih * k;
        const mx = Math.max(0, (sw - size.w) / 2) + 40, my = Math.max(0, (sh - size.h) / 2) + 40;
        return { k, x: Math.max(-mx, Math.min(mx, c.x)), y: Math.max(-my, Math.min(my, c.y)) };
    }, [iw, ih, size]);
    const zoomAt = (f, px = size.w / 2, py = size.h / 2) => setCam((c) => {
        const k = Math.max(MIN, Math.min(MAX, c.k * f)), r = k / c.k;
        const cx = size.w / 2, cy = size.h / 2;
        return clamp({ k, x: (px - cx) - ((px - cx) - c.x) * r, y: (py - cy) - ((py - cy) - c.y) * r });
    });
    const sel = wm.annotations.find((a) => a.id === selected) ?? null;
    const focus = (a) => setCam((c) => { const k = Math.max(c.k, 2.5); return clamp({ k, x: -(a.x - 0.5) * iw * k, y: -(a.y - 0.5) * ih * k }); });
    return (_jsxs("section", { className: "wm-pane", "aria-label": label, children: [_jsx("h3", { children: wm.title }), _jsxs("div", { className: "wm-toolbar", role: "group", "aria-label": t('wmControls'), children: [_jsx("button", { onClick: () => zoomAt(1.5), "aria-label": t('wmZoomIn'), children: "\uFF0B" }), _jsx("button", { onClick: () => zoomAt(1 / 1.5), "aria-label": t('wmZoomOut'), children: "\uFF0D" }), _jsx("button", { onClick: () => setCam({ k: 1, x: 0, y: 0 }), children: t('wmReset') }), _jsxs("span", { className: "note", "aria-live": "polite", children: ["\u00D7", cam.k.toFixed(1)] })] }), _jsx("div", { className: "wm-view", ref: box, tabIndex: 0, role: "application", "aria-label": `${wm.title}. ${t('wmKeys')}`, "data-testid": "wm-view", "data-status": imgState, onWheel: (e) => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); }, onPointerDown: (e) => { if (e.target.closest('button'))
                    return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; }, onPointerMove: (e) => { const d = drag.current; if (d)
                    setCam((c) => clamp({ ...c, x: d.cx + e.clientX - d.x, y: d.cy + e.clientY - d.y })); }, onPointerUp: () => { drag.current = null; }, onPointerCancel: () => { drag.current = null; }, onLostPointerCapture: () => { drag.current = null; }, onKeyDown: (e) => {
                    const s = 40;
                    if (e.key === '+' || e.key === '=')
                        zoomAt(1.3);
                    else if (e.key === '-')
                        zoomAt(1 / 1.3);
                    else if (e.key === 'ArrowLeft')
                        setCam((c) => clamp({ ...c, x: c.x + s }));
                    else if (e.key === 'ArrowRight')
                        setCam((c) => clamp({ ...c, x: c.x - s }));
                    else if (e.key === 'ArrowUp')
                        setCam((c) => clamp({ ...c, y: c.y + s }));
                    else if (e.key === 'ArrowDown')
                        setCam((c) => clamp({ ...c, y: c.y - s }));
                    else if (e.key === '0')
                        setCam({ k: 1, x: 0, y: 0 });
                    else
                        return;
                    e.preventDefault();
                }, children: _jsxs("div", { className: "wm-stage", style: { width: iw, height: ih, left: (size.w - iw) / 2, top: (size.h - ih) / 2, transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})` }, children: [gm && imgState !== 'error' && imgState !== 'aspect' && (_jsx("img", { src: img(gm.image.file, 1600) + (attempt ? `&retry=${attempt}` : ''), alt: wm.altText, draggable: false, width: iw, height: ih, onLoad: (e) => { const im = e.currentTarget; setImgState(aspectOk(im.naturalWidth, im.naturalHeight, width, height) ? 'loaded' : 'aspect'); }, onError: () => setImgState('error'), style: imgState === 'loaded' ? undefined : { opacity: 0 } }, attempt)), imgState === 'loaded' && wm.annotations.map((a, i) => (_jsx("button", { className: `wm-pin ${a.identification}${a.id === selected ? ' on' : ''}`, "data-ann": a.id, style: { left: `${a.x * 100}%`, top: `${a.y * 100}%`, transform: `translate(-50%, -50%) scale(${1 / cam.k})` }, "aria-label": `${i + 1}. ${a.label}`, "aria-pressed": a.id === selected, onClick: () => { onSelect(a.id === selected ? null : a.id); focus(a); }, children: i + 1 }, a.id)))] }) }), imgState === 'loading' && _jsx("p", { className: "note", role: "status", "data-testid": "wm-loading", children: t('wmImgLoading') }), (imgState === 'error' || imgState === 'aspect') && (_jsxs("div", { className: "wm-fail", role: "alert", "data-testid": "wm-error", children: [_jsx("p", { children: imgState === 'aspect' ? t('wmImgAspect') : t('wmImgFailed') }), _jsx("p", { children: _jsx("button", { onClick: () => { setImgState('loading'); setAttempt((n) => n + 1); }, "data-testid": "wm-retry", children: t('wmRetry') }) })] })), gm && _jsxs("p", { className: "note", children: [_jsx("a", { href: gm.image.filePage, target: "_blank", rel: "noopener noreferrer", "data-testid": "wm-source", children: t('wmOpenSource') }), " \u00B7 ", gm.image.license] }), _jsxs("p", { className: "note", children: [_jsxs("b", { children: [t('wmSpace'), ":"] }), " ", wm.coordinateSpace.orientationNote, wm.coordinateSpace.symbolic ? ` ${t('wmSymbolic')}` : '', " ", wm.coordinateSpace.transformNote] }), imgState === 'loaded' && _jsx("ol", { className: "wm-list", children: wm.annotations.map((a) => _jsx("li", { children: _jsx("button", { className: `linkish${a.id === selected ? ' on' : ''}`, onClick: () => { onSelect(a.id); focus(a); }, children: a.label }) }, a.id)) }), imgState === 'loaded' && sel && (_jsxs("article", { className: "wm-ann", "data-testid": "wm-annotation", "aria-live": "polite", children: [_jsx("h4", { children: sel.label }), _jsx("p", { children: _jsx("span", { className: `badge ident ${sel.identification}`, children: t(`wmId_${sel.identification}`) }) }), _jsxs("dl", { children: [_jsx("dt", { children: t('wmModern') }), _jsx("dd", { children: sel.modernEquivalent }), _jsx("dt", { children: t('wmHowIdentified') }), _jsx("dd", { children: sel.identificationNote }), _jsx("dt", { children: t('wmCommentary') }), _jsx("dd", { children: sel.commentary })] }), _jsx("ul", { className: "srcs", children: sel.citations.map((c, i) => { const s = atlas.sources.find((x) => x.id === c.sourceId); return _jsxs("li", { className: "src", children: [_jsxs("span", { className: "src-main", children: [s ? _jsx("cite", { children: s.title }) : c.sourceId, " \u2014 ", c.locator] }), s && _jsx("span", { className: `badge ver ${s.verification}`, children: t(`ver_${s.verification}`) })] }, i); }) }), _jsxs("p", { className: "note", children: [t('wmChecked'), " ", sel.checkedOn] })] }))] }));
}
export default function WorldMapViewer({ t, atlas, mapId, annId, onChange, onShowOnMap, onClose }) {
    const [maps, setMaps] = useState(null);
    const [err, setErr] = useState(null);
    const [other, setOther] = useState(null);
    const [otherAnn, setOtherAnn] = useState(null);
    const ref = useRef(null);
    useEffect(() => { loadWorldMaps().then(setMaps).catch((e) => setErr(String(e))); }, []);
    useEffect(() => { ref.current?.querySelector('button')?.focus(); }, []);
    const wm = maps?.find((m) => m.id === mapId) ?? maps?.[0];
    const wo = other ? maps?.find((m) => m.id === other) : null;
    const sel = wm?.annotations.find((a) => a.id === annId);
    return (_jsx("div", { className: "modal", role: "dialog", "aria-modal": "true", "aria-label": t('wmTitle'), onKeyDown: (e) => { if (e.key === 'Escape')
            onClose(); }, ref: ref, children: _jsxs("div", { className: "modal-body wide wm-body", children: [_jsxs("header", { children: [_jsx("h2", { children: t('wmTitle') }), _jsx("button", { className: "close", onClick: onClose, "aria-label": t('close'), children: "\u2715" })] }), _jsx("p", { className: "note", children: t('wmIntro') }), err && _jsx("p", { role: "alert", children: err }), !maps && !err && _jsx("p", { className: "note", children: t('loading') }), maps && wm && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "toolbar", children: [_jsxs("label", { children: [t('wmMap'), " ", _jsx("select", { value: wm.id, onChange: (e) => onChange(e.target.value, null), "data-testid": "wm-select", children: maps.map((m) => _jsx("option", { value: m.id, children: m.title }, m.id)) })] }), _jsxs("label", { children: [t('wmCompareWith'), " ", _jsxs("select", { value: other ?? '', onChange: (e) => { setOther(e.target.value || null); setOtherAnn(null); }, "data-testid": "wm-compare", children: [_jsx("option", { value: "", children: "\u2014" }), maps.filter((m) => m.id !== wm.id).map((m) => _jsx("option", { value: m.id, children: m.title }, m.id))] })] })] }), _jsx("p", { children: wm.summary }), _jsxs("div", { className: `wm-panes${wo ? ' two' : ''}`, children: [_jsx(Pane, { t: t, atlas: atlas, wm: wm, selected: annId, onSelect: (id) => onChange(wm.id, id), label: wm.title }, wm.id), wo && _jsx(Pane, { t: t, atlas: atlas, wm: wo, selected: otherAnn, onSelect: setOtherAnn, label: wo.title }, wo.id)] }), sel?.featureId && atlas.features.some((f) => f.id === sel.featureId) && (_jsxs("p", { children: [_jsx("button", { onClick: () => onShowOnMap(sel.featureId), "data-testid": "wm-show-modern", children: t('wmShowModern') }), " ", _jsx("span", { className: "note", children: t('wmShowModernNote') })] }))] }))] }) }));
}
