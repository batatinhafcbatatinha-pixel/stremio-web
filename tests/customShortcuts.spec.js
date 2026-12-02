// Copyright (C) 2017-2026 Smart code 203358507

const { applyCustomShortcuts, findConflict, comboFromEvent, setCustomCombo } = require('../src/common/Shortcuts/customShortcuts');

const groups = [
    { name: 'general', label: 'G', shortcuts: [{ name: 'fullscreen', label: 'FS', combos: [['F']] }, { name: 'navigateTabs', label: 'T', combos: [['1', '2', '3']] }] },
    { name: 'player', label: 'P', shortcuts: [{ name: 'seekForward', label: 'SF', combos: [['ArrowRight'], ['Shift', 'ArrowRight']] }, { name: 'mute', label: 'M', combos: [['M']] }] },
];

describe('custom shortcuts', () => {
    it('replaces one combo and keeps the others', () => {
        const custom = setCustomCombo({}, groups, 'seekForward', 1, ['L']);
        expect(custom).toEqual({ seekForward: { 1: ['L'] } });
        const applied = applyCustomShortcuts(groups, custom);
        expect(applied[1].shortcuts[0].combos).toEqual([['ArrowRight'], ['L']]);
    });

    it('drops overrides equal to the default', () => {
        const custom = setCustomCombo({ seekForward: { 1: ['L'] } }, groups, 'seekForward', 1, ['ArrowRight', 'Shift']);
        expect(custom).toEqual({});
        expect(setCustomCombo({ mute: { 0: ['K'] } }, groups, 'mute', 0, null)).toEqual({});
    });

    it('never changes range shortcuts', () => {
        expect(applyCustomShortcuts(groups, { navigateTabs: { 0: ['X'] } })[0].shortcuts[1].combos).toEqual([['1', '2', '3']]);
    });

    it('finds conflicts in the group and with general shortcuts', () => {
        expect(findConflict(groups, ['M'], 'seekForward', 0).name).toBe('mute');
        expect(findConflict(groups, ['F'], 'mute', 0).name).toBe('fullscreen');
        expect(findConflict(groups, ['M'], 'mute', 0)).toBe(null);
        expect(findConflict(groups, ['K'], 'mute', 0)).toBe(null);
    });

    it('builds combos from key presses', () => {
        expect(comboFromEvent({ ctrlKey: true, shiftKey: false, altKey: false, key: 'k' }, ['KeyK', 'K'])).toEqual(['Ctrl', 'K']);
        expect(comboFromEvent({ ctrlKey: false, shiftKey: true, altKey: false, key: 'Shift' }, ['ShiftLeft'])).toBe(null);
        expect(comboFromEvent({ ctrlKey: false, shiftKey: false, altKey: true, key: 'k' }, ['K'])).toBe(null);
    });
});
