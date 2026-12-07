// Copyright (C) 2017-2026 Smart code 203358507

// The app's language on a new device: the device's own (the TV in pt-BR
// opened the app in English). Only once and only over the default English, so a
// language the person picked is never changed.

const interfaceLanguages = require('./interfaceLanguages.json');

const DONE_KEY = 'ui.languageFromDevice';
const DEFAULTS = new Set(['eng', 'en-US', 'en']);

// The interface code (as Settings saves it) for a device language, or null.
const interfaceCodeFor = (deviceLanguage) => {
    if (typeof deviceLanguage !== 'string' || deviceLanguage.length === 0) return null;
    const lower = deviceLanguage.toLowerCase();
    const exact = interfaceLanguages.find(({ codes }) => codes.some((code) => code.toLowerCase() === lower));
    const base = lower.split('-')[0];
    const byBase = interfaceLanguages.find(({ codes }) => codes[0].toLowerCase().split('-')[0] === base);
    const found = exact ?? byBase;
    return found ? found.codes[0] : null;
};

// The language to switch to now, or null (and remembers it asked).
const languageToApply = (current, deviceLanguage, storage = globalThis.localStorage) => {
    try {
        if (storage.getItem(DONE_KEY) === '1') return null;
        storage.setItem(DONE_KEY, '1');
    } catch {
        return null;
    }
    if (typeof current === 'string' && !DEFAULTS.has(current)) return null;
    const code = interfaceCodeFor(deviceLanguage);
    return code !== null && !code.toLowerCase().startsWith('en') ? code : null;
};

module.exports = { interfaceCodeFor, languageToApply };
