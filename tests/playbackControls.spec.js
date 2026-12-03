// Copyright (C) 2017-2026 Smart code 203358507

const { AB_OFF, markAB, abLoopTarget, abLabel, frameStepTarget, nextSpeed } = require('../src/routes/Player/playbackControls');
const { buildRows, changeRow, activateRow } = require('../src/routes/Player/QuickMenu/quickMenuModel');

describe('playback controls', () => {
    it('marks A, then B, then clears', () => {
        const a = markAB(AB_OFF, 60000);
        expect(a).toEqual({ a: 60000, b: null });
        expect(markAB(a, 60200)).toEqual(AB_OFF);
        const ab = markAB(a, 75000);
        expect(ab).toEqual({ a: 60000, b: 75000 });
        expect(abLabel(ab)).toBe('1:00 → 1:15');
        expect(markAB(ab, 80000)).toEqual(AB_OFF);
    });

    it('loops between A and B', () => {
        const ab = { a: 60000, b: 75000 };
        expect(abLoopTarget(ab, 70000)).toBe(null);
        expect(abLoopTarget(ab, 75100)).toBe(60000);
        expect(abLoopTarget(ab, 10000)).toBe(60000);
        expect(abLoopTarget({ a: 60000, b: null }, 90000)).toBe(null);
    });

    it('steps one frame', () => {
        expect(frameStepTarget(1000, 1, 25)).toBe(1041);
        expect(frameStepTarget(1000, -1, null)).toBeCloseTo(959.33, 1);
        expect(frameStepTarget(10, -1, 25)).toBe(0);
        // 24 fps, MKV times in ms: from 99.000 s the next frame starts at 99.042 s.
        expect(frameStepTarget(99000, 1, 24)).toBeGreaterThan(99042);
        expect(frameStepTarget(99000, 1, 24)).toBeLessThan(99083);
        // From the reported time of that frame (99.042), one more and one back.
        expect(frameStepTarget(99042, 1, 24)).toBeCloseTo(99084.33, 1);
        expect(frameStepTarget(99042, -1, 24)).toBe(99001);
    });

    it('walks the speed list', () => {
        expect(nextSpeed(1, 1)).toBe(1.25);
        expect(nextSpeed(1, -1)).toBe(0.75);
        expect(nextSpeed(1.1, 1)).toBe(1.25);
        expect(nextSpeed(1.1, -1)).toBe(1);
        expect(nextSpeed(3, 1)).toBe(3);
        expect(nextSpeed(0.25, -1)).toBe(0.25);
    });

    it('quick menu jump step and A-B rows', () => {
        const state = { seekTimeDuration: 10000, abRepeatAvailable: true, abRepeatLabel: null };
        const rows = buildRows(state);
        const step = rows.find((row) => row.id === 'seekStep');
        expect(step.value).toBe('10 s');
        expect(changeRow(step, 1, state)).toEqual({ type: 'seekStep', payload: 15000 });
        expect(changeRow(step, -1, { ...state, seekTimeDuration: 1000 })).toBe(null);
        const ab = rows.find((row) => row.id === 'abRepeat');
        expect(ab.value).toBe('QUICK_MENU_AB_OFF');
        expect(activateRow(ab)).toEqual({ type: 'abRepeat', payload: null });
    });
});

describe('precise clock', () => {
    const { formatClock } = require('../src/routes/Player/playbackControls');
    it('shows milliseconds only when asked', () => {
        expect(formatClock(62042)).toBe('1:02');
        expect(formatClock(62042, true)).toBe('1:02.042');
        expect(formatClock(3723005, true)).toBe('1:02:03.005');
    });
});
