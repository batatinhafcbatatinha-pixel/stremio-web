// Copyright (C) 2017-2026 Smart code 203358507

// Samsung voice (Bixby / remote microphone) through
// webapis.voiceinteraction (TVs from 2021 on). "Search Interstellar" opens
// the search; play, pause, stop, forward, rewind, next and previous drive the
// player through the same keys as the remote. Older TVs type what was said
// into the focused text field, which the search field already handles.

// Voice command → remote key the app already understands.
const COMMAND_KEYS = {
    onplay: { key: 'MediaPlay', keyCode: 415 },
    onpause: { key: 'MediaPause', keyCode: 19 },
    onstop: { key: 'MediaStop', keyCode: 413 },
    onfastforward: { key: 'MediaFastForward', keyCode: 417 },
    onrewind: { key: 'MediaRewind', keyCode: 412 },
    onnext: { key: 'MediaTrackNext', keyCode: 10233 },
    onprevious: { key: 'MediaTrackPrevious', keyCode: 10232 },
};

// What the TV should know about the current screen.
const voiceState = (hash) => {
    if (/^#\/player\//.test(hash)) return 'Player';
    if (/^#\/(search|discover|library)/.test(hash)) return 'List';
    return 'None';
};

const searchHash = (term) => {
    const text = typeof term === 'string' ? term.trim() : '';
    return text.length > 0 ? `#/search?search=${encodeURIComponent(text)}` : null;
};

const pressKey = ({ key, keyCode }, doc = document) => {
    ['keydown', 'keyup'].forEach((type) => {
        const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
        Object.defineProperty(event, 'keyCode', { get: () => keyCode });
        Object.defineProperty(event, 'which', { get: () => keyCode });
        (doc.activeElement ?? doc.body).dispatchEvent(event);
    });
};

// Registers the callbacks; false where the API is missing (browser, older TV).
const registerVoice = (win = window) => {
    const voice = win.webapis?.voiceinteraction;
    if (!voice || typeof voice.setCallback !== 'function') return false;
    const callbacks = {
        onupdatestate: () => voiceState(win.location.hash),
        onsearch: (searchTerm) => {
            let text = searchTerm;
            try {
                text = voice.getDataFromSearchTerm(searchTerm, 'SEARCH_TERM_UTTERANCE') || searchTerm;
            } catch {
                // plain string on some firmware
            }
            const hash = searchHash(text);
            if (hash === null) return false;
            win.location.hash = hash;
            return true;
        },
    };
    Object.entries(COMMAND_KEYS).forEach(([name, key]) => {
        callbacks[name] = () => {
            pressKey(key, win.document);
            return true;
        };
    });
    try {
        voice.setCallback(callbacks);
        voice.listen();
        return true;
    } catch {
        return false;
    }
};

module.exports = { COMMAND_KEYS, voiceState, searchHash, registerVoice };
