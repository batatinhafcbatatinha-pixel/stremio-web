// Remote / Android Back outside the player goes back unless a dialog is open.

const isModalOpen = require('../src/common/isModalOpen');

const page = (...childCounts) => ({
    querySelectorAll: (selector) => selector === '.modals-container' ?
        childCounts.map((childElementCount) => ({ childElementCount }))
        :
        [],
});

describe('isModalOpen', () => {
    it('is false when every modals container is empty (each route has one)', () => {
        expect(isModalOpen(page(0, 0))).toBe(false);
    });

    it('is true when a dialog is rendered in any container', () => {
        expect(isModalOpen(page(0, 1))).toBe(true);
    });

    it('is false on a page without containers', () => {
        expect(isModalOpen(page())).toBe(false);
    });
});
