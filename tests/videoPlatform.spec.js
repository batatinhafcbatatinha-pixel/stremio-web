// The TVs must get their own player (AVPlay, webOS media) from stremio-video.
const videoPlatform = require('../src/routes/Player/videoPlatform');

describe('video platform name', () => {
    it('uses the names stremio-video picks the TV players by', () => {
        expect(videoPlatform('tizen')).toBe('Tizen');
        expect(videoPlatform('webos')).toBe('webOS');
        expect(videoPlatform('windows')).toBe('windows');
    });
});
