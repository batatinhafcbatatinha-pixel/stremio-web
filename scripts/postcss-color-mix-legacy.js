// Copyright (C) 2017-2026 Smart code 203358507

// LG webOS 22-23 runs Chrome 94, which has no color-mix(): a rule using it is
// dropped and the element loses its colour. For the webOS build (LEGACY_CSS)
// this rewrites the mixes the app uses, all "a theme colour at P% over
// transparent", into rgba() over channels that src/common/legacyColors.ts
// keeps up to date from the theme: --<name>-rgb ("r, g, b") and --<name>-a.
// A mix of two colours (rare: hover tints) keeps the main one.

const names = require('../src/common/legacyColorVars.json');

const MIX = 'color-mix(';

// The arguments of the color-mix() at `start`, split on top-level commas, and
// where it ends.
const readMix = (value, start) => {
    let depth = 0;
    const parts = [];
    let from = start + MIX.length;
    for (let i = from; i < value.length; i++) {
        const c = value[i];
        if (c === '(') depth++;
        else if (c === ')') {
            if (depth === 0) {
                parts.push(value.slice(from, i).trim());
                return { parts, end: i + 1 };
            }
            depth--;
        } else if (c === ',' && depth === 0) {
            parts.push(value.slice(from, i).trim());
            from = i + 1;
        }
    }
    throw new Error(`unclosed color-mix() in "${value}"`);
};

const splitColor = (part) => {
    const match = /^(.*?)\s+([\d.]+)%$/.exec(part);
    return match ? { color: match[1].trim(), percent: Number(match[2]) } : { color: part, percent: null };
};

const hexChannels = (hex) => {
    const h = hex.slice(1);
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = (i) => parseInt(full.slice(i, i + 2), 16);
    return { rgb: `${n(0)}, ${n(2)}, ${n(4)}`, a: full.length === 8 ? n(6) / 255 : 1 };
};

const literalChannels = (color) => {
    if (/^#[0-9a-f]{3,8}$/i.test(color)) return hexChannels(color);
    const match = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)$/i.exec(color);
    if (match) return { rgb: `${match[1]}, ${match[2]}, ${match[3]}`, a: match[4] === undefined ? 1 : Number(match[4]) };
    if (color === 'white') return { rgb: '255, 255, 255', a: 1 };
    if (color === 'black') return { rgb: '0, 0, 0', a: 1 };
    return null;
};

const varName = (color) => {
    const match = /^var\(--([\w-]+)\)$/.exec(color);
    if (!match) return null;
    if (!names.includes(match[1])) {
        throw new Error(`color-mix() of --${match[1]}: add it to src/common/legacyColorVars.json`);
    }
    return match[1];
};

const withAlpha = (color, fraction) => {
    const name = varName(color);
    if (name !== null) return `rgba(var(--${name}-rgb), calc(var(--${name}-a) * ${fraction}))`;
    const literal = literalChannels(color);
    if (literal !== null) return `rgba(${literal.rgb}, ${Math.round(literal.a * fraction * 1000) / 1000})`;
    return color;
};

const convert = ([space, first, second]) => {
    if (!/^in srgb$/i.test(space) || second === undefined) throw new Error(`unexpected color-mix(${space}, ...)`);
    const a = splitColor(first);
    const b = splitColor(second);
    const pa = a.percent ?? (b.percent !== null ? 100 - b.percent : 50);
    if (b.color === 'transparent') return withAlpha(a.color, pa / 100);
    if (a.color === 'transparent') return withAlpha(b.color, (100 - pa) / 100);
    return pa >= 50 ? a.color : b.color;
};

const rewrite = (value) => {
    let out = '';
    let index = 0;
    for (let at = value.indexOf(MIX); at !== -1; at = value.indexOf(MIX, index)) {
        const { parts, end } = readMix(value, at);
        // A mix inside a mix: the inner one first.
        out += value.slice(index, at) + convert(parts.map(rewrite));
        index = end;
    }
    return out + value.slice(index);
};

const plugin = () => ({
    postcssPlugin: 'color-mix-legacy',
    Declaration(decl) {
        if (decl.value.includes(MIX)) decl.value = rewrite(decl.value);
    },
});
plugin.postcss = true;
plugin.rewrite = rewrite;

module.exports = plugin;
