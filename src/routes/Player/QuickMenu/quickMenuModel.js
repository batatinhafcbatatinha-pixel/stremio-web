// Copyright (C) 2017-2026 Smart code 203358507

// Rows of the TV quick menu: pure data, so the remote logic is testable.
// Each row: { id, label, value, values?, index?, step?, action? }

const { PLAYBACK_SPEEDS: SPEEDS } = require('../playbackControls');
const { SEEK_TIME_DURATIONS } = require('../../../common/CONSTANTS');
// Fine steps for the remote; holding the key (repeat) moves faster.
const DELAY_STEP_MS = 100;
const DELAY_FAST_STEP_MS = 500;

const languageNames = require('../../../common/languageNames.json');

// Addon subtitles come labelled with their download address: the language
// reads better on the TV ("English · OpenSubtitles v3").
const trackLabel = (track) => {
    const label = typeof track.label === 'string' && !/^https?:\/\//.test(track.label) ? track.label : null;
    const parts = [label || languageNames[track.lang] || track.lang || '?'];
    if (track.origin && track.origin !== track.label) {
        parts.push(track.origin);
    }
    return parts.join(' · ');
};

const subtitleOptions = ({ subtitlesTracks = [], extraSubtitlesTracks = [] }) => [
    { kind: 'off', track: null },
    ...subtitlesTracks.map((track) => ({ kind: 'embedded', track })),
    ...extraSubtitlesTracks.map((track) => ({ kind: 'extra', track })),
];

const selectedSubtitleIndex = (options, { selectedSubtitlesTrackId, selectedExtraSubtitlesTrackId }) => {
    const index = options.findIndex(({ kind, track }) => (
        (kind === 'embedded' && track.id === selectedSubtitlesTrackId) ||
        (kind === 'extra' && track.id === selectedExtraSubtitlesTrackId)
    ));
    return index === -1 ? 0 : index;
};

const cycle = (index, length, direction) => (index + direction + length) % length;

const buildRows = (state) => {
    const rows = [];
    const options = subtitleOptions(state);
    // Live: only real subtitle choices (nothing to search or generate).
    if (options.length > 1 || (state.subtitlesMenuAvailable && !state.live)) {
        const index = selectedSubtitleIndex(options, state);
        rows.push({
            id: 'subtitles',
            label: 'SUBTITLES',
            value: index === 0 ? 'OFF' : trackLabel(options[index].track),
            translateValue: index === 0,
            options,
            index,
        });
    }
    if (typeof state.extraSubtitlesDelay === 'number' && state.selectedExtraSubtitlesTrackId) {
        rows.push({ id: 'subtitlesDelay', label: 'QUICK_MENU_SUBTITLES_DELAY', value: `${(state.extraSubtitlesDelay / 1000).toFixed(2)} s` });
    }
    const audioTracks = state.audioTracks || [];
    if (audioTracks.length > 1) {
        const index = Math.max(0, audioTracks.findIndex((track) => track.id === state.selectedAudioTrackId));
        rows.push({ id: 'audio', label: 'AUDIO', value: trackLabel(audioTracks[index]), options: audioTracks, index });
    }
    if (typeof state.playbackSpeed === 'number' && !state.live) {
        rows.push({ id: 'speed', label: 'PLAYBACK_SPEED', value: `${state.playbackSpeed}x` });
    }
    if (typeof state.seekTimeDuration === 'number') {
        rows.push({ id: 'seekStep', label: 'QUICK_MENU_SEEK_STEP', value: `${state.seekTimeDuration / 1000} s` });
    }
    if (state.abRepeatAvailable) {
        rows.push({ id: 'abRepeat', label: 'QUICK_MENU_AB_REPEAT', value: state.abRepeatLabel ?? 'QUICK_MENU_AB_OFF', translateValue: !state.abRepeatLabel });
    }
    if (state.frameStepAvailable) {
        rows.push({ id: 'frameStep', label: 'QUICK_MENU_FRAME_STEP', value: state.frameStepLabel ?? '' });
    }
    if (state.introMarkAvailable) {
        rows.push({
            id: 'markIntro',
            label: 'QUICK_MENU_MARK_INTRO',
            value: state.introMarkLabel ?? 'QUICK_MENU_MARK_INTRO_START',
            translateValue: !state.introMarkLabel,
        });
    }
    if (state.videoScale !== null && state.videoScale !== undefined) {
        rows.push({ id: 'scale', label: 'QUICK_MENU_VIDEO_SCALE', value: state.videoScaleLabel ?? state.videoScale });
    }
    if (state.nextSourceAvailable) {
        rows.push({ id: 'nextSource', label: 'QUICK_MENU_NEXT_SOURCE', value: '' });
    }
    if (state.watchPartyAvailable) {
        rows.push({
            id: 'watchParty',
            label: 'QUICK_MENU_WATCH_PARTY',
            value: state.watchPartyError ? 'WATCH_PARTY_UNAVAILABLE' : state.watchPartyLabel ?? 'QUICK_MENU_WATCH_PARTY_START',
            translateValue: state.watchPartyError || !state.watchPartyLabel,
        });
    }
    // TV remotes have no E or Y: the wheel opens from here (yellow button › OK).
    if (state.partyInviteAvailable) {
        rows.unshift({ id: 'partyInvite', label: 'PARTY_INVITE', value: '' });
    }
    if (state.partyAvatarAvailable) {
        rows.unshift({ id: 'partyAvatar', label: 'PARTY_AVATAR', value: '' });
    }
    if (state.partyEmotesAvailable) {
        rows.unshift({ id: 'partyEmotes', label: 'PARTY_EMOTES', value: '' });
    }
    if (typeof state.partyTheater === 'boolean') {
        rows.push({ id: 'partyTheater', label: 'QUICK_MENU_PARTY_THEATER', value: state.partyTheater ? 'ON' : 'OFF', translateValue: true });
    }
    if (typeof state.cinemaMode === 'boolean') {
        rows.push({ id: 'cinemaMode', label: 'QUICK_MENU_CINEMA_MODE', value: state.cinemaMode ? 'ON' : 'OFF', translateValue: true });
    }
    if (state.statisticsAvailable) {
        rows.push({ id: 'statistics', label: 'QUICK_MENU_STATISTICS', value: '' });
    }
    return rows;
};

