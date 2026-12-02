const { voiceState, searchHash, registerVoice } = require('../src/common/tvVoice');
const { injectWebapis } = require('../scripts/build-tizen');

describe('tizen', () => {
    it('loads the Samsung APIs once', () => {
        const html = injectWebapis('<html><head><title>x</title></head></html>');
        expect(html).toContain('<head>\n    <script src="$WEBAPIS/webapis/webapis.js"></script>');
        expect(injectWebapis(html)).toBe(html);
    });

    it('maps voice to screens and searches', () => {
        expect(voiceState('#/player/abc')).toBe('Player');
        expect(voiceState('#/search?search=x')).toBe('List');
        expect(voiceState('#/')).toBe('None');
        expect(searchHash(' Interstellar ')).toBe('#/search?search=Interstellar');
        expect(searchHash('')).toBeNull();
    });

    it('registers callbacks where the TV has the API', () => {
        expect(registerVoice({ webapis: {} })).toBe(false);
        let callbacks = null;
        const win = {
            location: { hash: '#/' },
            document: { activeElement: null, body: { dispatchEvent: () => true } },
            webapis: { voiceinteraction: { setCallback: (value) => { callbacks = value; }, listen: () => null, getDataFromSearchTerm: (term) => term.utterance } },
        };
        expect(registerVoice(win)).toBe(true);
        expect(callbacks.onsearch({ utterance: 'Breaking Bad' })).toBe(true);
        expect(win.location.hash).toBe('#/search?search=Breaking%20Bad');
        expect(callbacks.onupdatestate()).toBe('List');
    });
});
