// Copyright (C) 2017-2026 Smart code 203358507

// Builds streaming server thumbnail URLs for the seek preview.
//   GET /<infoHash>/<fileIdx>/thumb.jpg?at=<seconds>   (torrent, file known)
//   GET /thumb.jpg?from=<mediaURL>&at=<seconds>         (any http source)

const BUCKET_MS = 5000;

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
        return (seconds) => `${base}?at=${seconds}`;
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

module.exports = { buildThumbnailUrlFactory, toBucket, BUCKET_MS };
