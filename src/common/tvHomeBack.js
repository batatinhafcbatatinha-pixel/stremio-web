// Copyright (C) 2017-2026 Smart code 203358507

// TV: Back on the Home did nothing (there is no page before it). As on the
// streaming apps: the first Back goes to the top of the Home; at the top it
// asks, and a second Back within a few seconds closes the app.

const CONFIRM_MS = 4000;

let askedAt = 0;
let banner = null;

const exitApp = (win) => {
    try {
        if (win.tizen?.application) {
            win.tizen.application.getCurrentApplication().exit();
            return;
        }
        if (win.webOS && typeof win.webOS.platformBack === 'function') {
            win.webOS.platformBack();
            return;
        }
    } catch {
        // falls through to closing the window
    }
    win.close();
};

const showBanner = (doc, win) => {
    banner?.remove();
    const portuguese = /^pt/i.test(doc.documentElement.lang || win.navigator.language || '');
    banner = doc.createElement('div');
    banner.setAttribute('role', 'alert');
    banner.textContent = portuguese ? 'Aperte Voltar de novo para sair do Stremio.' : 'Press Back again to exit Stremio.';
    banner.style.cssText = 'position:fixed;left:50%;bottom:8vh;transform:translateX(-50%);z-index:2147483647;' +
        'padding:1.2rem 2rem;border-radius:1rem;background:rgba(20,20,30,0.95);color:#fff;font-size:1.6rem;' +
        'box-shadow:0 0.5rem 2rem rgba(0,0,0,0.6);max-width:80vw;text-align:center;pointer-events:none;';
    doc.body.appendChild(banner);
    const shown = banner;
    win.setTimeout(() => shown.remove(), CONFIRM_MS);
};

// What a Back on the Home does now: 'top', 'ask' or 'exit'.
const homeBackStep = ({ scrolled, now, askedAt: asked }) => {
    if (scrolled) return 'top';
    return asked > 0 && now - asked < CONFIRM_MS ? 'exit' : 'ask';
};

const scrollAreas = (doc, win) => Array.from(doc.querySelectorAll('.route-container *'))
    .filter((node) => node.scrollTop > 0 && /(auto|scroll)/.test(win.getComputedStyle(node).overflowY));

const onHomeBack = (doc = document, win = window) => {
    const areas = scrollAreas(doc, win);
    const step = homeBackStep({ scrolled: areas.length > 0, now: Date.now(), askedAt });
    if (step === 'top') {
        askedAt = 0;
        areas.forEach((area) => area.scrollTo({ top: 0, behavior: 'smooth' }));
        // The first item of the Home (the highlight or the first row).
        const first = doc.querySelector('.route-container [data-spotlight-action], .route-container [data-tv-row] a[href]');
        first?.focus({ preventScroll: true });
        return;
    }
    if (step === 'exit') {
        banner?.remove();
        exitApp(win);
        return;
    }
    askedAt = Date.now();
    showBanner(doc, win);
};

module.exports = { onHomeBack, homeBackStep };
