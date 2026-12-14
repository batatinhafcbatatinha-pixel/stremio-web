const { channelHref, firstPlayable, playableStreams, retuneHref, tuneStreams } = require('../src/routes/Player/channelSwitch');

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

    it('lists every playable stream, for the fallback queue', () => {
        const groups = [{ content: { type: 'Ready', content: [
            { name: '📺 Agora', url: 'http://x/a.m3u8', deepLinks: { player: '#/player/a' } },
            { externalUrl: 'https://site', deepLinks: { player: '#/player/x' } },
            { name: '▸ 17:05', url: 'http://x/b.mp4', deepLinks: { player: '#/player/b' } },
        ] } }];
        expect(playableStreams(groups).map((s) => s.deepLinks.player)).toEqual(['#/player/a', '#/player/b']);
    });

    it('tunes in to the same channel again', () => {
        expect(retuneHref('tv', 'tv2008:6')).toBe('#/detail/tv/tv2008%3A6/tv2008%3A6?autoplay=1');
        expect(retuneHref('tv', null)).toBe(null);
        expect(retuneHref('tv', 'c', '#/player/a')).toBe('#/detail/tv/c/c?autoplay=1&skip=%23%2Fplayer%2Fa');
    });

    it('skips the programme that just ended, unless it is the only one', () => {
        const groups = [{ content: { type: 'Ready', content: [
            { url: 'a', deepLinks: { player: '#/player/a' } },
            { url: 'b', deepLinks: { player: '#/player/b' } },
        ] } }];
        expect(tuneStreams(groups, '#/player/a').map((s) => s.url)).toEqual(['b']);
        expect(tuneStreams(groups, null).map((s) => s.url)).toEqual(['a', 'b']);
        expect(tuneStreams([groups[0]].map((g) => ({ content: { ...g.content, content: [g.content.content[0]] } })), '#/player/a').map((s) => s.url)).toEqual(['a']);
    });
});
