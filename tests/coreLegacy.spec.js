// The core for older TVs: "+reference-types" leaves the wasm's
// target_features section, so wasm-bindgen does not emit externref.
const { dropReferenceTypes } = require('../scripts/build-core-legacy');

const section = (id, body) => Buffer.concat([Buffer.from([id, body.length]), body]);
const custom = (name, payload) => section(0, Buffer.concat([Buffer.from([name.length]), Buffer.from(name), payload]));
const features = (list) => Buffer.concat([Buffer.from([list.length]), ...list.map((f) => Buffer.concat([Buffer.from(['+'.charCodeAt(0), f.length]), Buffer.from(f)]))]);
const HEADER = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);

describe('core for older TVs', () => {
    it('drops reference-types and keeps everything else', () => {
        const typeSection = section(1, Buffer.from([0x01, 0x60, 0x00, 0x00]));
        const wasm = Buffer.concat([HEADER, typeSection, custom('target_features', features(['bulk-memory', 'reference-types', 'multivalue']))]);
        const result = dropReferenceTypes(wasm);
        expect(result.changed).toBe(true);
        const expected = Buffer.concat([HEADER, typeSection, custom('target_features', features(['bulk-memory', 'multivalue']))]);
        expect(result.wasm.equals(expected)).toBe(true);
        expect(() => new WebAssembly.Module(result.wasm)).not.toThrow();
    });

    it('leaves a module without the feature as it was', () => {
        const wasm = Buffer.concat([HEADER, custom('target_features', features(['bulk-memory']))]);
        const result = dropReferenceTypes(wasm);
        expect(result.changed).toBe(false);
        expect(result.wasm.equals(wasm)).toBe(true);
    });
});
