// Copyright (C) 2017-2026 Smart code 203358507

import { parseManifest, type ExtensionManifest, type Permission } from './manifest';

export type InstalledExtension = {
    url: string, // the extension.json it came from
    manifest: ExtensionManifest,
    code: string, // kept: the extension does not change behind the user's back
    granted: Permission[],
    enabled: boolean,
    installedAt: number,
};

export type PendingInstall = {
    url: string,
    manifest: ExtensionManifest,
    code: string,
    update: boolean,
};

const KEY = 'stremioExtensions';
const MAX_CODE = 512 * 1024;

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: InstalledExtension[] | null = null;

const read = (): InstalledExtension[] => {
    if (cache !== null) return cache;
    try {
        const value = JSON.parse(localStorage.getItem(KEY) || '[]');
        cache = Array.isArray(value) ? value.filter((item) => item && item.manifest && typeof item.code === 'string') : [];
    } catch {
        cache = [];
    }
    return cache;
};

const write = (list: InstalledExtension[]) => {
    cache = list;
    try {
        localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
        // full storage: still works until the app closes
    }
    listeners.forEach((listener) => listener());
};

export const listExtensions = (): InstalledExtension[] => read();

// Another device changed the list (device sync): read it again.
if (typeof window !== 'undefined') {
    window.addEventListener('devicesync:changed', (event) => {
        const keys = (event as CustomEvent<{ keys: string[] }>).detail?.keys ?? [];
        if (keys.includes(KEY)) {
            cache = null;
            listeners.forEach((listener) => listener());
        }
    });
}

export const subscribeExtensions = (listener: Listener) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

const fetchText = async (url: string) => {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    return response.text();
};

// Downloads an extension; nothing is installed until the user approves it.
export const prepareInstall = async (input: string): Promise<PendingInstall> => {
    let url: URL;
    try {
        url = new URL(input.trim());
    } catch {
        throw new Error('invalid URL');
    }
    if (!url.pathname.endsWith('.json')) url = new URL('extension.json', url.href.endsWith('/') ? url.href : `${url.href}/`);
    let raw: unknown;
    try {
        raw = JSON.parse(await fetchText(url.href));
    } catch (error) {
        throw new Error(error instanceof SyntaxError ? 'extension.json is not JSON' : (error as Error).message);
    }
    const manifest = parseManifest(raw, url.href);
    const code = await fetchText(manifest.main);
    if (code.length > MAX_CODE) throw new Error('script too large');
    return { url: url.href, manifest, code, update: read().some((item) => item.manifest.id === manifest.id) };
};

export const confirmInstall = (pending: PendingInstall) => {
    const others = read().filter((item) => item.manifest.id !== pending.manifest.id);
    const previous = read().find((item) => item.manifest.id === pending.manifest.id);
    write([...others, {
        url: pending.url,
        manifest: pending.manifest,
        code: pending.code,
        granted: pending.manifest.permissions,
        enabled: previous ? previous.enabled : true,
        installedAt: previous ? previous.installedAt : Date.now(),
    }]);
};

// An update that asks for nothing new goes in without asking again.
export const needsApproval = (pending: PendingInstall) => {
    const previous = read().find((item) => item.manifest.id === pending.manifest.id);
    return !previous || pending.manifest.permissions.some((permission) => !previous.granted.includes(permission));
};

export const setExtensionEnabled = (id: string, enabled: boolean) => {
    write(read().map((item) => item.manifest.id === id ? { ...item, enabled } : item));
};

export const removeExtension = (id: string) => {
    write(read().filter((item) => item.manifest.id !== id));
};

// For tests.
export const resetExtensionsCache = () => {
    cache = null;
};
