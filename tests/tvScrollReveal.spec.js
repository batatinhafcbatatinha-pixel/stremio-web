// Copyright (C) 2017-2026 Smart code 203358507

const { canScroll } = require('../src/common/tvScrollReveal');

describe('TV: scrolling what the arrows cannot reach', () => {
    it('knows when an area still has room that way', () => {
        expect(canScroll({ scrollTop: 0, clientHeight: 500, scrollHeight: 1200 }, 'down')).toBe(true);
        expect(canScroll({ scrollTop: 700, clientHeight: 500, scrollHeight: 1200 }, 'down')).toBe(false);
        expect(canScroll({ scrollTop: 0, clientHeight: 500, scrollHeight: 1200 }, 'up')).toBe(false);
        expect(canScroll({ scrollTop: 40, clientHeight: 500, scrollHeight: 1200 }, 'up')).toBe(true);
    });
});
