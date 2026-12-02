const { chooseInitial } = require('../src/common/tvFocus');

const rect = (left, top, width = 100, height = 100) => ({ left, top, width, height, right: left + width, bottom: top + height });
const viewport = { width: 1920, height: 1080 };

describe('tv initial focus', () => {
    it('takes the top-left content item, not the nav bars', () => {
        const candidates = [
            { element: 'nav', rect: rect(0, 0), inNav: true },
            { element: 'b', rect: rect(400, 110) },
            { element: 'a', rect: rect(120, 100) },
            { element: 'below', rect: rect(0, 2000) },
        ];
        expect(chooseInitial(candidates, viewport)).toBe('a');
    });

    it('prefers a marked control, and avoids text fields', () => {
        expect(chooseInitial([{ element: 'a', rect: rect(0, 100) }, { element: 'play', rect: rect(0, 800), preferred: true }], viewport)).toBe('play');
        expect(chooseInitial([{ element: 'search', rect: rect(0, 100), textInput: true }, { element: 'card', rect: rect(0, 300) }], viewport)).toBe('card');
        expect(chooseInitial([{ element: 'search', rect: rect(0, 100), textInput: true }], viewport)).toBe('search');
        expect(chooseInitial([], viewport)).toBeNull();
        expect(chooseInitial([{ element: 'see-all', rect: rect(1700, 80, 90, 30) }, { element: 'card', rect: rect(120, 130, 180, 260) }], viewport)).toBe('card');
    });
});
