// Copyright (C) 2017-2026 Smart code 203358507

const { mergePositions, savePosition, readPosition, resumeFrom } = require('../src/common/playbackPositions');

const memory = () => {
    const map = new Map();
    return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)) };
};

describe('playback positions', () => {
    it('keeps the newest point per episode when merging', () => {
        const a = JSON.stringify({ e1: { t: 1000, at: 5 }, e2: { t: 2000, at: 1 } });
        const b = JSON.stringify({ e1: { t: 9000, at: 4 }, e2: { t: 3000, at: 2 }, e3: { t: 4000, at: 3 } });
        expect(JSON.parse(mergePositions(a, b))).toEqual({ e1: { t: 1000, at: 5 }, e2: { t: 3000, at: 2 }, e3: { t: 4000, at: 3 } });
        expect(JSON.parse(mergePositions('not json', b))).toEqual(JSON.parse(b));
    });

    it('saves the exact point and marks the end as watched', () => {
        const storage = memory();
        savePosition({ videoId: 'tt1', time: 61234.5, duration: 6000000, now: 10, storage });
        expect(readPosition('tt1', storage)).toMatchObject({ t: 61235, d: 6000000, at: 10 });
        savePosition({ videoId: 'tt1', time: 5800000, duration: 6000000, now: 20, storage });
        expect(readPosition('tt1', storage).done).toBe(true);
    });

    it('resumes from the synced point only when it is newer and far enough', () => {
        const entry = { t: 600000, at: Date.parse('2026-12-06T22:00:00Z'), dev: 'tv' };
        const now = Date.parse('2026-12-06T23:00:00Z');
        expect(resumeFrom({ entry, libraryTime: 540000, libraryMtime: '2026-12-06T21:59:00Z', now })).toBe(600000);
        expect(resumeFrom({ entry, libraryTime: 540000, libraryMtime: '2026-12-06T22:01:00Z', now })).toBeNull();
        expect(resumeFrom({ entry, libraryTime: 599000, libraryMtime: '2026-12-06T21:59:00Z', now })).toBeNull();
        // The core dated the item as it opened the title just now: not a newer watch.
        expect(resumeFrom({ entry, libraryTime: 0, libraryMtime: '2026-12-06T22:59:50Z', now })).toBe(600000);
        expect(resumeFrom({ entry: { ...entry, done: true }, libraryTime: 0 })).toBeNull();
        expect(resumeFrom({ entry, libraryTime: 0, libraryMtime: undefined })).toBe(600000);
    });
});
