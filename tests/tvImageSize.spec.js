const { sized } = require('../src/common/tvImageSize');

describe('tv image size', () => {
    it('asks TMDB for the size the TV draws', () => {
        expect(sized('https://image.tmdb.org/t/p/w500/a.jpg', 'poster', true)).toBe('https://image.tmdb.org/t/p/w342/a.jpg');
        expect(sized('https://image.tmdb.org/t/p/original/b.jpg', 'background', true)).toBe('https://image.tmdb.org/t/p/w1280/b.jpg');
    });

    it('keeps smaller sizes, other hosts and non-TV devices', () => {
        expect(sized('https://image.tmdb.org/t/p/w185/a.jpg', 'poster', true)).toBe('https://image.tmdb.org/t/p/w185/a.jpg');
        expect(sized('https://images.metahub.space/poster/small/tt1/img', 'poster', true)).toBe('https://images.metahub.space/poster/small/tt1/img');
        expect(sized('https://image.tmdb.org/t/p/w500/a.jpg', 'poster', false)).toBe('https://image.tmdb.org/t/p/w500/a.jpg');
        expect(sized(null, 'poster', true)).toBe(null);
    });
});
