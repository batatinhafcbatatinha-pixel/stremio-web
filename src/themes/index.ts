// Copyright (C) 2017-2026 Smart code 203358507

// Stremio's themes plus the fork's: built-in ones (forkThemes.js) and themes
// from a link. The chosen id lives in the profile's `interfaceTheme`, so it
// follows the account to every device; a link theme is that id
// (`url:https://…`), fetched again on each device and kept here for a fast start.

import { createThemeManager, Platform } from '@stremio/themes';
import { parseTheme, themeCss, googleFontHref, isUrlTheme, urlOfTheme, ThemeError, SCENE_ATTRIBUTE } from './themeSpec';
import forkThemeFiles from './forkThemes';

type ForkTheme = ReturnType<typeof parseTheme>;
type ThemeListItem = ReturnType<ReturnType<typeof createThemeManager>['list']>[number];

const STYLE_ID = 'fork-theme';
const FONT_ID = 'fork-theme-font';
const CACHE_KEY = 'themes.links';

const stremio = createThemeManager(Platform.DESKTOP);
const forkThemes: ForkTheme[] = forkThemeFiles.map((json: object) => parseTheme(json));

const readCache = (): Record<string, object> => {
    try {
        return JSON.parse(globalThis.localStorage?.getItem(CACHE_KEY) ?? '{}') ?? {};
    } catch {
        return {};
    }
};

const writeCache = (id: string, json: object) => {
    try {
        globalThis.localStorage?.setItem(CACHE_KEY, JSON.stringify({ ...readCache(), [id]: json }));
    } catch {
        // Storage full or blocked: the theme still applies, only without the fast start.
    }
};

const cachedTheme = (id: string): ForkTheme | null => {
    const json = readCache()[id];
    if (!json) return null;
    try {
        return parseTheme(json, { id });
    } catch {
        return null;
    }
};

const element = <T extends HTMLElement>(id: string, tag: string): T => {
    let node = document.getElementById(id) as T | null;
    if (node === null) {
        node = document.createElement(tag) as T;
        node.id = id;
        document.head.appendChild(node);
    }
    return node;
};

const applyFork = (theme: ForkTheme | null) => {
    element<HTMLStyleElement>(STYLE_ID, 'style').textContent = theme !== null ? themeCss(theme) : '';
    const href = theme !== null ? googleFontHref(theme.font) : null;
    const font = document.getElementById(FONT_ID);
    if (href === null) {
        font?.remove();
    } else if (font?.getAttribute('href') !== href) {
        const link = element<HTMLLinkElement>(FONT_ID, 'link');
        link.rel = 'stylesheet';
        link.href = href;
    }
    document.documentElement.setAttribute('data-color-scheme', theme?.scheme ?? 'dark');
    if (theme?.scene) document.documentElement.setAttribute(SCENE_ATTRIBUTE, theme.scene);
    else document.documentElement.removeAttribute(SCENE_ATTRIBUTE);
};

const applyTheme = (theme: ForkTheme) => {
    stremio.set(theme.base);
    applyFork(theme);
};

// Fetches and checks a theme from a link (throws ThemeError on a bad file).
const load = async (id: string): Promise<ForkTheme> => {
    let json: object;
    try {
        const response = await fetch(urlOfTheme(id), { cache: 'no-cache' });
        if (!response.ok) throw new Error(String(response.status));
        json = await response.json();
    } catch (error) {
        throw new ThemeError(`could not download the theme (${(error as Error).message})`);
    }
    const theme = parseTheme(json, { id });
    writeCache(id, json);
    return theme;
};

let current = 0;

// Applies a theme by id; a link theme shows its saved copy at once and the fresh one when it arrives.
const set = (id: string = stremio.default): Promise<void> => {
    const token = ++current;
    const fork = forkThemes.find((theme) => theme.id === id);
    if (fork) {
        applyTheme(fork);
        return Promise.resolve();
    }
    if (!isUrlTheme(id)) {
        const known = stremio.list().find(({ manifest }) => manifest.id === id);
        stremio.set(known ? id : stremio.default);
        applyFork(null);
        document.documentElement.setAttribute('data-color-scheme', known?.manifest.scheme ?? 'dark');
        return Promise.resolve();
    }
    const saved = cachedTheme(id);
    if (saved !== null) applyTheme(saved);
    return load(id).then((theme) => {
        if (token === current) applyTheme(theme);
    }, (error) => {
        console.warn('Theme from link not applied:', error.message);
        if (saved === null && token === current) set(stremio.default);
    });
};

const toListItem = (theme: ForkTheme): ThemeListItem => ({
    manifest: { id: theme.id, name: theme.name, scheme: theme.scheme },
    colors: {
        backgroundPrimary: theme.variables['background-color-primary'] ?? '',
        backgroundSecondary: theme.variables['background-color-secondary'] ?? '',
        foreground: theme.variables['foreground-color-primary'] ?? '',
        surface: theme.variables['surface-background-color'] ?? '',
        accent: theme.variables['accent-background-color'] ?? '',
    },
});

// Built-in themes, then the link theme in use (if any), named from its saved copy.
const list = (selected?: string): ThemeListItem[] => {
    const items = [...stremio.list(), ...forkThemes.map(toListItem)];
    if (selected && isUrlTheme(selected)) {
        const saved = cachedTheme(selected);
        items.push({
            manifest: { id: selected, name: saved?.name ?? urlOfTheme(selected), scheme: saved?.scheme ?? 'dark' },
            colors: saved ? toListItem(saved).colors : { backgroundPrimary: '', backgroundSecondary: '', foreground: '', surface: '', accent: '' },
        });
    }
    return items;
};

export default {
    default: stremio.default,
    list,
    set,
    load,
};
