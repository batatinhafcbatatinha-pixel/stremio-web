// Copyright (C) 2017-2026 Smart code 203358507

// Language choices remembered per series (the core remembers them per
// episode only): { [seriesId]: { subtitles: lang | 'off', audio: lang } }.

const STORAGE_KEY = 'prefs.series';

const load = () => {
    try {
        const value = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '{}');
        return value !== null && typeof value === 'object' ? value : {};
    } catch {
        return {};
    }
};

const seriesIdOf = (player) => {
    const path = player && player.selected && player.selected.metaRequest ? player.selected.metaRequest.path : null;
    return path && path.type === 'series' && typeof path.id === 'string' ? path.id : null;
};

const getSeriesPreferences = (seriesId) => (seriesId ? load()[seriesId] ?? {} : {});

const setSeriesPreference = (seriesId, key, value) => {
    if (!seriesId) return;
    const all = load();
    all[seriesId] = { ...(all[seriesId] ?? {}), [key]: value };
    try {
        globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {
        // storage unavailable
    }
};

module.exports = { seriesIdOf, getSeriesPreferences, setSeriesPreference };
