// Copyright (C) 2017-2026 Smart code 203358507

// HDR handling. "native" (default) keeps the HDR signal and metadata and
// lets the TV/monitor map it. "tonemap" converts HDR to SDR in the player,
// only where the pipeline really controls the picture: mpv in the desktop
// app. Browsers and the Samsung player (AVPlay) always pass HDR through.

const STORAGE_KEY = 'player.hdrMode';
const MODES = ['native', 'tonemap'];

const loadHdrMode = () => {
    try {
        const value = globalThis.localStorage?.getItem(STORAGE_KEY);
        return MODES.includes(value) ? value : 'native';
    } catch {
        return 'native';
    }
};

const saveHdrMode = (mode) => {
    if (!MODES.includes(mode)) return;
    try {
        globalThis.localStorage?.setItem(STORAGE_KEY, mode);
    } catch {
        // storage unavailable
    }
};

// mpv properties for each mode (vo=gpu-next).
const mpvHdrProps = (mode) => mode === 'tonemap' ?
    [
        ['target-colorspace-hint', 'no'],
        ['target-prim', 'bt.709'],
        ['target-trc', 'bt.1886'],
        ['tone-mapping', 'bt.2446a'],
        ['hdr-compute-peak', 'yes'],
    ]
    :
    [
        ['target-colorspace-hint', 'yes'],
        ['target-prim', 'auto'],
        ['target-trc', 'auto'],
        ['tone-mapping', 'auto'],
        ['hdr-compute-peak', 'auto'],
    ];

module.exports = { MODES, loadHdrMode, saveHdrMode, mpvHdrProps };
