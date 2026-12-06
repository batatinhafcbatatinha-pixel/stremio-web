const { chooseInitial } = require('../src/common/tvFocus');

const rect = (left, top, width = 100, height = 100) => ({ left, top, width, height, right: left + width, bottom: top + height });
const viewport = { width: 1920, height: 1080 };

describe('tv initial focus', () => {
    it('takes the top-left content item, not the nav bars', () => {
        const candidates = [
            { element: 'nav', rect: rect(0, 0), inNav: true },
            { element: 'b', rect: rect(400, 110) },
            { element: 'a', rect: rect(120, 100) },
            { element: 'below', rect: rect(0, 2000) },
        ];
        expect(chooseInitial(candidates, viewport)).toBe('a');
    });

    it('prefers a marked control, and avoids text fields', () => {
        expect(chooseInitial([{ element: 'a', rect: rect(0, 100) }, { element: 'play', rect: rect(0, 800), preferred: true }], viewport)).toBe('play');
        expect(chooseInitial([{ element: 'search', rect: rect(0, 100), textInput: true }, { element: 'card', rect: rect(0, 300) }], viewport)).toBe('card');
        expect(chooseInitial([{ element: 'search', rect: rect(0, 100), textInput: true }], viewport)).toBe('search');
        expect(chooseInitial([], viewport)).toBeNull();
        expect(chooseInitial([{ element: 'see-all', rect: rect(1700, 80, 90, 30) }, { element: 'card', rect: rect(120, 130, 180, 260) }], viewport)).toBe('card');
    });
});

describe('tv focus memory', () => {
    const { focusInitial, rememberFocus } = require('../src/common/tvFocus');
    const link = (href, shown = true) => {
        const element = {
            href,
            getAttribute: () => href,
            hasAttribute: () => true,
            getBoundingClientRect: () => (shown ? { left: 0, top: 0, width: 100, height: 150, right: 100, bottom: 150 } : { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 }),
            closest: (selector) => (selector === 'a[href]' ? element : null),
            focus: () => { doc.activeElement = element; },
        };
        return element;
    };
    const route = { links: [], querySelectorAll: () => route.links, contains: () => false };
    const doc = { activeElement: null, body: {}, documentElement: {}, querySelectorAll: () => [route] };
    const win = { location: { hash: '#/' }, innerWidth: 1920, innerHeight: 1080 };

    it('returns to the item the screen was left from', () => {
        const first = link('#/detail/a');
        const opened = link('#/detail/b');
        route.links = [first, opened];
        rememberFocus(opened, win);
        win.location.hash = '#/detail/b';
        doc.activeElement = doc.body;
        win.location.hash = '#/';
        expect(focusInitial(doc, win)).toBe(true);
        expect(doc.activeElement).toBe(opened);
    });

    it('ignores a remembered item that is not shown', () => {
        const hidden = link('#/detail/c', false);
        route.links = [hidden];
        rememberFocus(hidden, win);
        doc.activeElement = doc.body;
        focusInitial(doc, win);
        expect(doc.activeElement).not.toBe(hidden);
    });
});

describe('tv focus memory while loading', () => {
    const { focusInitial, rememberFocus } = require('../src/common/tvFocus');
    it('keeps the user\'s item when the screen first focuses something else', () => {
        const doc = { activeElement: null, body: {}, documentElement: {} };
        const make = (href) => {
            const element = {
                getAttribute: () => href,
            hasAttribute: () => true,
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 150, right: 100, bottom: 150 }),
                closest: (selector) => (selector === 'a[href]' ? element : null),
                focus: () => { doc.activeElement = element; rememberFocus(element, win); },
            };
            return element;
        };
        const win = { location: { hash: '#/' }, innerWidth: 1920, innerHeight: 1080 };
        const first = make('#/detail/first');
        const opened = make('#/detail/opened');
        const route = { links: [first], querySelectorAll: () => route.links, contains: () => true };
        doc.querySelectorAll = () => [route];
        rememberFocus(opened, win);
        doc.activeElement = doc.body;
        focusInitial(doc, win); // the opened title is not rendered yet
        expect(doc.activeElement).toBe(first);
        route.links = [first, opened];
        focusInitial(doc, win); // it is now
        expect(doc.activeElement).toBe(opened);
    });
});
