// Copyright (C) 2017-2026 Smart code 203358507

// TV: what the arrows could not reach.
// - ↑/↓ with nothing focusable further that way inside a scrolling area
//   scroll the area (a text-only part such as "Fork services" in the
//   settings, the top of a title page with its logo) instead of jumping out
//   of it to the side menu or doing nothing.
// - → from a title page's left side, with nothing to its right there, goes
//   to the episode list (it was only reachable from "Similar").
// - A focused item under a fixed or sticky bar (the top bar, a page's own
//   header) is scrolled out from under it.

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
const SCROLL_SHARE = 0.6;
const DIRECTIONS = { ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'right' };

const scrollParent = (element) => {
    for (let node = element.parentElement; node !== null; node = node.parentElement) {
        const style = node.ownerDocument.defaultView.getComputedStyle(node);
        if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) return node;
    }
    return null;
};

const canScroll = (area, direction) => direction === 'down' ?
    area.scrollTop + area.clientHeight < area.scrollHeight - 1
    :
    area.scrollTop > 0;

// The next element the arrow would reach inside the same scrolling area.
const nextInside = (active, direction) => {
    try {
        if (typeof active.spatialNavigationSearch !== 'function') return null;
        // All candidates, off screen too: the D-pad goes to those (and
        // scrolls to them) before anything here should scroll.
        const container = active.getSpatialNavigationContainer();
        const candidates = container.focusableAreas({ mode: 'all' }).filter((candidate) => candidate !== active);
        return candidates.length > 0 ? active.spatialNavigationSearch(direction, { candidates, container }) : null;
    } catch {
        return null;
    }
};

const visibleIn = (element, area) => {
    const rect = element.getBoundingClientRect();
    const box = area.getBoundingClientRect();
    return rect.height > 0 && rect.bottom > box.top && rect.top < box.bottom;
};

const onKeyDown = (event) => {
    const direction = DIRECTIONS[event.key];
    if (direction === undefined || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const doc = event.currentTarget.document ?? document;
    const win = doc.defaultView;
    if ((win.location.hash || '').startsWith('#/player')) return;
    const active = doc.activeElement;
    if (!(active instanceof win.HTMLElement) || active === doc.body) return;
    if (active.closest('input, textarea, [role="listbox"], [role="menu"], [data-tv-row]')) return;
    const area = scrollParent(active);

    if (direction === 'right') {
        const list = doc.querySelector('[data-tv-episodes]');
        if (list === null || list.contains(active) || nextInside(active, 'right') !== null) return;
        if (active.getBoundingClientRect().left >= list.getBoundingClientRect().left) return;
        const episodes = Array.from(list.querySelectorAll(FOCUSABLE));
        const target = episodes.find((episode) => visibleIn(episode, list)) ?? episodes[0];
        if (!target) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        target.focus();
        return;
    }

    if (area === null || !canScroll(area, direction)) return;
    const next = nextInside(active, direction);
    if (next !== null && area.contains(next)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    area.scrollBy({ top: (direction === 'down' ? 1 : -1) * area.clientHeight * SCROLL_SHARE, behavior: 'smooth' });
};

const REVEAL_MARGIN = 16;

// The bottom of the fixed or sticky bar drawn over `element`'s top, or null.
const coveringBottom = (element, doc) => {
    const win = doc.defaultView;
    const rect = element.getBoundingClientRect();
    if (rect.height === 0 || rect.top < 0) return null;
    const point = doc.elementFromPoint(rect.left + rect.width / 2, rect.top + 2);
    if (point === null || element.contains(point) || point.contains(element)) return null;
    for (let node = point; node !== null && node !== doc.body; node = node.parentElement) {
        const position = win.getComputedStyle(node).position;
        if (position === 'fixed' || position === 'sticky') return node.getBoundingClientRect().bottom;
    }
    return null;
};

const revealFocused = (event) => {
    const element = event.target;
    const doc = element?.ownerDocument;
    const win = doc?.defaultView;
    if (!win || !(element instanceof win.HTMLElement) || (win.location.hash || '').startsWith('#/player')) return;
    // After the focus move's own scrolling.
    win.requestAnimationFrame(() => {
        if (doc.activeElement !== element) return;
        const area = scrollParent(element);
        const bottom = coveringBottom(element, doc);
        if (area === null || bottom === null || area.scrollTop === 0) return;
        const hidden = bottom - element.getBoundingClientRect().top;
        if (hidden > 0) area.scrollBy({ top: -(hidden + REVEAL_MARGIN), behavior: 'smooth' });
    });
};

const installTvScrollReveal = (win = window) => {
    win.addEventListener('keydown', onKeyDown, true);
    win.document.addEventListener('focusin', revealFocused, true);
    return () => {
        win.removeEventListener('keydown', onKeyDown, true);
        win.document.removeEventListener('focusin', revealFocused, true);
    };
};

module.exports = { installTvScrollReveal, canScroll };
