// Copyright (C) 2017-2026 Smart code 203358507

// Remote (D-pad) focus on TVs: every screen opens with something focused,
// so the first arrow press moves inside the content instead of starting
// from nowhere. A screen can point at its main control with
// `data-autofocus` on a container; otherwise the top-left item of the
// content (outside the navigation bars) is taken.

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const NAV = '[class*="horizontal-nav-bar"], [class*="vertical-nav-bar"], [class*="nav-menu"], nav';
// Notices at the edges of a screen (server warning, update banner, toasts)
// are not where a screen starts.
const NOTICE = '[class*="warning"], [class*="banner"], [class*="notification"], [class*="toast"]';

const isVisible = (rect, viewport) => rect.width > 0 && rect.height > 0 &&
    rect.bottom > 0 && rect.right > 0 && rect.top < viewport.height && rect.left < viewport.width;

// Reading order: rows first (with some tolerance), then left to right.
const ROW_TOLERANCE = 24;
const MIN_TARGET_HEIGHT = 44;
const readingOrder = (a, b) => (Math.abs(a.rect.top - b.rect.top) > ROW_TOLERANCE ? a.rect.top - b.rect.top : a.rect.left - b.rect.left);

// candidates: [{ element, rect, inNav, preferred, textInput }]
const chooseInitial = (candidates, viewport) => {
    const usable = candidates.filter(({ rect, inNav }) => !inNav && isVisible(rect, viewport));
    const preferred = usable.filter(({ preferred }) => preferred);
    if (preferred.length > 0) {
        // Inside the preferred area too, a card over its row's "See all".
        const largePreferred = preferred.filter(({ rect }) => rect.height >= MIN_TARGET_HEIGHT);
        return (largePreferred.length > 0 ? largePreferred : preferred).sort(readingOrder)[0].element;
    }
    // A text field would open the TV keyboard: only if there is nothing else.
    const others = usable.filter(({ textInput }) => !textInput);
    // Cards and buttons over small header links ("See all").
    const large = others.filter(({ rect }) => rect.height >= MIN_TARGET_HEIGHT);
    const pool = large.length > 0 ? large : others.length > 0 ? others : usable;
    return pool.length > 0 ? pool.sort(readingOrder)[0].element : null;
};

const currentRoute = (doc = document) => {
    const routes = doc.querySelectorAll('.route-container');
    return routes.length > 0 ? routes[routes.length - 1] : doc.body;
};

const needsFocus = (doc = document) => {
    const active = doc.activeElement;
    if (!active || active === doc.body || active === doc.documentElement) return true;
    if (active.closest('[class*="modal"]')) return false;
    return !currentRoute(doc).contains(active) || active.closest(NOTICE) !== null;
};

// Back to a screen: the item the user left it from (by its link), as on the
// streaming apps. The Home opened on its first poster instead of the title the
// user had opened. One link per screen (location hash without the query).
const remembered = new Map();
const screenKey = (win) => (win.location.hash || '#/').split('?')[0];

// True while focusInitial moves the focus: that is not the user's choice and
// must not replace it (the Home focused its first poster while still loading
// and then forgot the title the user came back from).
let focusingInitial = false;

// Links by their href; items without one (a series' episodes) by their
// `data-focus-key`.
const rememberFocus = (target, win = window) => {
    if (focusingInitial) return;
    const item = target && typeof target.closest === 'function' ? target.closest('a[href], [data-focus-key]') : null;
    if (item === null) return;
    remembered.set(screenKey(win), item.hasAttribute('data-focus-key') ?
        { attribute: 'data-focus-key', value: item.getAttribute('data-focus-key') }
        :
        { attribute: 'href', value: item.getAttribute('href') });
};

// Every shown copy of the remembered link, row posters first: the same title
// can also be in a highlight slide that is hidden (visibility) but has a box,
// and focusing that one does nothing.
const findRemembered = (route, win) => {
    const item = remembered.get(screenKey(win));
    if (item === undefined) return [];
    return Array.from(route.querySelectorAll(item.attribute === 'href' ? 'a[href]' : `[${item.attribute}]`))
        .filter((link) => {
            if (link.getAttribute(item.attribute) !== item.value) return false;
            const rect = link.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        })
        .sort((a, b) => Number(b.hasAttribute('data-tv-item')) - Number(a.hasAttribute('data-tv-item')));
};

