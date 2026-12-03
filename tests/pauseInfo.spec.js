// Copyright (C) 2017-2026 Smart code 203358507

const { pauseInfo, decodeEntities } = require('../src/routes/Player/PauseInfo/pauseInfoModel');

const links = [
    { category: 'imdb', name: '8.8', url: 'https://imdb.com/title/tt1375666' },
    { category: 'Genres', name: 'Sci-Fi', url: 'stremio:///discover' },
    { category: 'Genres', name: 'Thriller', url: 'stremio:///discover' },
    { category: 'Directors', name: 'Christopher Nolan', url: 'stremio:///search' },
    { category: 'Cast', name: 'Leonardo DiCaprio', url: 'stremio:///search' },
    { category: 'Writers', name: 'Christopher Nolan', url: 'stremio:///search' },
];

describe('pauseInfo', () => {
    it('describes a movie from its links', () => {
        const info = pauseInfo({ name: 'Inception', releaseInfo: '2010', runtime: '148 min', description: 'Dreams.', links, videos: [] }, 'tt1375666');
        expect(info.name).toBe('Inception');
        expect(info.episode).toBeNull();
        expect(info.facts).toEqual(['2010', '148 min', 'IMDb 8.8']);
        expect(info.genres).toEqual(['Sci-Fi', 'Thriller']);
        expect(info.directors).toEqual(['Christopher Nolan']);
        expect(info.cast).toEqual(['Leonardo DiCaprio']);
        expect(info.description).toBe('Dreams.');
    });

    it('prefers the playing episode and its overview', () => {
        const meta = {
            name: 'Show',
            description: 'Series synopsis.',
            links: [],
            videos: [
                { id: 'tt1:1:1', title: 'Pilot', season: 1, episode: 1, overview: 'First.' },
                { id: 'tt1:1:2', title: 'Second', season: 1, episode: 2, overview: '' },
            ],
        };
        expect(pauseInfo(meta, 'tt1:1:1').episode).toEqual({ season: 1, episode: 1, title: 'Pilot' });
        expect(pauseInfo(meta, 'tt1:1:1').description).toBe('First.');
        expect(pauseInfo(meta, 'tt1:1:2').description).toBe('Series synopsis.');
    });

    it('ignores specials and missing metadata', () => {
        const meta = { name: 'Show', links: [], videos: [{ id: 'x', title: 'Special', season: 0, episode: 1 }] };
        expect(pauseInfo(meta, 'x').episode).toBeNull();
        expect(pauseInfo(null, 'x')).toBeNull();
        expect(pauseInfo({ name: 'A', links: [{ category: 'imdb', name: '0' }] }, null).facts).toEqual([]);
    });

    it('decodes HTML entities in names and text', () => {
        expect(decodeEntities('Judith O&apos;Dea &amp; Co &#233; &#x41;')).toBe("Judith O'Dea & Co é A");
        expect(decodeEntities('&unknown; &#0;')).toBe('&unknown; &#0;');
        const info = pauseInfo({ name: 'A &amp; B', links: [{ category: 'Cast', name: 'Judith O&apos;Dea' }] }, null);
        expect(info.name).toBe('A & B');
        expect(info.cast).toEqual(["Judith O'Dea"]);
    });
});
