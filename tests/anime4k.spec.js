const { MODES, loadAnime4kMode, saveAnime4kMode, anime4kModeLabel } = require('../src/common/anime4k');
const { 'en-US': en, 'pt-BR': pt } = require('../src/forkTranslations');

describe('anime4k', () => {
    beforeEach(() => {
        const store = new Map();
        globalThis.localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
    });
    afterAll(() => {
        delete globalThis.localStorage;
    });

    it('defaults to off and remembers the choice', () => {
        expect(loadAnime4kMode()).toBe('off');
        saveAnime4kMode('b-fast');
        expect(loadAnime4kMode()).toBe('b-fast');
        saveAnime4kMode('../shader.glsl');
        expect(loadAnime4kMode()).toBe('b-fast');
    });

    it('has a label for every mode in both languages', () => {
        expect(anime4kModeLabel('c-fast')).toBe('ANIME4K_MODE_C_FAST');
        for (const mode of MODES) {
            expect(en[anime4kModeLabel(mode)]).toBeTruthy();
            expect(pt[anime4kModeLabel(mode)]).toBeTruthy();
        }
    });
});
