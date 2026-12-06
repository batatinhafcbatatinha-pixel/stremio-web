// Copyright (C) 2017-2026 Smart code 203358507

const fs = require('fs');
const path = require('path');
const { parseHooks, evalRpn, passSource } = require('../src/common/anime4kWeb/mpvHooks');

const shader = (name) => fs.readFileSync(path.join(__dirname, '../src/common/anime4kWeb/shaders', `Anime4K_${name}.glsl`), 'utf8');

describe('mpv hook shaders in the browser', () => {
    it('splits a file into its passes with their directives', () => {
        const passes = parseHooks(shader('Clamp_Highlights'));
        expect(passes.map((pass) => [pass.hook, pass.binds, pass.save])).toEqual([
            ['MAIN', ['HOOKED'], 'STATSMAX'],
            ['MAIN', ['HOOKED', 'STATSMAX'], 'STATSMAX'],
            ['PREKERNEL', ['HOOKED', 'STATSMAX'], null],
        ]);
        const upscale = parseHooks(shader('Upscale_CNN_x2_S'));
        const last = upscale[upscale.length - 1];
        expect(last).toMatchObject({ save: 'MAIN', width: 'conv2d_last_tf.w 2 *', when: 'OUTPUT.w MAIN.w / 1.200 > OUTPUT.h MAIN.h / 1.200 > *' });
        expect(upscale.every((pass) => pass.body.includes('vec4 hook()'))).toBe(true);
    });

    it('evaluates mpv size and condition expressions', () => {
        const sizes = { OUTPUT: { w: 3840, h: 2160 }, MAIN: { w: 1920, h: 1080 }, NATIVE: { w: 1280, h: 720 }, conv2d_last_tf: { w: 960, h: 540 } };
        expect(evalRpn('conv2d_last_tf.w 2 *', sizes)).toBe(1920);
        expect(evalRpn('OUTPUT.w MAIN.w / 1.200 > OUTPUT.h MAIN.h / 1.200 > *', sizes)).toBe(1);
        expect(evalRpn('OUTPUT.w NATIVE.w / 2.0 < OUTPUT.h NATIVE.h / 2.0 < *', sizes)).toBe(0);
        expect(evalRpn('MAIN.w 1920 = !', sizes)).toBe(0);
        expect(() => evalRpn('OTHER.w', sizes)).toThrow('unknown texture');
    });

    it('builds GLSL ES 3.00 with mpv helpers for each bound texture', () => {
        const [pass] = parseHooks(shader('Clamp_Highlights'));
        const source = passSource(pass);
        expect(source.startsWith('#version 300 es')).toBe(true);
        expect(source).toContain('#define HOOKED_texOff(o) texture(HOOKED_raw, v_pos + HOOKED_pt * vec2(o))');
        expect(source).toContain('void main() { fragColor = hook(); }');
        expect(source).toContain('#define MAIN_texOff HOOKED_texOff'); // the pass uses MAIN_texOff
    });
});