const installFocusMemory = (doc = document, win = window) => {
    const onFocusIn = (event) => rememberFocus(event.target, win);
    doc.addEventListener('focusin', onFocusIn, true);
    return () => doc.removeEventListener('focusin', onFocusIn, true);
};

// The element focused by focusInitial, until the user moves: a preferred
// control that shows up later (content still loading) takes over from it.
let autoFocused = null;

const focusInitial = (doc = document, win = window) => {
    const replaceable = autoFocused !== null && doc.activeElement === autoFocused;
    if (!needsFocus(doc) && !replaceable) return true;
    const route = currentRoute(doc);
    for (const back of findRemembered(route, win)) {
        focusingInitial = true;
        try {
            back.focus();
        } finally {
            focusingInitial = false;
        }
        if (doc.activeElement === back) {
            // The user's own item: content loading later does not take over.
            autoFocused = null;
            return true;
        }
    }
    const candidates = Array.from(route.querySelectorAll(FOCUSABLE)).map((element) => ({
        element,
        rect: element.getBoundingClientRect(),
        inNav: element.closest(NAV) !== null || element.closest(NOTICE) !== null,
        preferred: element.closest('[data-autofocus]') !== null,
        textInput: element.tagName === 'INPUT' || element.tagName === 'TEXTAREA',
    }));
    const target = chooseInitial(candidates, { width: win.innerWidth, height: win.innerHeight });
    if (target === null) return false;
    if (replaceable && (target === autoFocused || target.closest('[data-autofocus]') === null)) return true;
    focusingInitial = true;
    try {
        target.focus();
    } finally {
        focusingInitial = false;
    }
    autoFocused = doc.activeElement === target ? target : null;
    return autoFocused !== null;
};

// A screen just opened: its focus as soon as its content shows up, not on
// fixed timers. The Samsung drew a title page's content at ~6 s and the next
// timer came 4 s later, with nothing focused (the remote seemed dead) between.
// Changes to the page are grouped (one try per 80 ms) for `duration` ms; the
// first try comes at 50 ms (a title page sat ~600 ms with nothing focused).
const watchInitialFocus = (doc = document, win = window, duration = 15000) => {
    let pending = 0;
    const attempt = () => {
        pending = 0;
        const replaceable = autoFocused !== null && doc.activeElement === autoFocused;
        if (needsFocus(doc) || replaceable) focusInitial(doc, win);
    };
    const schedule = () => {
        if (pending === 0) pending = win.setTimeout(attempt, 80);
    };
    const observer = typeof win.MutationObserver === 'function' ? new win.MutationObserver(schedule) : null;
    observer?.observe(doc.body, { childList: true, subtree: true });
    const first = win.setTimeout(attempt, 50);
    const stop = win.setTimeout(() => observer?.disconnect(), duration);
    return () => {
        observer?.disconnect();
        win.clearTimeout(pending);
        win.clearTimeout(first);
        win.clearTimeout(stop);
    };
};

// Focus lost to the page (the focused item was replaced, e.g. a title's
// sources list updating while add-ons answer): the remote's arrows then had
// nowhere to start and every key did nothing. The screen takes its focus again
// when that happens, and a key pressed with nothing focused does the same
// instead of being lost.
const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter']);
const nothingFocused = (doc) => !doc.activeElement || doc.activeElement === doc.body || doc.activeElement === doc.documentElement;
// The player takes the remote's keys with nothing focused, on purpose.
const inPlayer = (win) => (win.location.hash || '').startsWith('#/player');

const installFocusRecovery = (doc = document, win = window) => {
    let timer = 0;
    const onFocusOut = () => {
        win.clearTimeout(timer);
        // After the removal settles; focusing moves on by then if it was a move.
        timer = win.setTimeout(() => {
            if (nothingFocused(doc) && !inPlayer(win)) focusInitial(doc, win);
        }, 120);
    };
    const onKeyDown = (event) => {
        if (!KEYS.has(event.key) || !nothingFocused(doc) || inPlayer(win)) return;
        if (focusInitial(doc, win)) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    };
    doc.addEventListener('focusout', onFocusOut, true);
    win.addEventListener('keydown', onKeyDown, true);
    return () => {
        win.clearTimeout(timer);
        doc.removeEventListener('focusout', onFocusOut, true);
        win.removeEventListener('keydown', onKeyDown, true);
    };
};

module.exports = { chooseInitial, focusInitial, needsFocus, installFocusMemory, installFocusRecovery, rememberFocus, watchInitialFocus };
