// Copyright (C) 2017-2026 Smart code 203358507

describe('source fallback keeps the language', () => {
    beforeEach(() => {
        const store = new Map();
        global.sessionStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
        jest.resetModules();
    });

    it('takes the next dubbed source before the others', () => {
        const { saveSourceQueue, takeNextSource } = require('../src/common/sourceIntelligence/sourceQueue');
        saveSourceQueue('tt1', '#/player/a', [
            { href: '#/player/a', label: 'Dub 480p', languages: ['pt-BR'] },
            { href: '#/player/b', label: 'English 1080p', languages: ['en'] },
            { href: '#/player/c', label: 'Dub 720p', languages: ['pt-BR', 'subs-pt'] },
        ]);
        expect(takeNextSource('tt1')).toMatchObject({ href: '#/player/c', keptLanguage: true });
        expect(takeNextSource('tt1')).toMatchObject({ href: '#/player/b', keptLanguage: false });
        expect(takeNextSource('tt1')).toBe(null);
    });

    it('keeps the list order when the chosen source has no language', () => {
        const { saveSourceQueue, takeNextSource } = require('../src/common/sourceIntelligence/sourceQueue');
        saveSourceQueue('tt2', '#/player/a', [
            { href: '#/player/a', label: 'A' },
            { href: '#/player/b', label: 'B', languages: ['en'] },
        ]);
        expect(takeNextSource('tt2')).toMatchObject({ href: '#/player/b', keptLanguage: true });
    });
});
