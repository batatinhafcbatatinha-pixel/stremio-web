const { findTarget, revealInRow } = require('../src/common/tvRowNav');

// Minimal stand-ins for the DOM: rows of posters 100 px wide; the second row
// starts 50 px to the right; the third row has no posters (TV channel cards).
const box = (left, top) => () => ({ left, top, width: 100, height: 150, right: left + 100, bottom: top + 150 });
const build = () => {
    const rows = [];
    const doc = { querySelectorAll: () => rows };
    const row = (top, lefts) => {
        const element = { items: [], getBoundingClientRect: box(0, top), querySelectorAll: () => element.items };
        element.items = lefts.map((left) => ({ getBoundingClientRect: box(left, top), closest: () => element }));
        rows.push(element);
        return element.items;
    };
    const result = { doc, a: row(0, [0, 120, 240]), b: row(300, [50, 170]), c: row(600, []) };
    // A poster that does not fit the width (display: none): no box.
    const hidden = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 }), closest: () => rows[0] };
    rows[0].items.push(hidden);
    result.hidden = hidden;
    return result;
};

describe('tv row navigation', () => {
    it('moves along the row and stays at its end', () => {
        const { doc, a } = build();
        expect(findTarget(a[0], 'ArrowRight', doc)).toBe(a[1]);
        expect(findTarget(a[2], 'ArrowRight', doc)).toBeNull();
    });

    it('skips posters hidden for lack of width', () => {
        const { doc, a, b, hidden } = build();
        expect(findTarget(a[2], 'ArrowRight', doc)).toBeNull();
        expect(findTarget(b[0], 'ArrowUp', doc)).not.toBe(hidden);
    });

    it('leaves Left from the first poster to the polyfill (sidebar)', () => {
        const { doc, a } = build();
        expect(findTarget(a[0], 'ArrowLeft', doc)).toBeUndefined();
    });

    it('goes to the closest poster of the next row', () => {
        const { doc, a, b } = build();
        expect(findTarget(a[2], 'ArrowDown', doc)).toBe(b[1]);
        expect(findTarget(b[0], 'ArrowUp', doc)).toBe(a[0]);
    });

    it('leaves rows without posters and the top to the polyfill', () => {
        const { doc, a, b } = build();
        expect(findTarget(b[0], 'ArrowDown', doc)).toBeUndefined();
        expect(findTarget(a[1], 'ArrowUp', doc)).toBeUndefined();
    });

    it('scrolls a sideways row by whole cards, the focused one fully in view', () => {
        // A row 540 px wide (5 cards and a bit of the 6th) with ten 100 px cards.
        const row = { scrollLeft: 0, clientWidth: 540, scrollWidth: 1000 };
        row.children = Array.from({ length: 10 }, (_, index) => ({ offsetLeft: index * 100, offsetWidth: 100, parentElement: row }));
        const link = (index) => ({ parentElement: row.children[index], closest: () => row });
        revealInRow(link(4));
        expect(row.scrollLeft).toBe(0);
        revealInRow(link(5));
        expect(row.scrollLeft).toBe(100);
        revealInRow(link(9));
        expect(row.scrollLeft).toBe(500);
        revealInRow(link(6));
        expect(row.scrollLeft).toBe(500);
        revealInRow(link(2));
        expect(row.scrollLeft).toBe(200);
        // focus() nudged the row by a few pixels: back to a whole card.
        row.scrollLeft = 20;
        revealInRow(link(3));
        expect(row.scrollLeft).toBe(0);
    });
});
