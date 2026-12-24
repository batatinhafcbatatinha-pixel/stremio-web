// Copyright (C) 2017-2026 Smart code 203358507

// One seek preview frame as an object URL: from the companion service when it
// answers (already small), otherwise from the streaming server, downscaled here.

const { readStoredThumbnail, storeThumbnail } = require('./thumbnailStore');

const THUMBNAIL_WIDTH = 384;
const THUMBNAIL_QUALITY = 0.8;
// The companion service answers fast or not at all: a PC firewall drops
// requests to a port nobody listens on, and waiting would block every frame.
const COMPANION_TIMEOUT_MS = 2500;

const loadImage = (src) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to decode thumbnail'));
    image.src = src;
});

const downscale = async (blob) => {
    const objectUrl = URL.createObjectURL(blob);
    try {
        const image = await loadImage(objectUrl);
        if (!image.naturalWidth || image.naturalWidth <= THUMBNAIL_WIDTH) {
            return blob;
        }

        const canvas = document.createElement('canvas');
        canvas.width = THUMBNAIL_WIDTH;
        canvas.height = Math.max(1, Math.round(image.naturalHeight * THUMBNAIL_WIDTH / image.naturalWidth));
        const context = canvas.getContext('2d');
        if (context === null) {
            return blob;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return await new Promise((resolve) => {
            canvas.toBlob((result) => resolve(result ?? blob), 'image/jpeg', THUMBNAIL_QUALITY);
        });
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
};

// The companion service on the server's PC can return the frame already
// small (a few dozen KB instead of up to 2 MB): far less for a TV to download
// and decode. Used when it answers; otherwise the frame comes straight from
// the streaming server, as before.
let companionThumbs = 'unknown'; // 'unknown' | 'on' | 'off'

const smallThumbnailUrl = (url, companion) => companion !== null && companionThumbs !== 'off' ?
    `${companion}/thumb?w=${THUMBNAIL_WIDTH}&src=${encodeURIComponent(url)}`
    :
    null;

// The moment in the video (ms) each frame shows, by its object URL.
const frameTimes = new Map();
const MAX_FRAME_TIMES = 2000;

const frameTime = (src) => frameTimes.get(src) ?? null;

const frameUrl = (blob, at) => {
    const src = URL.createObjectURL(blob);
    frameTimes.set(src, at);
    if (frameTimes.size > MAX_FRAME_TIMES) frameTimes.delete(frameTimes.keys().next().value);
    return src;
};

const askedTime = (url) => Math.round(parseFloat(/[?&]at=([0-9.]+)/.exec(url)?.[1] ?? '0') * 1000);

// The fork's PC server answers these small and says the frame's own moment
// (X-Frame-Time). Through the companion service that is lost, so the first
// one goes straight to the server, to learn which server it is.
const isStripUrl = (url) => url.includes('&preview=');
let serverTimes = 'unknown'; // 'unknown' | 'on' | 'off'

// grid: a background request. The Android app decodes frames itself and keeps
// its fastest decoder for the frame under the user's finger.
const fetchThumbnail = async (url, signal, companion = null, grid = false) => {
    const stored = await storedThumbnail(url);
    if (stored !== null) return stored;
    const { blob, at } = await fetchThumbnailBlob(url, signal, companion, grid);
    storeThumbnail(url, blob, at);
    return frameUrl(blob, at);
};

// A frame already kept on the device, or null.
const storedThumbnail = async (url) => {
    const stored = await readStoredThumbnail(url);
    // The fork's PC server answers with the nearest key frame: one kept
    // without its moment is asked for again.
    if (stored === null || stored.at === null && isStripUrl(url)) return null;
    return frameUrl(stored.blob, stored.at ?? askedTime(url));
};

const abortError = () => {
    const error = new Error('Thumbnail request cancelled');
    error.name = 'AbortError';
    return error;
};

const fetchThumbnailBlob = async (url, signal, companion, grid) => {
    // Cancelled while the stored copy was being read: the abort event has
    // already fired, so listening for it below would never stop anything.
    if (signal?.aborted) throw abortError();
    const strip = isStripUrl(url);
    const small = strip && serverTimes !== 'off' ? null : smallThumbnailUrl(url, companion);
    if (small !== null) {
        const own = typeof AbortController === 'function' ? new AbortController() : null;
        const stop = () => own?.abort();
        signal?.addEventListener('abort', stop);
        const timer = companionThumbs === 'on' ? null : setTimeout(stop, COMPANION_TIMEOUT_MS);
        try {
            const response = await fetch(small, { signal: own?.signal ?? signal });
            if (response.ok) {
                companionThumbs = 'on';
                return { blob: await response.blob(), at: askedTime(url) };
            }
            // The service is there but could not read this frame: the
            // streaming server's answer below says why.
        } catch (error) {
            if (signal?.aborted) throw error;
            // Not there (refused, or silent until our timeout): use the streaming server.
            if (companionThumbs === 'unknown') companionThumbs = 'off';
        } finally {
            if (timer !== null) clearTimeout(timer);
            signal?.removeEventListener('abort', stop);
        }
    }
    const response = await fetch(grid ? `${url}&grid=1` : url, { signal });
    if (!response.ok) {
        throw new Error(`Thumbnail request failed: ${response.status}`);
    }

    const blob = await response.blob();
    if (blob.size === 0 || !/^image\//.test(blob.type || 'image/jpeg')) {
        throw new Error('Thumbnail response is not an image');
    }

    const time = parseInt(response.headers?.get('X-Frame-Time'), 10);
    if (strip) serverTimes = Number.isFinite(time) ? 'on' : 'off';
    return { blob: await downscale(blob), at: Number.isFinite(time) ? time : askedTime(url) };
};

const resetCompanionThumbs = () => {
    companionThumbs = 'unknown';
    serverTimes = 'unknown';
};

module.exports = { fetchThumbnail, storedThumbnail, frameTime, resetCompanionThumbs };
