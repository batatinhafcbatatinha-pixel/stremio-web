const { channelHref, firstPlayable } = require('../src/routes/Player/channelSwitch');

const links = [
    { name: 'Público', category: 'Genres', url: 'stremio:///discover/x' },
    { name: '◀ 91 · Samsung TV Plus', category: 'Canais', url: 'stremio:///detail/tv/livetv%3Asamsungtvplusbr/livetv%3Asamsungtvplusbr' },
    { name: '▶ 3 · Canal Gov', category: 'Canais', url: 'stremio:///detail/tv/livetv%3Acanalgov/livetv%3Acanalgov' },
];

describe('channel switch', () => {
    it('finds the neighbouring channel', () => {
        expect(channelHref(links, 'next')).toBe('#/detail/tv/livetv%3Acanalgov/livetv%3Acanalgov?autoplay=1');
        expect(channelHref(links, 'previous')).toBe('#/detail/tv/livetv%3Asamsungtvplusbr/livetv%3Asamsungtvplusbr?autoplay=1');
    });

    it('ignores other links', () => {
        expect(channelHref([links[0]], 'next')).toBe(null);
        expect(channelHref([{ ...links[2], url: 'https://example.com' }], 'next')).toBe(null);
        expect(channelHref(null, 'next')).toBe(null);
    });

    it('picks the first stream the player can open', () => {
        const groups = [
            { content: { type: 'Loading' } },
            { content: { type: 'Ready', content: [
                { externalUrl: 'https://pluto.tv', deepLinks: { player: '#/player/a' } },
                { ytId: 'abcdefghijk', deepLinks: { player: '#/player/b' } },
            ] } },
        ];
        expect(firstPlayable(groups).deepLinks.player).toBe('#/player/b');
        expect(firstPlayable([])).toBe(null);
    });
});
