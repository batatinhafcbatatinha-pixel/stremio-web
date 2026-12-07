// Copyright (C) 2017-2026 Smart code 203358507

jest.mock('stremio/core', () => ({ useCore: () => ({}) }), { virtual: true });
jest.mock('stremio/common/useModelState', () => () => ({ items: [] }), { virtual: true });
const { plausibleSuggestions } = require('../src/components/NavBar/HorizontalNavBar/SearchBar/useLocalSearch');

const item = (query) => ({ query, deepLinks: { search: '' } });

describe('search suggestions', () => {
    it('drops loose matches that miss a typed word', () => {
        const items = [item('Homemade'), item('Spider-Man')];
        expect(plausibleSuggestions(items, 'homem aranha')).toEqual([]);
    });

    it('keeps titles whose words start with what was typed', () => {
        const items = [item('Spider-Man: No Way Home'), item('Spirited Away')];
        expect(plausibleSuggestions(items, 'spider ho').map(({ query }) => query)).toEqual(['Spider-Man: No Way Home']);
        expect(plausibleSuggestions(items, '')).toBe(items);
    });
});
