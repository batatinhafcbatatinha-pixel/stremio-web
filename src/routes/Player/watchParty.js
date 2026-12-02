// Copyright (C) 2017-2026 Smart code 203358507

// Watch party: players in a room (on the companion service) follow each
// other's play, pause and position. Pure helpers, so the sync rules are
// testable; the socket lives in useWatchParty.

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DRIFT_MS = 2000;

const roomCode = (random = Math.random) => Array.from({ length: 6 }, () => ROOM_ALPHABET[Math.floor(random() * ROOM_ALPHABET.length)]).join('');

const validRoom = (room) => typeof room === 'string' && /^[A-Za-z0-9-]{3,32}$/.test(room);

// `#/player/...?party=CODE` joins a room.
const partyFromHash = (hash) => {
    const query = typeof hash === 'string' && hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
    const room = new URLSearchParams(query).get('party');
    return validRoom(room) ? room.toUpperCase() : null;
};

const hashWithParty = (hash, room) => {
    const [path, query = ''] = (hash || '').split('?');
    const params = new URLSearchParams(query);
    if (room === null) params.delete('party');
    else params.set('party', room);
    const rest = params.toString();
    return rest.length > 0 ? `${path}?${rest}` : path;
};

// Position of a remote state now (it kept playing since it was sent).
const expectedTime = (state, now) => state.paused ? state.time : state.time + Math.max(0, now - state.at);

// What to do locally to follow a remote state: { paused?, time? }.
const followState = ({ paused, time }, remote, now = Date.now()) => {
    const actions = {};
    const target = expectedTime(remote, now);
    if (!Number.isFinite(time) || Math.abs(time - target) > DRIFT_MS) actions.time = Math.round(target);
    if (paused !== remote.paused) actions.paused = remote.paused;
    return actions;
};

// A local change worth telling the room: play/pause, or a jump (seek).
const isLocalChange = (previous, current, elapsed) => {
    if (previous === null) return false;
    if (previous.paused !== current.paused) return true;
    const expected = previous.paused ? previous.time : previous.time + elapsed;
    return Math.abs(current.time - expected) > DRIFT_MS;
};

module.exports = { DRIFT_MS, roomCode, validRoom, partyFromHash, hashWithParty, expectedTime, followState, isLocalChange };
