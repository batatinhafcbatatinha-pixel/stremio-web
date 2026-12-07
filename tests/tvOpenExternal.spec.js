// Copyright (C) 2017-2026 Smart code 203358507

describe('TV: opening a website', () => {
    let opened;
    beforeEach(() => {
        jest.resetModules();
        opened = [];
        global.document = { documentElement: { lang: 'pt-BR' }, body: { appendChild: () => undefined }, createElement: () => ({ setAttribute: () => undefined, style: {}, remove: () => undefined }) };
        global.navigator = { language: 'pt-BR' };
        global.window = {
            tizen: {
                application: { launchAppControl: (control) => opened.push(control.uri) },
                ApplicationControl: function (operation, uri) { this.uri = uri; },
            },
        };
    });

    it('asks first and opens only on a second OK on the same link', () => {
        const tvOpenExternal = require('../src/common/Platform/tvOpenExternal').default;
        tvOpenExternal('https://www.imdb.com/title/tt1');
        expect(opened).toEqual([]);
        tvOpenExternal('https://example.com');
        expect(opened).toEqual([]);
        tvOpenExternal('https://example.com');
        expect(opened).toEqual(['https://example.com']);
    });
});