// Left/right on a row. Returns the action to run: { type, payload } or null.
const changeRow = (row, direction, state, fast = false) => {
    switch (row.id) {
        case 'subtitles': {
            const option = row.options[cycle(row.index, row.options.length, direction)];
            return { type: 'subtitles', payload: option };
        }
        case 'subtitlesDelay':
            return { type: 'subtitlesDelay', payload: state.extraSubtitlesDelay + direction * (fast ? DELAY_FAST_STEP_MS : DELAY_STEP_MS) };
        case 'audio':
            return { type: 'audio', payload: row.options[cycle(row.index, row.options.length, direction)].id };
        case 'speed': {
            const current = SPEEDS.reduce((best, speed, index) => (
                Math.abs(speed - state.playbackSpeed) < Math.abs(SPEEDS[best] - state.playbackSpeed) ? index : best
            ), 0);
            const next = Math.min(SPEEDS.length - 1, Math.max(0, current + direction));
            return next === current && SPEEDS[current] === state.playbackSpeed ? null : { type: 'speed', payload: SPEEDS[next] };
        }
        case 'scale':
            return { type: 'scale', payload: null };
        case 'seekStep': {
            const index = SEEK_TIME_DURATIONS.indexOf(state.seekTimeDuration);
            const next = Math.min(SEEK_TIME_DURATIONS.length - 1, Math.max(0, (index === -1 ? SEEK_TIME_DURATIONS.indexOf(10000) : index) + direction));
            return SEEK_TIME_DURATIONS[next] === state.seekTimeDuration ? null : { type: 'seekStep', payload: SEEK_TIME_DURATIONS[next] };
        }
        case 'abRepeat':
            return { type: 'abRepeat', payload: null };
        case 'frameStep':
            return { type: 'frameStep', payload: direction };
        case 'markIntro':
            return { type: 'markIntro', payload: null };
        case 'watchParty':
            return { type: 'watchParty', payload: null };
        case 'cinemaMode':
            return { type: 'cinemaMode', payload: null };
        case 'partyTheater':
            return { type: 'partyTheater', payload: null };
        default:
            return null;
    }
};

// OK on a row: open the full menu for it.
const activateRow = (row) => {
    switch (row.id) {
        case 'subtitles':
        case 'subtitlesDelay':
            return { type: 'openMenu', payload: 'subtitles' };
        case 'audio':
            return { type: 'openMenu', payload: 'audio' };
        case 'speed':
            return { type: 'openMenu', payload: 'speed' };
        case 'statistics':
            return { type: 'openMenu', payload: 'statistics' };
        case 'nextSource':
            return { type: 'nextSource', payload: null };
        case 'scale':
            return { type: 'scale', payload: null };
        case 'abRepeat':
            return { type: 'abRepeat', payload: null };
        case 'frameStep':
            return { type: 'frameStep', payload: 1 };
        case 'markIntro':
            return { type: 'markIntro', payload: null };
        case 'watchParty':
            return { type: 'watchParty', payload: null };
        case 'cinemaMode':
            return { type: 'cinemaMode', payload: null };
        case 'partyTheater':
            return { type: 'partyTheater', payload: null };
        case 'partyEmotes':
            return { type: 'partyEmotes', payload: null };
        case 'partyAvatar':
            return { type: 'partyAvatar', payload: null };
        case 'partyInvite':
            return { type: 'partyInvite', payload: null };
        default:
            return null;
    }
};

module.exports = {
    SPEEDS,
    DELAY_STEP_MS,
    DELAY_FAST_STEP_MS,
    buildRows,
    changeRow,
    activateRow,
};
