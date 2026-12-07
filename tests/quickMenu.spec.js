// Copyright (C) 2017-2026 Smart code 203358507

const { buildRows, changeRow, activateRow } = require('../src/routes/Player/QuickMenu/quickMenuModel');

const base = {
    subtitlesTracks: [{ id: 'emb1', lang: 'eng', label: 'English', origin: 'EMBEDDED' }],
    extraSubtitlesTracks: [{ id: 'ext1', lang: 'por', label: 'Português', origin: 'OpenSubtitles' }],
    selectedSubtitlesTrackId: null,
    selectedExtraSubtitlesTrackId: 'ext1',
    extraSubtitlesDelay: 500,
    audioTracks: [{ id: 'a1', lang: 'eng', label: 'English' }, { id: 'a2', lang: 'por', label: 'Português' }],
    selectedAudioTrackId: 'a1',
    playbackSpeed: 1,
    videoScale: 'contain',
    statisticsAvailable: true,
};

describe('quick menu', () => {
    it('lists the rows that apply', () => {
        expect(buildRows(base).map((row) => row.id)).toEqual(['subtitles', 'subtitlesDelay', 'audio', 'speed', 'scale', 'statistics']);
        expect(buildRows({ ...base, audioTracks: [base.audioTracks[0]], selectedExtraSubtitlesTrackId: null, statisticsAvailable: false }).map((row) => row.id))
            .toEqual(['subtitles', 'speed', 'scale']);
    });

    it('leaves speed and empty subtitles out of live channels', () => {
        const live = { ...base, live: true, subtitlesTracks: [], extraSubtitlesTracks: [], selectedExtraSubtitlesTrackId: null, subtitlesMenuAvailable: true, audioTracks: [] };
        expect(buildRows(live).map((row) => row.id)).toEqual(['scale', 'statistics']);
    });

    it('shows the selected subtitle and cycles through off / embedded / extra', () => {
        const row = buildRows(base)[0];
        expect(row.value).toBe('Português · OpenSubtitles');
        expect(changeRow(row, 1, base).payload.kind).toBe('off');
        expect(changeRow(row, -1, base).payload.track.id).toBe('emb1');
    });

    it('shows OFF without subtitles selected', () => {
        const row = buildRows({ ...base, selectedExtraSubtitlesTrackId: null })[0];
        expect(row).toMatchObject({ value: 'OFF', translateValue: true });
    });

    it('steps the subtitle delay and the speed', () => {
        const rows = buildRows(base);
        expect(changeRow(rows[1], -1, base)).toEqual({ type: 'subtitlesDelay', payload: 400 });
        expect(changeRow(rows[1], 1, base, true)).toEqual({ type: 'subtitlesDelay', payload: 1000 });
        expect(changeRow(rows[3], 1, base)).toEqual({ type: 'speed', payload: 1.25 });
        expect(changeRow(rows[3], -1, { ...base, playbackSpeed: 0.25 })).toBe(null);
        expect(changeRow(rows[3], 1, { ...base, playbackSpeed: 1.1 })).toEqual({ type: 'speed', payload: 1.25 });
    });

    it('cycles audio tracks and opens the full menus on OK', () => {
        const rows = buildRows(base);
        expect(changeRow(rows[2], 1, base)).toEqual({ type: 'audio', payload: 'a2' });
        const second = { ...base, selectedAudioTrackId: 'a2' };
        expect(changeRow(buildRows(second)[2], 1, second)).toEqual({ type: 'audio', payload: 'a1' });
        expect(activateRow(rows[0])).toEqual({ type: 'openMenu', payload: 'subtitles' });
        expect(activateRow(rows[5])).toEqual({ type: 'openMenu', payload: 'statistics' });
    });

    it('steps frame by frame with ‹ › (touch) and ← → (remote)', () => {
        const state = { ...base, frameStepAvailable: true, frameStepLabel: '1:02.042' };
        const row = buildRows(state).find((r) => r.id === 'frameStep');
        expect(row.value).toBe('1:02.042');
        expect(changeRow(row, -1, state)).toEqual({ type: 'frameStep', payload: -1 });
        expect(changeRow(row, 1, state)).toEqual({ type: 'frameStep', payload: 1 });
        expect(activateRow(row)).toEqual({ type: 'frameStep', payload: 1 });
        expect(buildRows(base).some((r) => r.id === 'frameStep')).toBe(false);
    });

    it('toggles cinema mode', () => {
        const row = buildRows({ ...base, cinemaMode: false }).find((r) => r.id === 'cinemaMode');
        expect(row).toMatchObject({ value: 'OFF', translateValue: true });
        expect(buildRows({ ...base, cinemaMode: true }).find((r) => r.id === 'cinemaMode').value).toBe('ON');
        expect(changeRow(row, 1, base)).toEqual({ type: 'cinemaMode', payload: null });
        expect(activateRow(row)).toEqual({ type: 'cinemaMode', payload: null });
        expect(buildRows(base).some((r) => r.id === 'cinemaMode')).toBe(false);
    });
});
