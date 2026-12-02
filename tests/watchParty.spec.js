const { roomCode, partyFromHash, hashWithParty, followState, isLocalChange } = require('../src/routes/Player/watchParty');

describe('watch party', () => {
    it('makes and reads room codes', () => {
        expect(roomCode(() => 0)).toBe('AAAAAA');
        expect(roomCode()).toMatch(/^[A-Z2-9]{6}$/);
        expect(partyFromHash('#/player/abc?party=x7kq2m')).toBe('X7KQ2M');
        expect(partyFromHash('#/player/abc?party=a!')).toBeNull();
        expect(partyFromHash('#/player/abc')).toBeNull();
        expect(hashWithParty('#/player/abc', 'ROOM42')).toBe('#/player/abc?party=ROOM42');
        expect(hashWithParty('#/player/abc?party=ROOM42&x=1', null)).toBe('#/player/abc?x=1');
    });

    it('follows a remote state', () => {
        const remote = { paused: false, time: 60000, at: 1000 };
        expect(followState({ paused: true, time: 60000 }, remote, 2000)).toEqual({ paused: false });
        expect(followState({ paused: false, time: 61500 }, remote, 2000)).toEqual({});
        expect(followState({ paused: false, time: 10000 }, remote, 2000)).toEqual({ time: 61000 });
        expect(followState({ paused: false, time: 70000 }, { paused: true, time: 30000, at: 0 }, 5000)).toEqual({ time: 30000, paused: true });
    });

    it('detects local play, pause and seeks', () => {
        const previous = { paused: false, time: 10000 };
        expect(isLocalChange(previous, { paused: false, time: 11000 }, 1000)).toBe(false);
        expect(isLocalChange(previous, { paused: true, time: 11000 }, 1000)).toBe(true);
        expect(isLocalChange(previous, { paused: false, time: 40000 }, 1000)).toBe(true);
        expect(isLocalChange(null, { paused: false, time: 0 }, 0)).toBe(false);
    });
});

const { buildRows, activateRow } = require('../src/routes/Player/QuickMenu/quickMenuModel');

describe('watch party row', () => {
    it('starts or shows the room', () => {
        const off = buildRows({ watchPartyAvailable: true }).find((row) => row.id === 'watchParty');
        expect(off.value).toBe('QUICK_MENU_WATCH_PARTY_START');
        expect(activateRow(off)).toEqual({ type: 'watchParty', payload: null });
        const on = buildRows({ watchPartyAvailable: true, watchPartyLabel: 'ABC123 · 2' }).find((row) => row.id === 'watchParty');
        expect(on.value).toBe('ABC123 · 2');
        expect(buildRows({}).some((row) => row.id === 'watchParty')).toBe(false);
    });
});
