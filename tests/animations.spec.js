const { loadAnimations, saveAnimations, applyAnimations } = require('../src/common/animations');

describe('interface animations setting', () => {
    let store;
    beforeEach(() => {
        store = {};
        globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
    });
    afterEach(() => { delete globalThis.localStorage; });

    it('is off on TVs and on elsewhere by default', () => {
        expect(loadAnimations(true)).toBe(false);
        expect(loadAnimations(false)).toBe(true);
    });

    it('keeps the choice made in settings', () => {
        saveAnimations(true);
        expect(loadAnimations(true)).toBe(true);
        saveAnimations(false);
        expect(loadAnimations(false)).toBe(false);
    });

    it('marks the page when off', () => {
        const classes = new Set();
        const root = { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) } };
        applyAnimations(false, root);
        expect(classes.has('no-animations')).toBe(true);
        applyAnimations(true, root);
        expect(classes.has('no-animations')).toBe(false);
    });
});
