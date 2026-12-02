// The Samsung player (TizenVideo, patched in patches/) has to report AVPlay
// errors that happen after playback started, so the app can show the error
// and move to the next source.

class FakeElement {
    constructor() {
        this.style = {};
        this.children = [];
    }
    appendChild(child) { this.children.push(child); return child; }
    removeChild() {}
    addEventListener() {}
    removeEventListener() {}
    setAttribute() {}
}

describe('TizenVideo AVPlay errors', () => {
    let listener;

    beforeEach(() => {
        listener = null;
        global.HTMLElement = FakeElement;
        global.document = { createElement: () => new FakeElement() };
        global.window = global;
        global.webapis = {
            avplay: new Proxy({
                setListener: (value) => { listener = value; },
                getState: () => 'PLAYING',
            }, { get: (target, key) => key in target ? target[key] : () => undefined }),
        };
        jest.resetModules();
    });

    afterEach(() => {
        delete global.HTMLElement;
        delete global.document;
        delete global.webapis;
        delete global.window;
    });

    it('emits a critical error when AVPlay fails mid playback', () => {
        const TizenVideo = require('@stremio/stremio-video/src/TizenVideo/TizenVideo');
        const video = new TizenVideo({ containerElement: new FakeElement() });
        const errors = [];
        video.on('error', (error) => errors.push(error));

        expect(typeof listener.onerror).toBe('function');
        listener.onerror('PLAYER_ERROR_CONNECTION_FAILED');

        expect(errors).toHaveLength(1);
        expect(errors[0].critical).toBe(true);
        expect(errors[0].error).toBe('PLAYER_ERROR_CONNECTION_FAILED');
    });
});
