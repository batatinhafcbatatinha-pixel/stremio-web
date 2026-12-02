// Copyright (C) 2017-2026 Smart code 203358507

// Local companion service (stremio-subgen): AI subtitles and media analysis.
// It runs on the same PC as the streaming server by default (port 7861),
// so the TV reaches it over the LAN like the streaming server.

const SERVICE_URL_KEY = 'subgen.url';
const SERVICE_PORT = 7861;

const companionServiceUrl = (streamingServerUrl) => {
    try {
        const configured = window.localStorage.getItem(SERVICE_URL_KEY);
        if (configured) {
            return configured.replace(/\/+$/, '');
        }
    } catch {
        // localStorage unavailable
    }
    if (typeof streamingServerUrl !== 'string') {
        return null;
    }
    try {
        const url = new URL(streamingServerUrl);
        return `http://${url.hostname}:${SERVICE_PORT}`;
    } catch {
        return null;
    }
};

module.exports = { companionServiceUrl };
