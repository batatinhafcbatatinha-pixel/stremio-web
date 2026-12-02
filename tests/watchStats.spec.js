const { readItems, computeStats, formatHours } = require('../src/common/watchStats');

const item = (id, type, minutes, lastWatched, extra = {}) => ({
    _id: id, name: id, type, _mtime: lastWatched,
    state: { overallTimeWatched: minutes * 60000, lastWatched, timesWatched: 0, flaggedWatched: 0, ...extra },
});

describe('watch stats', () => {
    it('merges buckets keeping the newest copy', () => {
        const store = {
            library: JSON.stringify({ items: { a: item('a', 'movie', 10, '2026-01-01T00:00:00Z') } }),
            library_recent: JSON.stringify({ items: { a: item('a', 'movie', 50, '2026-02-01T00:00:00Z'), b: item('b', 'series', 5, '2026-02-01T00:00:00Z') } }),
        };
        const items = readItems({ getItem: (key) => store[key] ?? null });
        expect(items.length).toBe(2);
        expect(items.find((i) => i._id === 'a').state.overallTimeWatched).toBe(50 * 60000);
        expect(readItems({ getItem: () => '{bad' })).toEqual([]);
    });

    it('totals, types, months and top titles', () => {
        const now = new Date(2026, 11, 15);
        const stats = computeStats([
            item('m1', 'movie', 120, '2026-12-01T12:00:00Z', { timesWatched: 1 }),
            item('s1', 'series', 600, '2026-11-10T12:00:00Z'),
            item('t1', 'tv', 30, '2025-12-20T12:00:00Z'),
            item('never', 'movie', 0, '2026-12-01T12:00:00Z'),
        ], now);
        expect(stats.titles).toBe(3);
        expect(stats.completed).toBe(1);
        expect(stats.hours).toBeCloseTo(12.5);
        expect(stats.thisYear).toBe(2);
        expect(stats.byType.series.hours).toBe(10);
        expect(stats.months[11].titles).toBe(1);
        expect(stats.months[10].hours).toBe(10);
        expect(stats.months[0].key).toBe('2026-01');
        expect(stats.top.map((t) => t.id)).toEqual(['s1', 'm1', 't1']);
    });

    it('formats hours', () => {
        expect(formatHours(0.5)).toBe('30 min');
        expect(formatHours(2.25)).toBe('2.3 h');
        expect(formatHours(42.4)).toBe('42 h');
    });
});
