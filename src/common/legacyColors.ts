// Copyright (C) 2017-2026 Smart code 203358507

// LG webOS build only (Chrome 94, no color-mix()): the build turns the mixes
// into rgba(var(--<name>-rgb), calc(var(--<name>-a) * P)) (see
// scripts/postcss-color-mix-legacy.js); this keeps those channels in step with
// the theme's colours, on start and whenever a theme changes them.

import names from './legacyColorVars.json';

const canvas = document.createElement('canvas').getContext('2d');

// Any CSS colour to channels: the canvas gives back "#rrggbb" or "rgba(r, g, b, a)".
const channels = (value: string) => {
    if (!canvas || !value) return null;
    canvas.fillStyle = '#000';
    canvas.fillStyle = value;
    const color = String(canvas.fillStyle);
    if (color.startsWith('#')) {
        const n = (i: number) => parseInt(color.slice(i, i + 2), 16);
        return { rgb: `${n(1)}, ${n(3)}, ${n(5)}`, a: '1' };
    }
    const match = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(color);
    return match ? { rgb: `${match[1]}, ${match[2]}, ${match[3]}`, a: match[4] ?? '1' } : null;
};

let last = '';

const update = () => {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    const values = names.map((name) => style.getPropertyValue(`--${name}`).trim());
    const key = values.join('|');
    if (key === last) return;
    last = key;
    names.forEach((name, i) => {
        const color = channels(values[i]);
        if (color === null) return;
        root.style.setProperty(`--${name}-rgb`, color.rgb);
        root.style.setProperty(`--${name}-a`, color.a);
    });
};

const startLegacyColors = () => {
    update();
    // A theme sets its colours with a <style> in the head or an attribute on
    // <html>; our own setProperty calls change the style attribute too, so
    // `last` keeps that from looping.
    let pending = false;
    const schedule = () => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            update();
        });
    };
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true });
    new MutationObserver(schedule).observe(document.head, { childList: true, subtree: true, characterData: true });
    window.addEventListener('load', schedule);
};

export default startLegacyColors;
