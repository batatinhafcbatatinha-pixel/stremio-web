// Copyright (C) 2017-2026 Smart code 203358507

// The URL the streaming server (ffmpeg) can read the media from.

const isHttpUrl = (value) => typeof value === 'string' && /^https?:\/\//i.test(value);

const streamMediaUrl = (stream, streamingServerUrl) => {
    if (!stream || (stream.behaviorHints && stream.behaviorHints.proxyHeaders)) {
        return null;
    }
    const streaming = stream.deepLinks && stream.deepLinks.externalPlayer ? stream.deepLinks.externalPlayer.streaming : null;
    if (isHttpUrl(streaming)) {
        return streaming;
    }
    if (isHttpUrl(streamingServerUrl) && typeof stream.infoHash === 'string' && /^[0-9a-f]{40}$/i.test(stream.infoHash)) {
        const fileIdx = typeof stream.fileIdx === 'number' && stream.fileIdx >= 0 ? stream.fileIdx : -1;
        return `${streamingServerUrl.replace(/\/+$/, '')}/${stream.infoHash.toLowerCase()}/${fileIdx}`;
    }
    if (typeof stream.ytId !== 'string' && isHttpUrl(stream.url)) {
        return stream.url;
    }
    return null;
};

module.exports = { streamMediaUrl, isHttpUrl };
