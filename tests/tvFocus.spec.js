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
            hasAttribute: (name) => name !== 'data-focus-key',
            getBoundingClientRect: () => (shown ? { left: 0, top: 0, width: 100, height: 150, right: 100, bottom: 150 } : { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 }),
            closest: (selector) => (selector.includes('a[href]') ? element : null),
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
            hasAttribute: (name) => name !== 'data-focus-key',
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 150, right: 100, bottom: 150 }),
                closest: (selector) => (selector.includes('a[href]') ? element : null),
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

describe('tv focus recovery', () => {
    const { installFocusRecovery } = require('../src/common/tvFocus');
    const setup = (hash) => {
        const listeners = {};
        const target = { getAttribute: () => '#/x', getBoundingClientRect: () => ({ left: 100, top: 100, width: 200, height: 100, right: 300, bottom: 200 }), closest: () => null, tagName: 'A', focus: () => { doc.activeElement = target; } };
        const route = { querySelectorAll: () => [target], contains: () => true };
        const doc = { activeElement: null, body: {}, documentElement: {}, querySelectorAll: () => [route], addEventListener: (t, f) => { listeners[t] = f; }, removeEventListener: () => {} };
        doc.activeElement = doc.body;
        const win = { location: { hash }, innerWidth: 1920, innerHeight: 1080, addEventListener: (t, f) => { listeners['win:' + t] = f; }, removeEventListener: () => {}, setTimeout, clearTimeout };
        installFocusRecovery(doc, win);
        return { doc, win, target, listeners };
    };

    it('a key with nothing focused focuses the screen instead of being lost', () => {
        const { doc, target, listeners } = setup('#/detail/movie/x');
        const event = { key: 'ArrowDown', preventDefault: jest.fn(), stopImmediatePropagation: jest.fn() };
        listeners['win:keydown'](event);
        expect(doc.activeElement).toBe(target);
        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('leaves the player alone', () => {
        const { doc, listeners } = setup('#/player/abc');
        const event = { key: 'ArrowRight', preventDefault: jest.fn(), stopImmediatePropagation: jest.fn() };
        listeners['win:keydown'](event);
        expect(doc.activeElement).toBe(doc.body);
        expect(event.preventDefault).not.toHaveBeenCalled();
    });
});

describe('tv initial focus watch', () => {
    const { watchInitialFocus } = require('../src/common/tvFocus');
    it('focuses as soon as content shows up, not on a fixed timer', () => {
        jest.useFakeTimers();
        let notify = null;
        const target = { getAttribute: () => '#/y', hasAttribute: () => false, getBoundingClientRect: () => ({ left: 100, top: 100, width: 200, height: 100, right: 300, bottom: 200 }), closest: () => null, tagName: 'A', focus: () => { doc.activeElement = target; } };
        const route = { items: [], querySelectorAll: () => route.items, contains: (e) => e === target };
        const doc = { activeElement: null, body: {}, documentElement: {}, querySelectorAll: () => [route] };
        doc.activeElement = doc.body;
        class Observer { constructor(cb) { notify = cb; } observe() {} disconnect() {} }
        const win = { location: { hash: '#/detail/movie/z' }, innerWidth: 1920, innerHeight: 1080, MutationObserver: Observer, setTimeout, clearTimeout };
        const stop = watchInitialFocus(doc, win, 15000);
        jest.advanceTimersByTime(400); // nothing to focus yet
        expect(doc.activeElement).toBe(doc.body);
        route.items = [target]; // the page's content arrives
        notify();
        jest.advanceTimersByTime(200);
        expect(doc.activeElement).toBe(target);
        stop();
        jest.useRealTimers();
    });
});

describe('tv focus memory for items without a link', () => {
    const { focusInitial, rememberFocus } = require('../src/common/tvFocus');
    it('returns to the episode the sources were opened from', () => {
        const doc = { activeElement: null, body: {}, documentElement: {} };
        const episode = (key) => {
            const element = {
                getAttribute: (name) => (name === 'data-focus-key' ? key : null),
                hasAttribute: (name) => name === 'data-focus-key',
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 80, right: 300, bottom: 80 }),
                closest: (selector) => (selector.includes('[data-focus-key]') ? element : null),
                focus: () => { doc.activeElement = element; },
            };
            return element;
        };
        const first = episode('video:1');
        const opened = episode('video:2');
        const route = { querySelectorAll: (selector) => (selector === '[data-focus-key]' ? [first, opened] : []), contains: () => false };
        doc.querySelectorAll = () => [route];
        const win = { location: { hash: '#/detail/series/tt1' }, innerWidth: 1920, innerHeight: 1080 };
        rememberFocus(opened, win);
        doc.activeElement = doc.body;
        expect(focusInitial(doc, win)).toBe(true);
        expect(doc.activeElement).toBe(opened);
    });
});
