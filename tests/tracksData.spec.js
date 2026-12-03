// TVs (LG, Samsung): the audio/subtitle track list comes from the streaming
// server in use, on the PC, not from 127.0.0.1 (the TV itself).
const getTracksData = require('@stremio/stremio-video/src/tracksData');

describe('track list on a TV', () => {
    beforeEach(() => {
        global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve([{ type: 'audio', lang: 'por' }, { type: 'text', lang: 'eng' }]) }));
    });

    it('asks the streaming server that is in use', async () => {
        const result = await new Promise((resolve) => getTracksData('http://pc:8008/v.m3u8', resolve, 'http://192.168.15.2:11470/'));
        expect(global.fetch).toHaveBeenCalledWith('http://192.168.15.2:11470/tracks/' + encodeURIComponent('http://pc:8008/v.m3u8'));
        expect(result.audio).toHaveLength(1);
        expect(result.subs).toHaveLength(1);
    });

    it('falls back to the local server', async () => {
        await new Promise((resolve) => getTracksData('x', resolve));
        expect(global.fetch).toHaveBeenCalledWith('http://127.0.0.1:11470/tracks/x');
    });
});
