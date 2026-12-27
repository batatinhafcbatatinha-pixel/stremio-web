const { audioLanguages } = require('../src/common/sourceIntelligence/audioLanguages');
const { originalLanguage } = require('../src/common/sourceIntelligence/originalLanguage');

// As Torrentio wrote them for Jumanji, Dune and Breaking Bad.
const stream = (title, name = 'Torrentio\n1080p') => ({ name, title, infoHash: 'a'.repeat(40) });
const heard = (title, original = 'en') => audioLanguages(stream(title), original);

describe('languages a source is heard in', () => {
    it('reads the flags of the audio', () => {
        expect(heard('Jumanji FRENCH DVDRIP 1996\n👤 33 💾 696.49 MB ⚙️ Torrent9\n🇫🇷')).toEqual(['fr']);
        expect(heard('Jumanji (1995) BDrip 720p Dublado dat2014\n👤 4 💾 869.1 MB ⚙️ BluDV\n🇬🇧 / 🇵🇹')).toEqual(['pt-BR', 'en']);
        expect(heard('Jumanji (BDrip 1080p ENG-ITA-GER-SPA ) MultiSub x264\n👤 5\nMulti Subs / 🇬🇧 / 🇮🇹 / 🇪🇸 / 🇩🇪')).toEqual(['en', 'it', 'es', 'de']);
        expect(heard('Filme 2020 PT-PT 1080p\n👤 5\n🇵🇹')).toEqual(['pt-PT']);
        expect(heard('Film [2021] BDRip\n👤 5\n🇷🇺 / 🇧🇬')).toEqual(['ru', 'BG']);
    });

    it('takes many flags for subtitles, and a release that says nothing for the original', () => {
        const many = 'Jumanji (1995) (1080p BluRay x265) [WeSLeY]\n👤 10\n🇬🇧 / 🇯🇵 / 🇷🇺 / 🇮🇹 / 🇵🇹 / 🇪🇸 / 🇰🇷';
        expect(heard(many)).toEqual(['en']);
        expect(heard('Dune.2021.1080p.BluRay.x264-GRP\n👤 5')).toEqual(['en']);
        expect(heard('Parasite.2019.1080p.BluRay.x264-GRP\n👤 5', 'ko')).toEqual(['ko']);
        expect(heard('Dune.2021.1080p.BluRay.x264-GRP\n👤 5', null)).toEqual([]);
        expect(heard('Дюна / Dune [2021 WEB-DLRip]\n👤 66')).toEqual(['ru']);
        expect(heard('Дюна [2021 WEB-DLRip]\n👤 66', null)).toEqual(['ru']);
    });

    it('adds the original to a dual', () => {
        expect(heard('Jumanji.1995.1080P-Dual-Lat\n👤 3 ⚙️ Cinecalidad\nDual Audio / 🇲🇽')).toEqual(['en', 'es-MX']);
        expect(heard('Dune.2021.MULTi.1080p.BluRay\n👤 120\nMulti Audio / 🇫🇷')).toEqual(['en', 'fr']);
        expect(heard('Filme.2020.Dublado.Dual.Áudio.1080p\n👤 3')).toEqual(['pt-BR', 'en']);
    });

    it('does not take subtitles for audio', () => {
        expect(heard('Filme 2020 1080p Legendado\n👤 3\n🇧🇷')).toEqual(['en']);
        expect(heard('Film 2020 1080p Sub ITA ENG')).toEqual(['en']);
        expect(audioLanguages({ name: 'WatchHub', externalUrl: 'https://x' }, 'en')).toEqual([]);
    });

    it('asks Wikidata for the original language once, then for the country', async () => {
        const claim = (id) => ({ mainsnak: { datavalue: { value: { id } } } });
        const request = jest.fn((url) => Promise.resolve({ ok: true, json: () => Promise.resolve(
            /list=search/.test(url) ? { query: { search: [{ title: 'Q1079' }] } } : /P364/.test(url) ? { claims: {} } : { claims: { P495: [claim('Q30')] } }) }));
        expect(await originalLanguage('tt0903747', request)).toBe('en');
        expect(await originalLanguage('tt0903747', request)).toBe('en');
        expect(request).toHaveBeenCalledTimes(3);
        expect(await originalLanguage('kitsu:1', request)).toBe(null);
    });
});
