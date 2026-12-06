// Copyright (C) 2017-2026 Smart code 203358507

// Interface animations (focus zoom, fades, slide transitions). Kept per
// device: off by default on the TVs, where each running transition redraws
// the page in software (Samsung: Right ~280 ms with them, ~70 ms without).
// Off adds html.no-animations (App/styles.less). Animations whose end drives
// the app (the highlight's progress bar, the next episode popup) keep running.

const STORAGE_KEY = 'interface.animations';
const EVENT = 'stremio-animations';
const CLASS = 'no-animations';

// `tv`: the caller's isTV (kept out of here so it runs in the tests).
const loadAnimations = (tv) => {
    try {
        const value = globalThis.localStorage?.getItem(STORAGE_KEY);
        if (value === 'on') return true;
        if (value === 'off') return false;
    } catch {
        // storage unavailable
    }
    return !tv;
};

const applyAnimations = (enabled, root = globalThis.document?.documentElement) => {
    root?.classList.toggle(CLASS, !enabled);
};

const saveAnimations = (enabled) => {
    try {
        globalThis.localStorage?.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
        // storage unavailable
    }
    applyAnimations(enabled);
    globalThis.dispatchEvent?.(new globalThis.CustomEvent(EVENT, { detail: enabled }));
};

module.exports = { loadAnimations, saveAnimations, applyAnimations };
