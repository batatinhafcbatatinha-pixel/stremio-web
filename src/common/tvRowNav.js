// Copyright (C) 2017-2026 Smart code 203358507

// TV: the arrows between posters of the rows ([data-tv-row] / [data-tv-item]).
// The spatial navigation polyfill walks the whole page and reads the computed
// style of every element on each press: ~500 ms per arrow on the Samsung with
// the Home's rows. Inside the rows the next poster is found here from the row's
// own items; leaving the rows (sidebar, highlight, top bar) stays with the
// polyfill.

const ROW = '[data-tv-row]';
const ITEM = '[data-tv-item]';
const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

const isShown = (element) => {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
};

const centerX = (element) => {
    const rect = element.getBoundingClientRect();
    return rect.left + rect.width / 2;
};

// The poster to go to, null to stay where it is, undefined to leave it to the
// polyfill.
const findTarget = (current, key, doc) => {
    const row = current.closest(ROW);
    if (row === null) return undefined;
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
        // Posters that do not fit the width are hidden (display: none).
        const items = Array.from(row.querySelectorAll(ITEM)).filter(isShown);
        const next = items[items.indexOf(current) + (key === 'ArrowRight' ? 1 : -1)];
        if (next !== undefined) return next;
        // The end of a row stays put; Left from the first poster goes to the
        // sidebar through the polyfill.
        return key === 'ArrowRight' ? null : undefined;
    }
    const rows = Array.from(doc.querySelectorAll(ROW)).filter(isShown);
    const nextRow = rows[rows.indexOf(row) + (key === 'ArrowDown' ? 1 : -1)];
    // Above the first row (highlight, top bar) and rows of other cards: polyfill.
    if (nextRow === undefined) return undefined;
    const items = Array.from(nextRow.querySelectorAll(ITEM)).filter(isShown);
    if (items.length === 0) return undefined;
    const x = centerX(current);
    let best = items[0];
    let bestDistance = Infinity;
    for (const item of items) {
        const distance = Math.abs(centerX(item) - x);
        if (distance < bestDistance) {
            best = item;
            bestDistance = distance;
        }
    }
    return best;
};

// The row's child that holds the poster.
const rowChild = (row, element) => {
    let child = element;
    while (child.parentElement !== null && child.parentElement !== row) child = child.parentElement;
    return child.parentElement === row ? child : null;
};

// Rows that scroll sideways (TV Home): the row starts at a whole card and the
// focused poster is one of the cards fully in view (the next one shows cut at
// the edge), as in Netflix. Runs after focus(), which may have scrolled the
// row by a few pixels to show the focus ring. Offsets, not client rects: the
// TV page is zoomed and old TV engines measure rects without the zoom.
const revealInRow = (target) => {
    const row = target.closest(ROW);
    if (row === null || row.scrollWidth <= row.clientWidth) return;
    const item = rowChild(row, target);
    if (item === null || item.offsetWidth === 0) return;
    const cards = Array.from(row.children);
    const index = cards.indexOf(item);
    const full = Math.max(1, Math.floor(row.clientWidth / item.offsetWidth));
    let first = 0;
    cards.forEach((card, position) => {
        if (Math.abs(card.offsetLeft - row.scrollLeft) < Math.abs(cards[first].offsetLeft - row.scrollLeft)) first = position;
    });
    if (index < first) first = index;
    else if (index > first + full - 1) first = index - full + 1;
    row.scrollLeft = cards[first].offsetLeft;
};

const onKeyDown = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !ARROWS.has(event.key)) return;
    const doc = event.currentTarget.document;
    const current = doc.activeElement;
    if (!current || typeof current.matches !== 'function' || !current.matches(ITEM)) return;
    const target = findTarget(current, event.key, doc);
    if (target === undefined) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (target === null) return;
    target.focus();
    revealInRow(target);
};

const installTvRowNav = (win = window) => {
    win.addEventListener('keydown', onKeyDown, true);
    return () => win.removeEventListener('keydown', onKeyDown, true);
};

module.exports = { installTvRowNav, findTarget, revealInRow };
