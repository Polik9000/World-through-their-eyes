import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
export function Folio({ title, closeLabel, onClose, children }) {
    const ref = useRef(null);
    useEffect(() => { const el = ref.current; el.showModal(); return () => el.close(); }, []);
    return _jsxs("dialog", { ref: ref, className: "folio", "aria-label": title, onCancel: e => { e.preventDefault(); onClose(); }, children: [_jsxs("header", { children: [_jsx("h2", { children: title }), _jsx("button", { "aria-label": closeLabel, onClick: onClose, children: "\u00D7" })] }), _jsx("div", { className: "folio-body", children: children })] });
}
