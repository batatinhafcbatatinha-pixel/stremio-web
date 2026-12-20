// Copyright (C) 2017-2026 Smart code 203358507

const { buildThumbnailUrlFactory, toBucket, warmupBuckets, BUCKET_MS } = require('../src/routes/Player/ControlBar/SeekBar/seekPreviewUrl');

const SERVER = 'http://127.0.0.1:11470/';
const HASH = 'ABCDEF0123456789ABCDEF0123456789ABCDEF01';

describe('seek preview thumbnail url', () => {
    it('uses the torrent path form when infoHash and fileIdx are known', () => {
        const build = buildThumbnailUrlFactory({ infoHash: HASH, fileIdx: 2 }, SERVER);
        expect(build(42)).toBe(`http://127.0.0.1:11470/${HASH.toLowerCase()}/2/thumb.jpg?at=42&preview=384`);
    });

    it('uses the external player streaming url as source when fileIdx is unknown', () => {
        const streaming = `http://127.0.0.1:11470/${HASH}/-1`;
        const build = buildThumbnailUrlFactory({ infoHash: HASH, deepLinks: { externalPlayer: { streaming } } }, SERVER);
        expect(build(7)).toBe(`http://127.0.0.1:11470/thumb.jpg?from=${encodeURIComponent(streaming)}&at=7`);
    });

    it('uses the http url of direct streams', () => {
        const url = 'https://example.com/video.mkv?a=1&b=2';
        const build = buildThumbnailUrlFactory({ url }, SERVER);
        expect(build(0)).toBe(`http://127.0.0.1:11470/thumb.jpg?from=${encodeURIComponent(url)}&at=0`);
    });

    it('is unavailable without a streaming server', () => {
        expect(buildThumbnailUrlFactory({ url: 'https://example.com/v.mp4' }, null)).toBe(null);
    });

    it('is unavailable for streams that need proxy headers, youtube or non http sources', () => {
        expect(buildThumbnailUrlFactory({ url: 'https://example.com/v.mp4', behaviorHints: { proxyHeaders: { request: {} } } }, SERVER)).toBe(null);
        expect(buildThumbnailUrlFactory({ ytId: 'abc', url: 'https://youtube.com/watch?v=abc' }, SERVER)).toBe(null);
        expect(buildThumbnailUrlFactory({ url: 'magnet:?xt=urn:btih:abc' }, SERVER)).toBe(null);
        expect(buildThumbnailUrlFactory(null, SERVER)).toBe(null);
    });

    it('groups times in 2 second buckets', () => {
        expect(toBucket(0)).toBe(0);
        expect(toBucket(1999)).toBe(0);
        expect(toBucket(2000)).toBe(2000);
        expect(toBucket(4999)).toBe(4000);
        expect(toBucket(-10)).toBe(0);
    });
});

describe('seek preview warm-up grid', () => {
    it('covers the whole video coarse to fine', () => {
        const duration = 100 * 60 * 1000;
        const buckets = warmupBuckets(duration, 120);
        expect(buckets.length).toBe(120);
        expect(new Set(buckets).size).toBe(buckets.length);
        buckets.forEach((bucket) => {
            expect(bucket % BUCKET_MS).toBe(0);
            expect(bucket).toBeGreaterThanOrEqual(0);
            expect(bucket).toBeLessThan(duration);
        });
        // The middle first, then the quarters.
        expect(Math.abs(buckets[0] - duration / 2)).toBeLessThan(duration / 100);
        expect(Math.abs(buckets[1] - duration / 4)).toBeLessThan(duration / 100);
        expect(Math.abs(buckets[2] - duration * 3 / 4)).toBeLessThan(duration / 100);
        // Every part of the timeline has a frame near it.
        const sorted = [...buckets].sort((a, b) => a - b);
        for (let i = 1; i < sorted.length; i++) {
            expect(sorted[i] - sorted[i - 1]).toBeLessThanOrEqual(duration / 120 + BUCKET_MS);
        }
    });

    it('keeps frames at least 10 s apart and handles bad input', () => {
        expect(warmupBuckets(60000, 120).length).toBe(6);
        expect(warmupBuckets(3000, 120).length).toBe(1);
        expect(warmupBuckets(NaN, 120)).toEqual([]);
        expect(warmupBuckets(0, 120)).toEqual([]);
        expect(warmupBuckets(60000, 0)).toEqual([]);
    });
});
