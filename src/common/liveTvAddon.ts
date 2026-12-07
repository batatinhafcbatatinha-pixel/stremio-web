// Copyright (C) 2017-2026 Smart code 203358507

// The fork's live TV addon (stremio-livetv: official free channels and their
// TV guide) is the default source of live TV: when it runs on the PC of the
// streaming server (port 7862, next to the companion service on 7861), the
// app installs it once. Removing it afterwards is respected.

export const LIVE_TV_ADDON_ID = 'community.livetv.official';
const ADDON_PORT = 7862;
const URL_KEY = 'livetv.url';
const OFFERED_KEY = 'livetv.autoInstalled';

const storage = (): Storage | null => {
    try {
        return typeof window !== 'undefined' ? window.localStorage : null;
    } catch {
        return null;
    }
};

// The addon's manifest URL: set by hand (localStorage `livetv.url`) or on the
// streaming server's PC.
export const liveTvAddonUrl = (streamingServerUrl: string | null): string | null => {
    const configured = storage()?.getItem(URL_KEY);
    if (configured) {
        return /\/manifest\.json$/.test(configured) ? configured : `${configured.replace(/\/+$/, '')}/manifest.json`;
    }
    if (typeof streamingServerUrl !== 'string') return null;
    try {
        return `http://${new URL(streamingServerUrl).hostname}:${ADDON_PORT}/manifest.json`;
    } catch {
        return null;
    }
};

type Addon = { transportUrl: string, manifest: { id: string } };

// Install only once per address, and never over an installed copy.
export const shouldOfferLiveTv = (url: string | null, addons: Addon[]): boolean => {
    if (url === null) return false;
    if (addons.some((addon) => addon.manifest?.id === LIVE_TV_ADDON_ID)) return false;
    const offered = storage()?.getItem(OFFERED_KEY);
    return offered !== url;
};

export const markLiveTvOffered = (url: string) => {
    try {
        storage()?.setItem(OFFERED_KEY, url);
    } catch {
        // storage full or unavailable: it is tried again next time
    }
};

// The manifest, if the addon answers quickly and is the right one.
export const fetchLiveTvManifest = async (url: string, timeoutMs = 4000): Promise<{ id: string } | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) return null;
        const manifest = await response.json();
        return manifest?.id === LIVE_TV_ADDON_ID ? manifest : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
};
