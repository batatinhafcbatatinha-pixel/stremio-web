// Copyright (C) 2017-2026 Smart code 203358507

// Filters applied on this device to the loaded catalog (addons do not
// offer them): release year, runtime and watched/library state.

const STORAGE_KEY = 'discover.filters';

const FILTERS = {
    year: ['any', '2020', '2010', '2000', 'older'],
    runtime: ['any', '30', '60', '120'],
    state: ['any', 'unwatched', 'inLibrary', 'notInLibrary'],
};

const DEFAULTS = { year: 'any', runtime: 'any', state: 'any' };

const parseYear = (releaseInfo) => {
    const match = /\b(18|19|20)\d{2}\b/.exec(typeof releaseInfo === 'string' ? releaseInfo : '');
    return match ? parseInt(match[0], 10) : null;
};

// "2h 28min", "148 min", "1h", "45m" → minutes.
const parseRuntime = (runtime) => {
    if (typeof runtime !== 'string') return null;
    const hours = /(\d+)\s*h/i.exec(runtime);
    const minutes = /(\d+)\s*m/i.exec(runtime);
    if (!hours && !minutes) return null;
    return (hours ? parseInt(hours[1], 10) * 60 : 0) + (minutes ? parseInt(minutes[1], 10) : 0);
};

const matches = (item, filters) => {
    if (filters.year !== 'any') {
        const year = parseYear(item.releaseInfo);
        if (year === null) return false;
        if (filters.year === 'older' ? year >= 2000 : year < parseInt(filters.year, 10)) return false;
    }
    if (filters.runtime !== 'any') {
        const minutes = parseRuntime(item.runtime);
        if (minutes === null || minutes > parseInt(filters.runtime, 10)) return false;
    }
    if (filters.state === 'unwatched' && item.watched) return false;
    if (filters.state === 'inLibrary' && !item.inLibrary) return false;
    if (filters.state === 'notInLibrary' && item.inLibrary) return false;
    return true;
};

// Items that pass, with their index in the catalog.
const applyFilters = (items, filters) => (Array.isArray(items) ? items : [])
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => matches(item, filters));

const isActive = (filters) => Object.keys(DEFAULTS).some((key) => filters[key] !== DEFAULTS[key]);

const loadFilters = () => {
    try {
        const stored = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '{}');
        return Object.fromEntries(Object.entries(DEFAULTS).map(([key, value]) => [key, FILTERS[key].includes(stored?.[key]) ? stored[key] : value]));
    } catch {
        return { ...DEFAULTS };
    }
};

const saveFilters = (filters) => {
    try {
        globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
        // storage unavailable
    }
};

module.exports = { FILTERS, DEFAULTS, parseYear, parseRuntime, applyFilters, isActive, loadFilters, saveFilters };
