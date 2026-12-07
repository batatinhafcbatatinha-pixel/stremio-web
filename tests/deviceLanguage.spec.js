// Copyright (C) 2017-2026 Smart code 203358507

const { interfaceCodeFor, languageToApply } = require('../src/common/deviceLanguage');

const memory = () => {
    const store = new Map();
    return { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
};

describe('device language on first run', () => {
    it('maps device languages to the interface codes', () => {
        expect(interfaceCodeFor('pt-BR')).toBe('pt-BR');
        expect(interfaceCodeFor('es')).toMatch(/^es/);
        expect(interfaceCodeFor('xx-YY')).toBe(null);
    });

    it('switches once from the default English, never over a chosen language', () => {
        const storage = memory();
        expect(languageToApply('eng', 'pt-BR', storage)).toBe('pt-BR');
        expect(languageToApply('eng', 'pt-BR', storage)).toBe(null);
        expect(languageToApply('fr-FR', 'pt-BR', memory())).toBe(null);
        expect(languageToApply('eng', 'en-US', memory())).toBe(null);
    });
});
