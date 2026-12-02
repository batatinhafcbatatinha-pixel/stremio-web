// Copyright (C) 2017-2026 Smart code 203358507

const { parseEpisodeId, mergeSegments, fromSkipDb, skipDbUrl, skipTarget, introOutroFromSegments } = require('../src/routes/Player/skipSegments/skipSegments');
const { buildRows, activateRow } = require('../src/routes/Player/QuickMenu/quickMenuModel');

describe('skip segments', () => {
    it('parses episode ids', () => {
        expect(parseEpisodeId('tt0903747:1:2')).toEqual({ imdb: 'tt0903747', season: 1, episode: 2 });
        expect(parseEpisodeId('tt0903747')).toBe(null);
        expect(parseEpisodeId('kitsu:1:2')).toBe(null);
    });

    it('merges sources, first wins per type', () => {
        const merged = mergeSegments(
            [{ type: 'intro', start: 1000, end: 2000, source: 'manual' }],
            [{ type: 'intro', start: 5000, end: 6000, source: 'introdb' }, { type: 'outro', start: 90000, end: 99000, source: 'introdb' }, { type: 'intro', start: 3, end: 1 }],
        );
        expect(merged.map((s) => `${s.type}:${s.source}`)).toEqual(['intro:manual', 'outro:introdb']);
    });

    it('reads TheIntroDB responses', () => {
        const segments = fromSkipDb({ segments: { intro: { start_ms: 315000, end_ms: 331000, match: 'exact', confidence: 0.9 }, recap: null, preview: { start_ms: 1, end_ms: 2, match: 'out-of-range' }, outro: { start_ms: 2850000, end_ms: 2901000, match: 'shifted' } } });
        expect(segments.map((s) => s.type)).toEqual(['intro', 'outro']);
        expect(skipDbUrl({ imdb: 'tt1', season: 2, episode: 3 }, 2900400)).toBe('https://api.skipdb.tv/api/segments?imdb_id=tt1&season=2&episode=3&duration=2900');
    });

    it('skips the recap first, or recap and intro together when adjacent', () => {
        const apart = [{ type: 'recap', start: 0, end: 40000 }, { type: 'intro', start: 120000, end: 150000 }];
        expect(skipTarget(apart, 1000)).toEqual({ from: 0, to: 40000, type: 'recap' });
        expect(skipTarget(apart, 60000)).toEqual({ from: 120000, to: 150000, type: 'intro' });
        const adjacent = [{ type: 'recap', start: 0, end: 40000 }, { type: 'intro', start: 42000, end: 80000 }];
        expect(skipTarget(adjacent, 1000)).toEqual({ from: 0, to: 80000, type: 'intro' });
        expect(introOutroFromSegments([{ type: 'outro', start: 2800000, end: 2900000 }], 0)).toEqual({ intro: null, outro: 2800000 });
        expect(introOutroFromSegments([], 0)).toBe(null);
    });

    it('quick menu intro row', () => {
        const row = buildRows({ introMarkAvailable: true, introMarkLabel: null }).find((r) => r.id === 'markIntro');
        expect(row.value).toBe('QUICK_MENU_MARK_INTRO_START');
        expect(activateRow(row)).toEqual({ type: 'markIntro', payload: null });
    });
});
