// Copyright (C) 2017-2026 Smart code 203358507

// Seek preview frames kept on the device (Cache Storage), one cache per video,
// so reopening or resuming a video shows its frames at once. Only the last
// MAX_VIDEOS videos are kept.

const PREFIX = 'seek-preview:';
const INDEX_KEY = 'seekPreview.videos';
const MAX_VIDEOS = 20;

const available = () => typeof globalThis.caches === 'object' && globalThis.caches !== null && typeof globalThis.caches.open === 'function';

// The same video for every position: the URL without its time.
const videoKey = (url) => url.replace(/([?&])at=[^&]*/, '$1at=');

const hash = (value) => {
    let h = 5381;
    for (let i = 0; i < value.length; i++) {
        h = (h * 33 + value.charCodeAt(i)) >>> 0;
    }
    return h.toString(36);
};

const cacheName = (url) => PREFIX + hash(videoKey(url));

const readIndex = () => {
    try {
        const value = JSON.parse(globalThis.localStorage?.getItem(INDEX_KEY) ?? '[]');
        return Array.isArray(value) ? value.filter((name) => typeof name === 'string') : [];
    } catch {
        return [];
    }
};

const touched = new Set();

// Most recent first; caches past MAX_VIDEOS are deleted.
const touch = (name) => {
    if (touched.has(name)) return;
    touched.add(name);
    const index = [name].concat(readIndex().filter((item) => item !== name));
    try {
        globalThis.localStorage?.setItem(INDEX_KEY, JSON.stringify(index.slice(0, MAX_VIDEOS)));
    } catch {
        // storage full
    }
    index.slice(MAX_VIDEOS).forEach((old) => {
        globalThis.caches.delete(old).catch(() => null);
    });
};

const readStoredThumbnail = async (url) => {
    if (!available()) return null;
    try {
        const cache = await globalThis.caches.open(cacheName(url));
        const response = await cache.match(url);
        if (!response) return null;
        const blob = await response.blob();
        return blob.size > 0 ? blob : null;
    } catch {
        return null;
    }
};

const storeThumbnail = async (url, blob) => {
    if (!available()) return;
    try {
        const name = cacheName(url);
        touch(name);
        const cache = await globalThis.caches.open(name);
        await cache.put(url, new Response(blob, { headers: { 'content-type': blob.type || 'image/jpeg' } }));
    } catch {
        // quota or unavailable: frames are fetched again next time
    }
};

module.exports = { readStoredThumbnail, storeThumbnail, videoKey, cacheName, MAX_VIDEOS };
