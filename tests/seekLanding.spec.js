// The video starts at the scene shown, not at the exact time under the pointer.

const landingTime = require('../src/routes/Player/ControlBar/SeekBar/landingTime');
const { fetchThumbnail, frameTime, resetCompanionThumbs } = require('../src/routes/Player/ControlBar/SeekBar/fetchThumbnail');

describe('where a seek lands', () => {
    it('goes to the moment of the picture', () => {
        expect(landingTime(60000, 57200, 10000)).toBe(57200);
        expect(landingTime(60000, 57200, 90000)).toBe(57200);
    });

    it('goes to the time asked without a picture', () => {
        expect(landingTime(60000, null, 10000)).toBe(60000);
        expect(landingTime(60000, undefined, 10000)).toBe(60000);
    });

    it('never goes back when stepping ahead', () => {
        expect(landingTime(60000, 57200, 58000)).toBe(60000);
    });
});

describe('the moment of a frame', () => {
    const FRAME = 'http://127.0.0.1:11480/abc/0/thumb.jpg?at=411&preview=384';
    const COMPANION = 'http://127.0.0.1:7861';
    let count = 0;
    const answer = (time) => {
        global.fetch = jest.fn(() => Promise.resolve({
            ok: true,
            headers: { get: (name) => name === 'X-Frame-Time' ? time : null },
            blob: () => Promise.resolve({ size: 1000, type: 'image/jpeg' }),
        }));
    };

    beforeEach(() => {
        resetCompanionThumbs();
        global.URL.createObjectURL = jest.fn(() => `blob:${count++}`);
        global.URL.revokeObjectURL = jest.fn();
        global.Image = class {
            set src(_) { this.naturalWidth = 0; setTimeout(() => this.onload(), 0); }
        };
    });

    it('is the one the server says, always asked without the companion service', async () => {
        answer('408320');
        for (let i = 0; i < 2; i++) {
            expect(frameTime(await fetchThumbnail(FRAME, undefined, COMPANION))).toBe(408320);
        }
        expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([FRAME, FRAME]);
    });

    it('is the time asked when the server says none, then through the companion', async () => {
        answer(null);
        expect(frameTime(await fetchThumbnail(FRAME, undefined, COMPANION))).toBe(411000);
        expect(frameTime(await fetchThumbnail(FRAME, undefined, COMPANION))).toBe(411000);
        expect(global.fetch.mock.calls[1][0]).toContain(COMPANION);
    });
});
