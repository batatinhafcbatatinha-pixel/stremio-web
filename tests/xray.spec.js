// Copyright (C) 2017-2026 Smart code 203358507

const { parseCues, namedInScene, nameWords } = require('../src/common/xray/scene');
const { loadCast } = require('../src/common/xray/cast');

const SRT = `1
00:00:10,000 --> 00:00:12,000
Walt, we need to talk.

2
00:01:30,500 --> 00:01:33,000
<i>Jesse!</i> Get in the car.

3
00:05:00,000 --> 00:05:02,000
The white paint is drying.

4
00:09:00,000 --> 00:09:02,000
Skyler is home.
`;

describe('X-Ray', () => {
    it('reads SRT and VTT cues without tags', () => {
        const cues = parseCues(SRT);
        expect(cues).toHaveLength(4);
        expect(cues[1]).toEqual({ start: 90.5, end: 93, text: 'Jesse! Get in the car.' });
        const vtt = parseCues('WEBVTT\n\n00:01.000 --> 00:02.500\nHello\n');
        expect(vtt).toEqual([{ start: 1, end: 2.5, text: 'Hello' }]);
    });

    it('takes the name words of a character, not titles or common words', () => {
        expect(nameWords('Walter "Walt" White')).toEqual(['Walter', 'Walt', 'White']);
        expect(nameWords('Mr. Self')).toEqual([]);
        expect(nameWords('Agent Hank Schrader')).toEqual(['Hank', 'Schrader']);
    });

    it('finds who the last minutes of dialogue named, most recent first', () => {
        const cues = parseCues(SRT);
        const characters = ['Walter "Walt" White', 'Jesse Pinkman', 'Skyler White', null];
        expect(namedInScene(cues, 100, characters)).toEqual([1, 0]);
        // "white paint" in lower case is not Walter White
        expect(namedInScene(cues, 305, characters, 60)).toEqual([]);
        // nothing from the future: Skyler is named at 9:00
        expect(namedInScene(cues, 400, characters)).not.toContain(2);
        expect(namedInScene(cues, 541, characters, 60)).toEqual([2]);
    });

    it('gets the series cast and the guests of the episode from TVmaze', async () => {
        const replies = {
            'https://api.tvmaze.com/lookup/shows?imdb=tt0903747': { id: 169 },
            'https://api.tvmaze.com/shows/169/cast': [
                { person: { name: 'Bryan Cranston', image: { medium: 'http://img/b.jpg' } }, character: { name: 'Walter White' } },
            ],
            'https://api.tvmaze.com/shows/169/episodebynumber?season=1&number=3': { id: 9 },
            'https://api.tvmaze.com/episodes/9/guestcast': [
                { person: { name: 'Guest Person', image: null }, character: { name: 'Krazy-8', image: { medium: 'https://img/k.jpg' } } },
                { person: { name: 'Bryan Cranston' }, character: { name: 'Walter White' } },
            ],
        };
        global.fetch = jest.fn(async (url) => ({ ok: url in replies, json: async () => replies[url] }));
        const cast = await loadCast('series', 'tt0903747', 'tt0903747:1:3', []);
        expect(cast).toEqual([
            { actor: 'Bryan Cranston', character: 'Walter White', photo: 'https://img/b.jpg', guest: false },
            { actor: 'Guest Person', character: 'Krazy-8', photo: 'https://img/k.jpg', guest: true },
        ]);
        // cached: no second round of requests
        const calls = global.fetch.mock.calls.length;
        await loadCast('series', 'tt0903747', 'tt0903747:1:3', []);
        expect(global.fetch.mock.calls.length).toBe(calls);
    });

    it('orders a movie cast from Wikidata by Cinemeta billing', async () => {
        global.fetch = jest.fn(async () => ({
            ok: true,
            json: async () => ({ results: { bindings: [
                { actorLabel: { value: 'Minor Actor' }, roleLabel: { value: 'Q123' } },
                { actorLabel: { value: 'Star Actor' }, roleLabel: { value: 'Hero' }, image: { value: 'http://commons.wikimedia.org/wiki/Special:FilePath/Star.jpg' } },
            ] } }),
        }));
        const cast = await loadCast('movie', 'tt0000001', 'tt0000001', ['Star Actor']);
        expect(cast.map((member) => [member.actor, member.character])).toEqual([['Star Actor', 'Hero'], ['Minor Actor', null]]);
        expect(cast[0].photo).toBe('https://commons.wikimedia.org/wiki/Special:FilePath/Star.jpg?width=240');
    });
});
