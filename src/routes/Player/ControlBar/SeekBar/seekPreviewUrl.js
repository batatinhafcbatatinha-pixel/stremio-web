// Copyright (C) 2017-2026 Smart code 203358507

// Builds streaming server thumbnail URLs for the seek preview.
//   GET /<infoHash>/<fileIdx>/thumb.jpg?at=<seconds>   (torrent, file known)
//   GET /thumb.jpg?from=<mediaURL>&at=<seconds>         (any http source)

// A frame stands for this much video: the preview is at most a second off.
const BUCKET_MS = 2000;

const isHttpUrl = (value) => typeof value === 'string' && /^https?:\/\//i.test(value);

const buildThumbnailUrlFactory = (stream, streamingServerUrl) => {
    if (!stream || !isHttpUrl(streamingServerUrl)) {
        return null;
    }

    // ffmpeg on the server can't send add-on supplied request headers.
    if (stream.behaviorHints && stream.behaviorHints.proxyHeaders) {
        return null;
    }

    const server = streamingServerUrl.replace(/\/+$/, '');
    if (typeof stream.infoHash === 'string' && /^[0-9a-f]{40}$/i.test(stream.infoHash) && typeof stream.fileIdx === 'number' && stream.fileIdx >= 0) {
        const base = `${server}/${stream.infoHash.toLowerCase()}/${stream.fileIdx}/thumb.jpg`;
        return (seconds) => `${base}?at=${seconds}&preview=384`;
    }

    const streaming = stream.deepLinks && stream.deepLinks.externalPlayer ? stream.deepLinks.externalPlayer.streaming : null;
    const source = isHttpUrl(streaming) ?
        streaming
        :
        typeof stream.ytId !== 'string' && isHttpUrl(stream.url) ?
            stream.url
            :
            null;
    if (source === null) {
        return null;
    }

    const from = encodeURIComponent(source);
    return (seconds) => `${server}/thumb.jpg?from=${from}&at=${seconds}`;
};

const toBucket = (time) => Math.max(0, Math.floor(time / BUCKET_MS) * BUCKET_MS);

// Frames loaded in the background so hovering shows one at once: an even grid
// over the whole video, coarse to fine (middle, quarters, eighths...), so the
// timeline is covered early and gets denser while it plays.
const WARMUP_MIN_SPACING_MS = 10000;

const warmupBuckets = (durationMs, maxCount) => {
    if (!Number.isFinite(durationMs) || durationMs <= 0 || !(maxCount > 0)) {
        return [];
    }
    const count = Math.max(1, Math.min(maxCount, Math.floor(durationMs / WARMUP_MIN_SPACING_MS)));
    const spacing = durationMs / count;
    const order = [];
    const seen = new Set();
    // Breadth-first halving of [0, count): 1/2, 1/4, 3/4, 1/8, 3/8...
    for (let parts = 1; order.length < count && parts <= count * 2; parts *= 2) {
        for (let k = 1; k < parts * 2; k += 2) {
            const index = Math.min(count - 1, Math.floor(k * count / (parts * 2)));
            if (!seen.has(index)) {
                seen.add(index);
                order.push(index);
            }
        }
    }
    for (let index = 0; index < count; index++) {
        if (!seen.has(index)) {
            order.push(index);
        }
    }
    const buckets = [];
    const bucketSet = new Set();
    order.forEach((index) => {
        const bucket = toBucket((index + 0.5) * spacing);
        if (!bucketSet.has(bucket)) {
            bucketSet.add(bucket);
            buckets.push(bucket);
        }
    });
    return buckets;
};

module.exports = { buildThumbnailUrlFactory, toBucket, warmupBuckets, BUCKET_MS };
