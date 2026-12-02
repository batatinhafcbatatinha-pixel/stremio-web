// The shell (Windows and Android apps) plays with mpv, which handles HLS with
// several audio tracks, MKV, HEVC... The streaming server's HLS converter
// (patched in patches/) must not be used for it: it only adds delay.

const EventEmitter = require('eventemitter3');

function fakeVideo(name, dispatched) {
    function Video() {
        const events = new EventEmitter();
        this.on = (event, fn) => events.on(event, fn);
        this.dispatch = (action) => dispatched.push(action);
        this.destroy = () => {};
    }
    Video.canPlayStream = () => Promise.resolve(false);
    Video.manifest = { name, external: false, props: [], commands: ['load', 'unload', 'destroy'], events: ['propValue', 'propChanged', 'error'] };
    return Video;
}

async function loadWith(name) {
    const withStreamingServer = require('@stremio/stremio-video/src/withStreamingServer');
    const dispatched = [];
    const Video = withStreamingServer(fakeVideo(name, dispatched));
    const video = new Video({});
    video.dispatch({
        type: 'command',
        commandName: 'load',
        commandArgs: {
            stream: { url: 'http://192.168.0.10:8008/yt/abcdefghijk/hls.m3u8' },
            streamingServerURL: 'http://127.0.0.1:11470/',
        },
    });
    for (let i = 0; i < 20 && !dispatched.some((a) => a.commandName === 'load'); i++) {
        await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return dispatched.find((a) => a.commandName === 'load');
}

describe('streams in the shell', () => {
    beforeEach(() => {
        global.window = global;
        // What a browser reports: H.264 + AAC in MP4 (mediaCapabilities runs on require).
        global.document = { createElement: () => ({ canPlayType: (type) => /avc1|mp4a|mp4/.test(type) ? 'probably' : '' }) };
        Object.defineProperty(global, 'navigator', { value: { userAgent: 'jest' }, configurable: true });
        // A probe that would make a browser player transcode: two audio tracks.
        global.fetch = jest.fn(() => Promise.resolve({
            ok: true,
            json: () => Promise.resolve({
                format: { name: 'hls' },
                streams: [
                    { track: 'video', codec: 'h264' },
                    { track: 'audio', codec: 'aac', channels: 2 },
                    { track: 'audio', codec: 'aac', channels: 2 },
                ],
            }),
        }));
    });

    it('go straight to mpv, without the HLS converter', async () => {
        const load = await loadWith('ShellVideoWithHTMLSubtitles');
        expect(load.commandArgs.stream.url).toBe('http://192.168.0.10:8008/yt/abcdefghijk/hls.m3u8');
        const urls = global.fetch.mock.calls.map(([url]) => String(url));
        expect(urls.filter((url) => url.includes('/hlsv2/'))).toEqual([]);
    });

    it('still go through the converter in the browser player', async () => {
        const load = await loadWith('HTMLVideoWithHTMLSubtitles');
        expect(load.commandArgs.stream.url).toContain('/hlsv2/');
    });
});
