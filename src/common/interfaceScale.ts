// Copyright (C) 2017-2026 Smart code 203358507

import { INTERFACE_SCALES } from './CONSTANTS';

const mediaQueries = new Map<CSSMediaRule, string>();
let cssScale = 1;

const normalizeInterfaceScale = (value: number) => (
    INTERFACE_SCALES.includes(value) ? value : 100
);

let rectScale: number | null = null;

const getInterfaceScale = () => cssScale;

// What getBoundingClientRect and pointer coordinates are multiplied by. With
// standardized CSS zoom (Chrome 128+) they include the zoom; older engines
// (Chrome 94 on LG webOS, Tizen) already report unzoomed CSS pixels, and
// dividing again put the seek preview near the top of the screen.
const getRectScale = () => {
    if (rectScale === null) {
        if (cssScale === 1 || document.body === null) return cssScale;
        const probe = document.createElement('div');
        probe.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:1px;visibility:hidden;pointer-events:none';
        document.body.appendChild(probe);
        const { width } = probe.getBoundingClientRect();
        probe.remove();
        rectScale = Math.abs(width - 100) < 1 ? 1 : cssScale;
    }
    return rectScale;
};

// Positioned UI uses unzoomed CSS pixels.
const getInterfaceRect = (element: Element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const scale = getRectScale();
    return new DOMRect(x / scale, y / scale, width / scale, height / scale);
};

const scaleMediaQuery = (query: string, scale = cssScale) => query.replace(
    /((?:min|max)-(?:width|height):\s*)([\d.]+)px/g,
    (_, feature, value) => `${feature}${Number(value) * scale}px`
);

const setInterfaceScale = (scale: number) => {
    if (scale === cssScale) return;

    const collectMediaQueries = (rules: CSSRuleList) => {
        Array.from(rules).forEach((rule) => {
            if (rule instanceof CSSMediaRule && !mediaQueries.has(rule)) {
                mediaQueries.set(rule, rule.media.mediaText);
            }
            if ('cssRules' in rule) collectMediaQueries((rule as CSSGroupingRule).cssRules);
        });
    };

    // The app's extracted styles are same-origin and loaded before React mounts.
    Array.from(document.styleSheets).forEach((sheet) => {
        if (sheet.href && new URL(sheet.href).origin === location.origin) {
            collectMediaQueries(sheet.cssRules);
        }
    });

    // CSS zoom does not change viewport media queries like native page zoom does.
    mediaQueries.forEach((query, rule) => {
        rule.media.mediaText = scaleMediaQuery(query, scale);
    });

    cssScale = scale;
    rectScale = null;
    document.documentElement.style.setProperty('--interface-scale', String(scale));
    window.dispatchEvent(new Event('resize'));
};

export { normalizeInterfaceScale, getInterfaceScale, getRectScale, getInterfaceRect, scaleMediaQuery, setInterfaceScale };
