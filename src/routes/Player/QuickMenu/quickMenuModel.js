// Copyright (C) 2017-2026 Smart code 203358507

// Rows of the TV quick menu: pure data, so the remote logic is testable.
// Each row: { id, label, value, values?, index?, step?, action? }

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const DELAY_STEP_MS = 250;

const trackLabel = (track) => {
    const parts = [track.label || track.lang || '?'];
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
    if (options.length > 1 || state.subtitlesMenuAvailable) {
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
    if (typeof state.playbackSpeed === 'number') {
        rows.push({ id: 'speed', label: 'PLAYBACK_SPEED', value: `${state.playbackSpeed}x` });
    }
    if (state.videoScale !== null && state.videoScale !== undefined) {
        rows.push({ id: 'scale', label: 'QUICK_MENU_VIDEO_SCALE', value: state.videoScaleLabel ?? state.videoScale });
    }
    if (state.statisticsAvailable) {
        rows.push({ id: 'statistics', label: 'QUICK_MENU_STATISTICS', value: '' });
    }
    return rows;
};

// Left/right on a row. Returns the action to run: { type, payload } or null.
const changeRow = (row, direction, state) => {
    switch (row.id) {
        case 'subtitles': {
            const option = row.options[cycle(row.index, row.options.length, direction)];
            return { type: 'subtitles', payload: option };
        }
        case 'subtitlesDelay':
            return { type: 'subtitlesDelay', payload: state.extraSubtitlesDelay + direction * DELAY_STEP_MS };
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
        case 'scale':
            return { type: 'scale', payload: null };
        default:
            return null;
    }
};

module.exports = {
    SPEEDS,
    DELAY_STEP_MS,
    buildRows,
    changeRow,
    activateRow,
};
