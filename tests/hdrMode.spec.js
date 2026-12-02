const { loadHdrMode, saveHdrMode, mpvHdrProps } = require('../src/common/hdrMode');

describe('hdr mode', () => {
    beforeEach(() => {
        const store = new Map();
        globalThis.localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
    });
    afterAll(() => {
        delete globalThis.localStorage;
    });

    it('defaults to native and remembers the choice', () => {
        expect(loadHdrMode()).toBe('native');
        saveHdrMode('tonemap');
        expect(loadHdrMode()).toBe('tonemap');
        saveHdrMode('bogus');
        expect(loadHdrMode()).toBe('tonemap');
    });

    it('maps to mpv properties', () => {
        expect(Object.fromEntries(mpvHdrProps('tonemap'))['target-trc']).toBe('bt.1886');
        expect(Object.fromEntries(mpvHdrProps('native'))['target-colorspace-hint']).toBe('yes');
    });
});
