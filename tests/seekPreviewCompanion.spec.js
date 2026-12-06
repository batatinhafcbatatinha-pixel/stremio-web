// Seek preview frames: when the companion service address is set but nothing
// answers there (a PC firewall drops the request), the frame must still come
// from the streaming server, quickly, instead of waiting forever.

const { fetchThumbnail, resetCompanionThumbs } = require('../src/routes/Player/ControlBar/SeekBar/fetchThumbnail');

const SERVER_FRAME = 'http://127.0.0.1:11480/abc/0/thumb.jpg?at=410';
const COMPANION = 'http://192.168.15.2:7861';

describe('seek preview with an unreachable companion service', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        resetCompanionThumbs();
        global.URL.createObjectURL = jest.fn(() => 'blob:frame');
        global.URL.revokeObjectURL = jest.fn();
        global.Image = class {
            set src(_) { this.naturalWidth = 0; setTimeout(() => this.onload(), 0); }
        };
        global.fetch = jest.fn((url, { signal } = {}) => {
            if (url.startsWith(COMPANION)) {
                // Silent: only ends when aborted.
                return new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
            }
            return Promise.resolve({ ok: true, blob: () => Promise.resolve({ size: 1000, type: 'image/jpeg' }) });
        });
    });

    afterEach(() => jest.useRealTimers());

    it('falls back to the streaming server after a short wait', async () => {
        const result = fetchThumbnail(SERVER_FRAME, new AbortController().signal, COMPANION);
        await jest.advanceTimersByTimeAsync(3000);
        await expect(result).resolves.toBe('blob:frame');
        expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([expect.stringContaining(COMPANION), SERVER_FRAME]);
    });

    it('then skips the companion service for the next frames', async () => {
        const first = fetchThumbnail(SERVER_FRAME, new AbortController().signal, COMPANION);
        await jest.advanceTimersByTimeAsync(3000);
        await first;
        global.fetch.mockClear();
        const second = fetchThumbnail(SERVER_FRAME, new AbortController().signal, COMPANION);
        await jest.advanceTimersByTimeAsync(10);
        await expect(second).resolves.toBe('blob:frame');
        expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([SERVER_FRAME]);
    });

    it('still stops when the caller cancels', async () => {
        const controller = new AbortController();
        const result = fetchThumbnail(SERVER_FRAME, controller.signal, COMPANION);
        controller.abort();
        await expect(result).rejects.toThrow();
        // Cancelled before any request went out: nothing is downloaded.
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('stops a companion request that is already waiting', async () => {
        const controller = new AbortController();
        const result = fetchThumbnail(SERVER_FRAME, controller.signal, COMPANION);
        await jest.advanceTimersByTimeAsync(100);
        expect(global.fetch).toHaveBeenCalledTimes(1);
        controller.abort();
        await expect(result).rejects.toThrow();
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });
});
