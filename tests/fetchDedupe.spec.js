const { installFetchDedupe } = require('../src/common/fetchDedupe');

const fakeScope = () => {
    const calls = [];
    const scope = {
        fetch: (url) => {
            calls.push(url);
            return Promise.resolve({ ok: true, body: url, clone() { return { ok: true, body: url }; } });
        },
    };
    installFetchDedupe(scope);
    return { scope, calls };
};

describe('fetch dedupe', () => {
    it('downloads the feed once', async () => {
        const { scope, calls } = fakeScope();
        const feed = 'https://cinemeta-catalogs.strem.io/feed.json';
        const [a, b] = await Promise.all([scope.fetch(feed), scope.fetch(feed)]);
        expect(calls).toEqual([feed]);
        expect(a.body).toBe(feed);
        expect(b.body).toBe(feed);
    });

    it('leaves other requests alone', async () => {
        const { scope, calls } = fakeScope();
        await scope.fetch('https://v3-cinemeta.strem.io/manifest.json');
        await scope.fetch('https://v3-cinemeta.strem.io/manifest.json');
        await scope.fetch('https://cinemeta-catalogs.strem.io/feed.json', { method: 'POST' });
        expect(calls.length).toBe(3);
    });
});
