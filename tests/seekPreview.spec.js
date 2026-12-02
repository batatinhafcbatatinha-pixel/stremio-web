// Copyright (C) 2017-2026 Smart code 203358507

const { buildThumbnailUrlFactory, toBucket } = require('../src/routes/Player/ControlBar/SeekBar/seekPreviewUrl');

const SERVER = 'http://127.0.0.1:11470/';
const HASH = 'ABCDEF0123456789ABCDEF0123456789ABCDEF01';

describe('seek preview thumbnail url', () => {
    it('uses the torrent path form when infoHash and fileIdx are known', () => {
        const build = buildThumbnailUrlFactory({ infoHash: HASH, fileIdx: 2 }, SERVER);
        expect(build(42)).toBe(`http://127.0.0.1:11470/${HASH.toLowerCase()}/2/thumb.jpg?at=42`);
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

    it('groups times in 5 second buckets', () => {
        expect(toBucket(0)).toBe(0);
        expect(toBucket(4999)).toBe(0);
        expect(toBucket(5000)).toBe(5000);
        expect(toBucket(-10)).toBe(0);
    });
});
