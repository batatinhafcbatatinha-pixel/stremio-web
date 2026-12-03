// Frame by frame in the shell (Windows and Android apps): mpv steps one decoded
// frame itself, so the player must advertise the command through its wrappers.

describe('shell frame step', () => {
    beforeAll(() => {
        global.window = global;
        global.document = { createElement: () => ({ canPlayType: () => '' }) };
        Object.defineProperty(global, 'navigator', { value: { userAgent: 'jest' }, configurable: true });
    });

    it('is a command of the wrapped shell player', () => {
        const ShellVideo = require('@stremio/stremio-video/src/ShellVideo');
        const withHTMLSubtitles = require('@stremio/stremio-video/src/withHTMLSubtitles');
        const withStreamingServer = require('@stremio/stremio-video/src/withStreamingServer');
        const Video = withStreamingServer(withHTMLSubtitles(ShellVideo));
        expect(Video.manifest.commands).toContain('frameStep');
        expect(withStreamingServer(withHTMLSubtitles(require('@stremio/stremio-video/src/HTMLVideo'))).manifest.commands).not.toContain('frameStep');
    });
});
