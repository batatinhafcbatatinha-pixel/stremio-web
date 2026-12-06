// Copyright (C) 2017-2026 Smart code 203358507

// Home: the focused title's picture behind the rows. Kept per device: on the
// TVs it is off by default, since its fade and full-screen repaint cost most
// of each arrow press there (Samsung: Down ~1 s with it, ~0.1 s without).

const STORAGE_KEY = 'board.focusBackdrop';
const EVENT = 'stremio-board-backdrop';

// `tv`: the caller's isTV (kept out of here so it runs in the tests).
const loadBoardBackdrop = (tv) => {
    try {
        const value = globalThis.localStorage?.getItem(STORAGE_KEY);
        if (value === 'on') return true;
        if (value === 'off') return false;
    } catch {
        // storage unavailable
    }
    return !tv;
};

const saveBoardBackdrop = (enabled) => {
    try {
        globalThis.localStorage?.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
        // storage unavailable
    }
    globalThis.dispatchEvent?.(new globalThis.CustomEvent(EVENT, { detail: enabled }));
};

const onBoardBackdropChange = (listener) => {
    const handler = (event) => listener(event.detail === true);
    globalThis.addEventListener?.(EVENT, handler);
    return () => globalThis.removeEventListener?.(EVENT, handler);
};

module.exports = { loadBoardBackdrop, saveBoardBackdrop, onBoardBackdropChange };
