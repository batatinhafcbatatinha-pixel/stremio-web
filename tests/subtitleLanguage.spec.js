// Copyright (C) 2017-2026 Smart code 203358507

const { languageAlias, isBrazilian, preferVariant, languageFromFilename } = require('../src/routes/Player/subtitleLanguage');
const { seriesIdOf, getSeriesPreferences, setSeriesPreference } = require('../src/routes/Player/seriesPreferences');

describe('subtitle language', () => {
    it('maps Brazilian codes to Portuguese', () => {
        expect(languageAlias('pob')).toBe('por');
        expect(languageAlias('pt-BR')).toBe('por');
        expect(languageAlias('eng')).toBe(null);
    });

    it('prefers Brazilian Portuguese', () => {
        const tracks = [
            { id: 'pt', lang: 'por', label: 'Portuguese' },
            { id: 'br-label', lang: 'por', label: 'Português (Brasil)' },
            { id: 'pob', lang: 'pob', label: 'x' },
        ];
        expect(isBrazilian(tracks[0])).toBe(false);
        expect(isBrazilian(tracks[1])).toBe(true);
        expect(preferVariant(tracks, 'por').map((t) => t.id)).toEqual(['br-label', 'pob', 'pt']);
        expect(preferVariant(tracks, 'pt-PT')[0].id).toBe('pt');
    });

    it('guesses the language from the file name', () => {
        expect(languageFromFilename('Show.S01E02.pt-BR.srt')).toBe('pob');
        expect(languageFromFilename('movie.eng.srt')).toBe('eng');
        expect(languageFromFilename('Movie 2020 Portuguese.srt')).toBe('por');
        expect(languageFromFilename('legenda.srt')).toBe('und');
    });

    it('remembers choices per series', () => {
        const store = {};
        globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
        const player = { selected: { metaRequest: { path: { type: 'series', id: 'tt1' } } } };
        expect(seriesIdOf(player)).toBe('tt1');
        expect(seriesIdOf({ selected: { metaRequest: { path: { type: 'movie', id: 'tt2' } } } })).toBe(null);
        setSeriesPreference('tt1', 'subtitles', 'off');
        setSeriesPreference('tt1', 'audio', 'jpn');
        expect(getSeriesPreferences('tt1')).toEqual({ subtitles: 'off', audio: 'jpn' });
        expect(getSeriesPreferences(null)).toEqual({});
        delete globalThis.localStorage;
    });
});
