// Copyright (C) 2017-2026 Smart code 203358507

// Addons that did not answer the last time the app asked them for something
// (disabledFetch.js tells). Nothing is asked just to find out; kept on this
// device, so the addons screen shows it the next time it opens.
const FAILING_KEY = 'addons.failing';

const listeners = new Set();
let saved = null;

const failingAddons = () => {
    if (saved === null) {
        try {
            const value = JSON.parse(window.localStorage.getItem(FAILING_KEY) || '[]');
            saved = Array.isArray(value) ? value.filter((url) => typeof url === 'string') : [];
        } catch (_error) {
            saved = [];
        }
    }
    return saved;
};

const onFailingAddons = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

const addonAnswered = ({ base, ok }) => {
    const transportUrl = `${base}manifest.json`;
    const failing = failingAddons();
    if (failing.includes(transportUrl) === !ok) return;
    saved = ok ? failing.filter((url) => url !== transportUrl) : failing.concat(transportUrl);
    try {
        window.localStorage.setItem(FAILING_KEY, JSON.stringify(saved));
    } catch (_error) {
        // storage unavailable
    }
    listeners.forEach((listener) => listener(saved));
};

module.exports = { failingAddons, onFailingAddons, addonAnswered };
