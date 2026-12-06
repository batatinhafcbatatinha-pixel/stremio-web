// Copyright (C) 2017-2026 Smart code 203358507

import { INTERFACE_SCALES } from './CONSTANTS';

const mediaQueries = new Map<CSSMediaRule, string>();
const collectedSheets = new WeakSet<CSSStyleSheet>();
const PX_QUERY = /(?:min|max)-(?:width|height):\s*[\d.]+px/;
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

// Older engines hit-test elementFromPoint in zoomed pixels while their rects
// are unzoomed. The arrow-key navigation polyfill checks that a candidate is
// not covered by hit-testing its own rect, so under the TV zoom it thought
// most buttons were covered and skipped them: focus got stuck in the Home
// highlight and could not reach the search box or the sidebar. Here
// elementFromPoint takes the same pixels as the rects.
const nativeElementFromPoint = Document.prototype.elementFromPoint;
let pointScale = 1;
const scaledElementFromPoint = function(this: Document, x: number, y: number) {
    return nativeElementFromPoint.call(this, x * pointScale, y * pointScale);
};

const syncPointScale = () => {
    pointScale = cssScale !== 1 && getRectScale() === 1 ? cssScale : 1;
    if (pointScale !== 1 && Document.prototype.elementFromPoint !== scaledElementFromPoint) {
        Document.prototype.elementFromPoint = scaledElementFromPoint;
    }
};

const scaleMediaQuery = (query: string, scale = cssScale) => query.replace(
    /((?:min|max)-(?:width|height):\s*)([\d.]+)px/g,
    (_, feature, value) => `${feature}${Number(value) * scale}px`
);

const setInterfaceScale = (scale: number) => {
    if (scale === cssScale) return;

    // Only the queries with a width or height in px change with the zoom.
    const collectMediaQueries = (rules: CSSRuleList) => {
        for (const rule of Array.from(rules)) {
            if (rule instanceof CSSMediaRule) {
                const query = rule.media.mediaText;
                if (!mediaQueries.has(rule) && PX_QUERY.test(query)) mediaQueries.set(rule, query);
                collectMediaQueries(rule.cssRules);
            } else if (rule instanceof CSSSupportsRule) {
                collectMediaQueries(rule.cssRules);
            }
        }
    };

    // The app's extracted styles are same-origin and loaded before React mounts.
    // Each sheet is walked once: on an LG TV the walk took ~0.4 s per call.
    Array.from(document.styleSheets).forEach((sheet) => {
        if (!collectedSheets.has(sheet) && sheet.href && new URL(sheet.href).origin === location.origin) {
            collectedSheets.add(sheet);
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
    syncPointScale();
    window.dispatchEvent(new Event('resize'));
};

export { normalizeInterfaceScale, getInterfaceScale, getRectScale, getInterfaceRect, scaleMediaQuery, setInterfaceScale };
