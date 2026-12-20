// The hook runs with a minimal stand-in for React (no DOM in these tests):
// refs persist and effects rerun when their dependencies change.
const mockSlots = [];
const mockHooks = { slot: 0 };
jest.mock('react', () => ({
    useRef: (initial) => {
        const index = mockHooks.slot++;
        if (!mockSlots[index]) mockSlots[index] = { current: initial };
        return mockSlots[index];
    },
    useEffect: (effect, deps) => {
        const index = mockHooks.slot++;
        const previous = mockSlots[index];
        if (previous && deps.every((dep, i) => Object.is(dep, previous.deps[i]))) return;
        if (previous && typeof previous.cleanup === 'function') previous.cleanup();
        mockSlots[index] = { deps, cleanup: effect() };
    },
}));
jest.mock('../src/routes/Player/subtitleSync/companionSpeech', () => ({ companionSpeech: jest.fn() }));
jest.mock('../src/routes/Player/subtitleSync/audioReference', () => ({ sampleSpeech: jest.fn() }));
jest.mock('../src/routes/Player/subtitleSync/auto', () => ({ evaluate: jest.fn() }));

const { companionSpeech } = require('../src/routes/Player/subtitleSync/companionSpeech');
const { sampleSpeech } = require('../src/routes/Player/subtitleSync/audioReference');
const { evaluate } = require('../src/routes/Player/subtitleSync/auto');
const useAutoSubtitles = require('../src/routes/Player/useAutoSubtitles');

// The web player loads the corrected text from a blob URL.
global.URL.createObjectURL = () => `blob:${Math.random()}`;
global.URL.revokeObjectURL = () => undefined;
global.Blob = global.Blob || class { constructor(parts) { this.parts = parts; } };

const stream = { infoHash: '6a24e260ee9c435854793bed122fde3f44444193', fileIdx: 0 };
const track = (id, lang, content) => ({ id, lang, label: lang, origin: 'Addon', content });

const render = ({ tracks, duration, onAdd, requestedLanguage }) => {
    mockHooks.slot = 0;
    useAutoSubtitles({ primary: 'por', secondary: 'eng', requestedLanguage, stream, serverUrl: 'http://pc:11470/', companionUrl: 'http://pc:7861', duration, tracks, addTracks: onAdd, active: true });
};
const unmount = () => {
    mockSlots.forEach((entry) => entry && typeof entry.cleanup === 'function' && entry.cleanup());
    mockSlots.length = 0;
};

// Lets the timers and the promises they start run, step by step.
const settle = async (ms) => {
    jest.advanceTimersByTime(ms);
    for (let i = 0; i < 40; i++) {
        jest.advanceTimersByTime(1);
        await Promise.resolve();
    }
};

describe('automatic subtitles', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        companionSpeech.mockReset();
        sampleSpeech.mockReset();
        evaluate.mockReset();
    });
    afterEach(() => {
        unmount();
        jest.useRealTimers();
    });

    it('aligns only matching subtitles in the primary language', async () => {
        companionSpeech.mockResolvedValue({ windows: [{ start: 0, speech: new Uint8Array(10) }], durationMs: 6000000 });
        evaluate.mockImplementation((text) => (text.startsWith('good') ? { score: text.length, content: `WEBVTT ${text}` } : null));
        const added = [];
        const tracks = [track('a', 'pob', 'good one'), track('b', 'pob', 'bad'), track('c', 'pob', 'good longer'), track('d', 'por', 'good'), track('e', 'eng', 'good one')];
        render({ tracks, duration: 6000000, onAdd: (batch) => added.push(...batch) });
        await settle(400);
        const synced = added.filter((item) => item.id.startsWith('AUTOSYNC_'));
        expect(synced.map((item) => item.id)).toEqual(['AUTOSYNC_c', 'AUTOSYNC_a']);
        expect(synced.every((item) => item.url.startsWith('blob:') && item.fallbackUrl === null)).toBe(true);
    });

    it('waits for a manual choice when both configured languages are missing', async () => {
        companionSpeech.mockResolvedValue({ windows: [{ start: 0, speech: new Uint8Array(10) }], durationMs: 6000000 });
        evaluate.mockImplementation((text) => ({ score: 1, content: 'WEBVTT ' + text }));
        const added = [];
        const props = { tracks: [track('a', 'fre', 'bonjour'), track('b', 'hrv', 'bok')], duration: 6000000, onAdd: (batch) => added.push(...batch) };
        render(props);
        await settle(500);
        expect(companionSpeech).not.toHaveBeenCalled();
        render({ ...props, requestedLanguage: 'hrv' });
        await settle(500);
        expect(added.filter((item) => item.id.startsWith('AUTOSYNC_')).map((item) => item.id)).toEqual(['AUTOSYNC_b']);
    });

    it('shows the subtitles as they are, marked, when speech cannot be sampled', async () => {
        companionSpeech.mockResolvedValue(null);
        sampleSpeech.mockRejectedValue(new Error('no ffmpeg'));
        const added = [];
        const tracks = [track('a', 'pob', 'x'), track('b', 'pob', 'y'), track('c', 'pob', 'z'), track('d', 'pob', 'w'), track('e', 'eng', 'v')];
        render({ tracks, duration: 6000000, onAdd: (batch) => added.push(...batch) });
        await settle(10);
        expect(added.map((item) => item.id)).toEqual(['UNVERIFIED_a', 'UNVERIFIED_b', 'UNVERIFIED_c', 'UNVERIFIED_e']);
        expect(added[0].label).toBe('pob · unverified');
        await settle(30000);
        await settle(30000);
        await settle(30000);
        expect(companionSpeech).toHaveBeenCalledTimes(3);
        expect(added).toHaveLength(4);
        expect(evaluate).not.toHaveBeenCalled();
    });

    it('shows them as they are at once, then the ones that fit', async () => {
        companionSpeech.mockResolvedValue({ windows: [{ start: 0, speech: new Uint8Array(10) }], durationMs: 6000000 });
        evaluate.mockImplementation((text) => (text.startsWith('good') ? { score: 1, content: `WEBVTT ${text}` } : null));
        const added = [];
        render({ tracks: [track('a', 'pob', 'good'), track('b', 'eng', 'bad')], duration: 6000000, onAdd: (batch) => added.push(...batch) });
        await settle(400);
        // Both shown as they are at once; the one that fits joins them in time.
        expect(added.map((item) => item.id)).toEqual(['UNVERIFIED_a', 'UNVERIFIED_b', 'AUTOSYNC_a']);
    });

    it('drops mirrors of one file and waits for the duration before deciding it is live', async () => {
        companionSpeech.mockResolvedValue({ windows: [{ start: 0, speech: new Uint8Array(10) }], durationMs: 6000000 });
        evaluate.mockImplementation(() => ({ score: 1, content: 'WEBVTT same' }));
        const added = [];
        const tracks = [track('a', 'eng', 'x'), track('b', 'eng', 'y')];
        render({ tracks, duration: 0, onAdd: (batch) => added.push(...batch) });
        await settle(10000);
        expect(added).toEqual([]);
        render({ tracks, duration: 6000000, onAdd: (batch) => added.push(...batch) });
        await settle(400);
        expect(added.filter((item) => item.id.startsWith('AUTOSYNC_')).map((item) => item.id)).toEqual(['AUTOSYNC_a']);
    });
});
