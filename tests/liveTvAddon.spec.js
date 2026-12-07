// Copyright (C) 2017-2026 Smart code 203358507

const memory = new Map();
global.window = { localStorage: {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, String(value)),
    clear: () => memory.clear(),
} };

const { liveTvAddonUrl, shouldOfferLiveTv, markLiveTvOffered, LIVE_TV_ADDON_ID } = require('../src/common/liveTvAddon');

describe('live TV addon by default', () => {
    beforeEach(() => window.localStorage.clear());

    it('is looked for on the streaming server PC', () => {
        expect(liveTvAddonUrl('http://192.168.15.2:11470/')).toBe('http://192.168.15.2:7862/manifest.json');
        expect(liveTvAddonUrl(null)).toBe(null);
        window.localStorage.setItem('livetv.url', 'http://10.0.0.5:7000/');
        expect(liveTvAddonUrl(null)).toBe('http://10.0.0.5:7000/manifest.json');
    });

    it('installs once, never over an installed copy, and respects a removal', () => {
        const url = 'http://192.168.15.2:7862/manifest.json';
        expect(shouldOfferLiveTv(url, [])).toBe(true);
        expect(shouldOfferLiveTv(url, [{ transportUrl: 'http://other/manifest.json', manifest: { id: LIVE_TV_ADDON_ID } }])).toBe(false);
        markLiveTvOffered(url);
        expect(shouldOfferLiveTv(url, [])).toBe(false);
        expect(shouldOfferLiveTv('http://10.0.0.9:7862/manifest.json', [])).toBe(true);
        expect(shouldOfferLiveTv(null, [])).toBe(false);
    });
});
