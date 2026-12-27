import { useEffect } from 'react';
/**
 * The figure's info panel and the "no local perspective" card float over the map. If one of them lies on top of the figure the figure is hidden and cannot be
 * grabbed, so such a card moves to the other side of the map (panel: left/right; card: top/bottom), but only when the other side is free: it never flips back and forth.
 * Pure DOM measurement after each render, no state: the placement is a `data-side` / `data-pos` attribute that the stylesheet reads (src/phase6.css).
 */
const overlaps = (a, b, m = 6) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
function place(sel, attr, first, second, axis) {
    const el = document.querySelector(sel), pawn = document.querySelector('[data-testid="figure-pawn"]');
    if (!el || !pawn)
        return;
    const cs = getComputedStyle(el);
    if (cs.position !== 'absolute') {
        el.removeAttribute(attr);
        return;
    }
    const parent = el.offsetParent?.getBoundingClientRect();
    if (!parent)
        return;
    const r = el.getBoundingClientRect(), p = pawn.getBoundingClientRect();
    if (!overlaps(r, p))
        return;
    // where the element would sit on the other side of the map (it keeps its size and its 12 px margin)
    const cur = el.getAttribute(attr) ?? first, next = cur === first ? second : first;
    const m = 12;
    const moved = axis === 'x'
        ? { left: next === second ? parent.right - m - r.width : parent.left + m, right: 0, top: r.top, bottom: r.bottom }
        : { top: next === second ? parent.bottom - m - r.height : parent.top + m, bottom: 0, left: r.left, right: r.right };
    if (axis === 'x')
        moved.right = moved.left + r.width;
    else
        moved.bottom = moved.top + r.height;
    if (!overlaps(moved, p))
        el.setAttribute(attr, next);
}
export function useAvoidPawn() {
    useEffect(() => {
        const run = () => { place('.figure-panel', 'data-side', 'left', 'right', 'x'); place('[data-testid="no-perspective"]', 'data-pos', 'top', 'bottom', 'y'); };
        const id = requestAnimationFrame(run);
        window.addEventListener('resize', run);
        return () => { cancelAnimationFrame(id); window.removeEventListener('resize', run); };
    });
}
