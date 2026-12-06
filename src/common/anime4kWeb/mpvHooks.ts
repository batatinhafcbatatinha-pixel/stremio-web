// Copyright (C) 2017-2026 Smart code 203358507

// Reads mpv "user shaders" (the format of the official Anime4K .glsl files):
// passes made of //!DIRECTIVE lines followed by GLSL with a `vec4 hook()`.
// See mpv's manual, "GLSL shaders".

export type HookPass = {
    desc: string,
    hook: string, // MAIN, PREKERNEL...
    binds: string[],
    save: string | null,
    width: string | null, // RPN expressions
    height: string | null,
    when: string | null,
    body: string,
};

export const parseHooks = (source: string): HookPass[] => {
    const passes: HookPass[] = [];
    let current: HookPass | null = null;
    let inHeader = false;
    source.replace(/\r\n?/g, '\n').split('\n').forEach((line) => {
        const directive = /^\/\/!([A-Z]+)\s*(.*)$/.exec(line.trim());
        if (directive) {
            if (!inHeader || current === null) {
                current = { desc: '', hook: '', binds: [], save: null, width: null, height: null, when: null, body: '' };
                passes.push(current);
                inHeader = true;
            }
            const [, name, value] = directive;
            const text = value.trim();
            switch (name) {
                case 'DESC': current.desc = text; break;
                case 'HOOK': current.hook = text; break;
                case 'BIND': current.binds.push(text); break;
                case 'SAVE': current.save = text; break;
                case 'WIDTH': current.width = text; break;
                case 'HEIGHT': current.height = text; break;
                case 'WHEN': current.when = text; break;
                default: break; // COMPONENTS, OFFSET... not needed here
            }
            return;
        }
        if (current === null) return; // license text before the first pass
        if (line.trim() !== '') inHeader = false;
        current.body += `${line}\n`;
    });
    return passes.filter((pass) => pass.hook !== '' && /vec4\s+hook\s*\(/.test(pass.body));
};

export type Sizes = Record<string, { w: number, h: number }>;

// mpv's reverse Polish expressions: "OUTPUT.w MAIN.w / 1.200 >".
export const evalRpn = (expression: string, sizes: Sizes): number => {
    const stack: number[] = [];
    expression.trim().split(/\s+/).forEach((token) => {
        const size = /^([A-Za-z0-9_]+)\.(w|h|width|height)$/.exec(token);
        if (size) {
            const texture = sizes[size[1]];
            if (!texture) throw new Error(`unknown texture in expression: ${size[1]}`);
            stack.push(size[2].startsWith('w') ? texture.w : texture.h);
            return;
        }
        if (/^-?\d*\.?\d+(e-?\d+)?$/i.test(token)) {
            stack.push(Number(token));
            return;
        }
        if (token === '!') {
            stack.push(stack.pop() ? 0 : 1);
            return;
        }
        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) throw new Error(`bad expression: ${expression}`);
        switch (token) {
            case '+': stack.push(a + b); break;
            case '-': stack.push(a - b); break;
            case '*': stack.push(a * b); break;
            case '/': stack.push(a / b); break;
            case '>': stack.push(a > b ? 1 : 0); break;
            case '<': stack.push(a < b ? 1 : 0); break;
            case '=': stack.push(a === b ? 1 : 0); break;
            default: throw new Error(`unknown operator: ${token}`);
        }
    });
    if (stack.length !== 1) throw new Error(`bad expression: ${expression}`);
    return stack[0];
};

// GLSL ES 3.00 for one pass: mpv's helpers (NAME_tex, NAME_texOff, NAME_pos,
// NAME_pt, NAME_size) over plain samplers. Every texture covers the same
// picture, so one position serves them all.
export const passSource = (pass: HookPass) => {
    const names = Array.from(new Set(pass.binds.map((name) => name === 'HOOKED' ? 'HOOKED' : name)));
    const defines = names.map((name) => [
        `uniform sampler2D ${name}_raw;`,
        `uniform vec2 ${name}_size;`,
        `uniform vec2 ${name}_pt;`,
        `#define ${name}_pos v_pos`,
        `#define ${name}_tex(p) texture(${name}_raw, (p))`,
        `#define ${name}_texOff(o) texture(${name}_raw, v_pos + ${name}_pt * vec2(o))`,
    ].join('\n')).join('\n');
    // A bound HOOKED texture also answers to the name of the hook (MAIN_tex...).
    const aliases = names.includes('HOOKED') && !names.includes(pass.hook) ?
        ['raw', 'size', 'pt', 'pos', 'tex', 'texOff'].map((suffix) => `#define ${pass.hook}_${suffix} HOOKED_${suffix}`).join('\n') :
        '';
    return [
        '#version 300 es',
        'precision highp float;',
        'precision highp int;',
        'in vec2 v_pos;',
        'out vec4 fragColor;',
        defines,
        aliases,
        pass.body,
        'void main() { fragColor = hook(); }',
    ].join('\n');
};

export const VERTEX_SOURCE = [
    '#version 300 es',
    'in vec2 a_pos;',
    'out vec2 v_pos;',
    'void main() {',
    '    v_pos = a_pos * 0.5 + 0.5;',
    '    gl_Position = vec4(a_pos, 0.0, 1.0);',
    '}',
].join('\n');
