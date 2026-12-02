// Copyright (C) 2017-2026 Smart code 203358507

// Anime4K upscaling. In the desktop app mpv runs the official GLSL shaders
// (the shell installs them and only accepts these mode names). "fast" modes
// are lighter, for integrated GPUs and laptops.

const STORAGE_KEY = 'player.anime4k';
const CHANGED_EVENT = 'anime4k-changed';
const MODES = ['off', 'a', 'b', 'c', 'a-fast', 'b-fast', 'c-fast'];

const loadAnime4kMode = () => {
    try {
        const value = globalThis.localStorage?.getItem(STORAGE_KEY);
        return MODES.includes(value) ? value : 'off';
    } catch {
        return 'off';
    }
};

const saveAnime4kMode = (mode) => {
    if (!MODES.includes(mode)) return;
    try {
        globalThis.localStorage?.setItem(STORAGE_KEY, mode);
    } catch {
        // storage unavailable
    }
    try {
        globalThis.dispatchEvent?.(new globalThis.CustomEvent(CHANGED_EVENT, { detail: mode }));
    } catch {
        // no DOM events (tests)
    }
};

// Translation key of a mode: 'b-fast' -> 'ANIME4K_MODE_B_FAST'.
const anime4kModeLabel = (mode) => `ANIME4K_MODE_${mode.replace('-', '_').toUpperCase()}`;

module.exports = { MODES, CHANGED_EVENT, loadAnime4kMode, saveAnime4kMode, anime4kModeLabel };
