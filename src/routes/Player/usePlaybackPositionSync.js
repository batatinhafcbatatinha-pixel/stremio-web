// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { readPosition, savePosition, resumeFrom, deviceId, POSITIONS_KEY } = require('stremio/common/playbackPositions');
const { CHANGED_EVENT, syncNow } = require('stremio/common/deviceSync');
const formatTime = require('./ControlBar/SeekBar/formatTime');

const SAVE_EVERY_MS = 20000;
// How long to wait for the account's latest positions before saving anyway.
const PULL_TIMEOUT_MS = 6000;
// A newer point from another device that arrives this soon after the video
// starts still moves it; later the person is already watching.
const LATE_WINDOW_MS = 20000;

// The core's point for this episode, or the synced one when that is newer
// (playbackPositions.js). Returns { time, fromOtherDevice }.
const startTimeFor = ({ videoId, libraryItem }) => {
    const sameVideo = libraryItem !== null && libraryItem.state.video_id === videoId;
    const libraryTime = sameVideo ? libraryItem.state.timeOffset : 0;
    const entry = readPosition(videoId);
    const synced = resumeFrom({ entry, libraryTime, libraryMtime: sameVideo ? libraryItem._mtime : undefined });
    if (synced === null) return { time: libraryTime, fromOtherDevice: false };
    return { time: synced, fromOtherDevice: entry.dev !== deviceId() };
};

// Writes the exact point while playing (on pause, every 20 s, on leaving or
// hiding the app) and, right after the start, follows a newer point that
// another device synced late.
const usePlaybackPositionSync = ({ videoId, enabled, time, duration, paused, libraryItem, seekTo, notify }) => {
    const sameVideo = libraryItem !== null && libraryItem.state.video_id === videoId;
    const libraryMtime = sameVideo ? libraryItem._mtime : undefined;
    const stateRef = React.useRef(null);
    stateRef.current = { videoId, enabled, time, duration, libraryMtime, seekTo, notify };
    const lastSaveRef = React.useRef(0);
    const startedAtRef = React.useRef(null);
    // Nothing is saved until the latest positions of the other devices are
    // in: the first seconds here (0:00) would otherwise count as the newest
    // point and cover the one being resumed.
    const readyRef = React.useRef(false);
    // The core's library date when the episode opened: playing updates it.
    const openedMtimeRef = React.useRef(undefined);
    // follow() asked before the video had a time and a length: run it when
    // it has them.
    const followRef = React.useRef(null);
    const followPendingRef = React.useRef(false);

    // The last point seen, updated in effects: when the episode changes, the
    // cleanup still finds the previous episode here (the render has already
    // moved stateRef to the new one).
    const playedRef = React.useRef(null);

    // The point last written here: written again (paused, leaving after a
    // pause) it would get a new date and win over a later point another
    // device saved since.
    const savedTimeRef = React.useRef(null);

    const save = React.useCallback(() => {
        const played = playedRef.current;
        if (!readyRef.current || played === null || !(played.time > 0)) return;
        if (savedTimeRef.current !== null && Math.abs(savedTimeRef.current - played.time) < 1000) return;
        savePosition(played);
        savedTimeRef.current = played.time;
        lastSaveRef.current = Date.now();
    }, []);

    React.useEffect(() => {
        if (!enabled || time === null) return;
        playedRef.current = { videoId, time, duration };
        if (followPendingRef.current && followRef.current !== null) {
            followPendingRef.current = false;
            followRef.current();
        }
        if (startedAtRef.current === null) startedAtRef.current = Date.now();
        if (Date.now() - lastSaveRef.current >= SAVE_EVERY_MS) save();
    }, [enabled, time]);

    React.useEffect(() => {
        if (paused === true) save();
    }, [paused]);

    React.useEffect(() => {
        startedAtRef.current = null;
        lastSaveRef.current = 0;
        playedRef.current = null;
        savedTimeRef.current = null;
        readyRef.current = false;
        openedMtimeRef.current = stateRef.current.libraryMtime;
        if (!enabled) return undefined;
        let active = true;
        // A newer point from another device that came in after the start.
        const follow = () => {
            const state = stateRef.current;
            if (!active) return;
            // The player ignores a jump before the video knows its length.
            if (state.time === null || !(state.duration > 0)) {
                followPendingRef.current = true;
                return;
            }
            if (startedAtRef.current !== null && Date.now() - startedAtRef.current > LATE_WINDOW_MS) return;
            const entry = readPosition(state.videoId);
            if (entry === null || entry.dev === deviceId()) return;
            const target = resumeFrom({ entry, libraryTime: state.time, libraryMtime: openedMtimeRef.current });
            if (target === null) return;
            state.seekTo(target);
            state.notify(formatTime(target));
            // The next periodic save after the jump has landed.
            lastSaveRef.current = Date.now();
        };
        followRef.current = follow;
        followPendingRef.current = false;
        // The latest from the other devices, in case the last pull is old.
        Promise.race([
            Promise.resolve(syncNow()),
            new Promise((resolve) => setTimeout(resolve, PULL_TIMEOUT_MS)),
        ]).then(() => {
            if (!active) return;
            follow();
            readyRef.current = true;
            // First periodic save 20 s from now, not at the start's first tick.
            lastSaveRef.current = Date.now();
        });
        const onHidden = () => {
            if (document.visibilityState === 'hidden') save();
        };
        const onChanged = (event) => {
            if (event.detail?.keys?.includes(POSITIONS_KEY)) follow();
        };
        document.addEventListener('visibilitychange', onHidden);
        window.addEventListener(CHANGED_EVENT, onChanged);
        return () => {
            active = false;
            save();
            document.removeEventListener('visibilitychange', onHidden);
            window.removeEventListener(CHANGED_EVENT, onChanged);
        };
    }, [enabled, videoId]);
};

module.exports = { usePlaybackPositionSync, startTimeFor };
