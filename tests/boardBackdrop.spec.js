const { loadBoardBackdrop, saveBoardBackdrop } = require('../src/common/boardBackdrop');

describe('board backdrop setting', () => {
    let store;
    beforeEach(() => {
        store = {};
        globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
    });
    afterEach(() => { delete globalThis.localStorage; });

    it('is off on TVs and on elsewhere by default', () => {
        expect(loadBoardBackdrop(true)).toBe(false);
        expect(loadBoardBackdrop(false)).toBe(true);
    });

    it('keeps the choice made in settings', () => {
        saveBoardBackdrop(true);
        expect(loadBoardBackdrop(true)).toBe(true);
        saveBoardBackdrop(false);
        expect(loadBoardBackdrop(false)).toBe(false);
    });
});
