// Copyright (C) 2017-2026 Smart code 203358507

// Precise playback position between devices. The core saves progress to the
// Stremio account only every so often and the other devices see it at their
// next library sync, so a title opened on another device could start a minute
// or more behind. The player writes the exact point here (on pause, every few
// seconds while playing and on leaving); device sync (deviceSync.js) carries
// it to the account's other devices through the local service, merged entry by
// entry, and the player starts from it when it is newer than the core's.

const POSITIONS_KEY = 'playback.positions';
const DEVICE_KEY = 'playback.deviceId';
const MAX_ENTRIES = 200;
// Near the end the title counts as watched: nothing to resume.
const DONE_RATIO = 0.95;
// Closer than this to what the core has is not worth a jump.
const MIN_DIFFERENCE_MS = 3000;
// The core dates its library item when the title opens: a date this recent is
// that, not someone watching.
const OPENED_MS = 60000;

const parse = (value) => {
    try {
        const positions = JSON.parse(value ?? 'null');
        return positions !== null && typeof positions === 'object' && !Array.isArray(positions) ? positions : {};
    } catch {
        return {};
    }
};

const isEntry = (entry) => entry !== null && typeof entry === 'object' && Number.isFinite(entry.at) && Number.isFinite(entry.t);

// The newest MAX_ENTRIES positions.
const trim = (positions) => Object.fromEntries(
    Object.entries(positions)
        .filter(([, entry]) => isEntry(entry))
        .sort(([, a], [, b]) => b.at - a.at)
        .slice(0, MAX_ENTRIES)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
);

// Two copies of the positions (JSON strings), episode by episode the newest.
const mergePositions = (local, remote) => {
    const merged = { ...parse(local) };
    Object.entries(parse(remote)).forEach(([id, entry]) => {
        if (isEntry(entry) && (!isEntry(merged[id]) || entry.at > merged[id].at)) merged[id] = entry;
    });
    return JSON.stringify(trim(merged));
};

const deviceId = (storage = globalThis.localStorage) => {
    try {
        let id = storage.getItem(DEVICE_KEY);
        if (!id) {
            id = Math.random().toString(36).slice(2, 10);
            storage.setItem(DEVICE_KEY, id);
        }
        return id;
    } catch {
        return 'unknown';
    }
};

const readPosition = (videoId, storage = globalThis.localStorage) => {
    if (typeof videoId !== 'string') return null;
    try {
        const entry = parse(storage.getItem(POSITIONS_KEY))[videoId];
        return isEntry(entry) ? entry : null;
    } catch {
        return null;
    }
};

// Times in ms, as in the player and the core.
const savePosition = ({ videoId, time, duration, now = Date.now(), storage = globalThis.localStorage }) => {
    if (typeof videoId !== 'string' || !Number.isFinite(time) || time < 0) return;
    const done = Number.isFinite(duration) && duration > 0 && time / duration >= DONE_RATIO;
    try {
        const positions = parse(storage.getItem(POSITIONS_KEY));
        const previous = positions[videoId];
        // Same point (paused, a stalled stream): nothing new to tell the others.
        if (isEntry(previous) && previous.dev === deviceId(storage) && Math.abs(previous.t - time) < 1000 && Boolean(previous.done) === done) return;
        positions[videoId] = { t: Math.round(time), d: Number.isFinite(duration) ? Math.round(duration) : null, at: now, dev: deviceId(storage), ...(done ? { done: true } : {}) };
        storage.setItem(POSITIONS_KEY, JSON.stringify(trim(positions)));
    } catch {
        // storage full or unavailable
    }
};

// Where to start, or null to keep the core's point: the synced position when
// it is newer than the core's library item and not near the end.
const resumeFrom = ({ entry, libraryTime, libraryMtime, now = Date.now() }) => {
    if (!isEntry(entry) || entry.done) return null;
    const libraryAt = typeof libraryMtime === 'number' ? libraryMtime : Date.parse(libraryMtime ?? '');
    if (Number.isFinite(libraryAt) && libraryAt < now - OPENED_MS && entry.at <= libraryAt) return null;
    const current = Number.isFinite(libraryTime) ? libraryTime : 0;
    return Math.abs(entry.t - current) >= MIN_DIFFERENCE_MS ? entry.t : null;
};

module.exports = {
    POSITIONS_KEY,
    mergePositions,
    deviceId,
    readPosition,
    savePosition,
    resumeFrom,
};
