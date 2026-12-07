// Copyright (C) 2017-2026 Smart code 203358507

const { homeBackStep } = require('../src/common/tvHomeBack');

describe('Back on the TV Home', () => {
    it('goes to the top first, then asks, then exits', () => {
        expect(homeBackStep({ scrolled: true, now: 10000, askedAt: 0 })).toBe('top');
        expect(homeBackStep({ scrolled: false, now: 10000, askedAt: 0 })).toBe('ask');
        expect(homeBackStep({ scrolled: false, now: 11000, askedAt: 10000 })).toBe('exit');
        expect(homeBackStep({ scrolled: false, now: 20000, askedAt: 10000 })).toBe('ask');
    });
});
