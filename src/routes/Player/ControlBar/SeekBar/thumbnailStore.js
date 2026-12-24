// Copyright (C) 2017-2026 Smart code 203358507

// Seek preview frames kept on the device (Cache Storage), one cache per video,
// so reopening or resuming a video shows its frames at once. Only the last
// MAX_VIDEOS videos are kept.

const PREFIX = 'seek-preview:';
const INDEX_KEY = 'seekPreview.videos';
// Key frame grids take ~3-5 MB per video.
const MAX_VIDEOS = 10;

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

// { blob, at }: the frame and its own moment in the video (ms); at is null
// for one kept before moments were.
const readStoredThumbnail = async (url) => {
    if (!available()) return null;
    try {
        const cache = await globalThis.caches.open(cacheName(url));
        const response = await cache.match(url);
        if (!response) return null;
        const blob = await response.blob();
        const at = parseInt(response.headers.get('x-frame-time'), 10);
        return blob.size > 0 ? { blob, at: Number.isFinite(at) ? at : null } : null;
    } catch {
        return null;
    }
};

const storeThumbnail = async (url, blob, at) => {
    if (!available()) return;
    try {
        const name = cacheName(url);
        touch(name);
        const cache = await globalThis.caches.open(name);
        await cache.put(url, new Response(blob, { headers: { 'content-type': blob.type || 'image/jpeg', 'x-frame-time': String(at) } }));
    } catch {
        // quota or unavailable: frames are fetched again next time
    }
};

// Key frame mode: entries of one video's cache, addressed by `video` (any
// thumbnail URL of it) and an entry URL.
const putEntry = async (video, entryUrl, response) => {
    if (!available()) return;
    try {
        const name = cacheName(video);
        touch(name);
        const cache = await globalThis.caches.open(name);
        await cache.put(entryUrl, response);
    } catch {
        // quota or unavailable
    }
};

const storeKeyframe = (video, entryUrl, blob) => putEntry(video, entryUrl, new Response(blob, { headers: { 'content-type': 'image/jpeg' } }));

const storeJson = (video, entryUrl, value) => putEntry(video, entryUrl, new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } }));

const readJson = async (video, entryUrl) => {
    if (!available()) return null;
    try {
        const cache = await globalThis.caches.open(cacheName(video));
        const response = await cache.match(entryUrl);
        return response ? await response.json() : null;
    } catch {
        return null;
    }
};

// Every stored entry whose URL passes `filter`, with its blob.
const readEntries = async (video, filter) => {
    if (!available()) return [];
    try {
        const cache = await globalThis.caches.open(cacheName(video));
        const requests = (await cache.keys()).filter((request) => filter(request.url));
        const entries = await Promise.all(requests.map(async (request) => {
            const response = await cache.match(request);
            const blob = response ? await response.blob() : null;
            return blob && blob.size > 0 ? { url: request.url, blob } : null;
        }));
        return entries.filter((entry) => entry !== null);
    } catch {
        return [];
    }
};

module.exports = { readStoredThumbnail, storeThumbnail, storeKeyframe, storeJson, readJson, readEntries, videoKey, cacheName, MAX_VIDEOS };
