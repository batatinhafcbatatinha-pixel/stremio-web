// Copyright (C) 2017-2026 Smart code 203358507

import { EVENT_PERMISSION, METHOD_PERMISSION } from './manifest';
import { extensionDocument } from './sdk';
import { listExtensions, subscribeExtensions, type InstalledExtension } from './store';

// What the app gives the extensions. Parts of the app register these while they
// exist (the player only while something plays).
export type Providers = {
    player?: {
        getState: () => { time: number | null, duration: number | null, paused: boolean | null },
        play: () => void,
        pause: () => void,
        seek: (seconds: number) => void,
    },
    meta?: {
        current: () => unknown,
    },
    ui?: {
        toast: (title: string, message: string, extensionName: string) => void,
    },
    subtitles?: {
        add: (track: { url: string, lang: string, label: string }, extensionName: string) => void,
    },
};

export type ExtensionButton = { key: string, extensionId: string, extensionName: string, label: string };

type Running = {
    extension: InstalledExtension,
    frame: HTMLIFrameElement | null,
    subscriptions: Set<string>,
    lastToast: number,
};

const TOAST_GAP_MS = 3000;
const MAX_BUTTONS = 3;

export class ExtensionHost {
    private running = new Map<string, Running>();
    private providers: Providers = {};
    private buttons = new Map<string, ExtensionButton>();
    private buttonListeners = new Set<() => void>();
    private stopStore: (() => void) | null = null;
    private container: HTMLElement | null = null;

    start(doc: Document = document) {
        if (this.stopStore !== null) return;
        this.container = doc.createElement('div');
        this.container.setAttribute('aria-hidden', 'true');
        this.container.style.display = 'none';
        doc.body.appendChild(this.container);
        window.addEventListener('message', this.onMessage);
        this.stopStore = subscribeExtensions(() => this.sync());
        this.sync();
    }

    stop() {
        this.stopStore?.();
        this.stopStore = null;
        window.removeEventListener('message', this.onMessage);
        Array.from(this.running.keys()).forEach((id) => this.unload(id));
        this.container?.remove();
        this.container = null;
    }

    provide<K extends keyof Providers>(name: K, provider: NonNullable<Providers[K]>) {
        this.providers[name] = provider;
        return () => {
            if (this.providers[name] === provider) delete this.providers[name];
        };
    }

    // Sends an event to the extensions that asked for it and may see it.
    emit(name: string, data: unknown) {
        const permission = EVENT_PERMISSION[name];
        this.running.forEach((item) => {
            if (item.subscriptions.has(name) && permission && item.extension.granted.includes(permission)) {
                this.post(item, { type: 'event', name, data });
            }
        });
    }

    listButtons() {
        return Array.from(this.buttons.values());
    }

    subscribeButtons(listener: () => void) {
        this.buttonListeners.add(listener);
        return () => {
            this.buttonListeners.delete(listener);
        };
    }

    clickButton(key: string) {
        const button = this.buttons.get(key);
        const item = button && this.running.get(button.extensionId);
        if (button && item) this.post(item, { type: 'event', name: `button:${key.split('/')[1]}`, data: null });
    }

    private sync() {
        const wanted = new Map(listExtensions().filter((item) => item.enabled).map((item) => [item.manifest.id, item]));
        Array.from(this.running.keys()).forEach((id) => {
            const now = wanted.get(id);
            const item = this.running.get(id);
            // Changed code or permissions: start again from zero.
            if (!now || !item || now.code !== item.extension.code || now.granted.join() !== item.extension.granted.join()) this.unload(id);
        });
        wanted.forEach((extension, id) => {
            if (!this.running.has(id)) this.load(extension);
        });
    }

    // Exposed for tests (no frame).
    load(extension: InstalledExtension, withFrame = true) {
        let frame: HTMLIFrameElement | null = null;
        if (withFrame && this.container !== null) {
            frame = this.container.ownerDocument.createElement('iframe');
            // allow-scripts only: an opaque origin, no access to the app, its
            // storage or the account; it only talks through postMessage.
            frame.setAttribute('sandbox', 'allow-scripts');
            frame.setAttribute('title', extension.manifest.name);
            frame.srcdoc = extensionDocument(extension);
            this.container.appendChild(frame);
        }
        const item: Running = { extension, frame, subscriptions: new Set(), lastToast: 0 };
        this.running.set(extension.manifest.id, item);
        return item;
    }

    private unload(id: string) {
        const item = this.running.get(id);
        item?.frame?.remove();
        this.running.delete(id);
        let changed = false;
        this.buttons.forEach((button, key) => {
            if (button.extensionId === id) {
                this.buttons.delete(key);
                changed = true;
            }
        });
        if (changed) this.buttonListeners.forEach((listener) => listener());
    }

    private post(item: Running, message: Record<string, unknown>) {
        // The frame's origin is opaque, so "*" is the only target there is.
        item.frame?.contentWindow?.postMessage({ stremioExtension: 1, ...message }, '*');
    }

    private onMessage = (event: MessageEvent) => {
        const message = event.data;
        if (!message || message.stremioExtension !== 1 || message.type !== 'call') return;
        const item = Array.from(this.running.values()).find((running) => running.frame !== null && running.frame.contentWindow === event.source);
        if (!item) return;
        Promise.resolve()
            .then(() => this.call(item, String(message.method), Array.isArray(message.args) ? message.args : []))
            .then(
                (value) => this.post(item, { type: 'result', id: message.id, value: value === undefined ? null : value }),
                (error: Error) => this.post(item, { type: 'result', id: message.id, error: error.message || 'error' }),
            );
    };

    // Every call goes through here: the permission first, then the arguments.
    call(item: Running, method: string, args: unknown[]): unknown {
        const { extension } = item;
        if (method === 'subscribe') {
            const name = String(args[0]);
            const permission = EVENT_PERMISSION[name];
            if (!permission) throw new Error(`unknown event: ${name}`);
            if (!extension.granted.includes(permission)) throw new Error(`permission "${permission}" not granted`);
            item.subscriptions.add(name);
            return true;
        }
        const permission = METHOD_PERMISSION[method];
        if (!permission) throw new Error(`unknown method: ${method}`);
        if (!extension.granted.includes(permission)) throw new Error(`permission "${permission}" not granted`);
        const name = extension.manifest.name;
        switch (method) {
            case 'player.getState':
                return this.need('player').getState();
            case 'player.play':
                return this.need('player').play();
            case 'player.pause':
                return this.need('player').pause();
            case 'player.seek': {
                const seconds = Number(args[0]);
                if (!Number.isFinite(seconds) || seconds < 0) throw new Error('seek: seconds must be a number >= 0');
                return this.need('player').seek(seconds);
            }
            case 'meta.current':
                return this.providers.meta ? this.providers.meta.current() : null;
            case 'ui.toast': {
                const now = Date.now();
                if (now - item.lastToast < TOAST_GAP_MS) throw new Error('toast: too many, wait a little');
                item.lastToast = now;
                return this.need('ui').toast(String(args[0] ?? '').slice(0, 80), String(args[1] ?? '').slice(0, 200), name);
            }
            case 'ui.addButton': {
                const options = (args[0] ?? {}) as { id?: unknown, label?: unknown };
                const label = String(options.label ?? '').trim().slice(0, 24);
                const id = String(options.id ?? '');
                if (!label || !/^b\d+$/.test(id)) throw new Error('addButton: a label is needed');
                if (this.listButtons().filter((button) => button.extensionId === extension.manifest.id).length >= MAX_BUTTONS) {
                    throw new Error(`addButton: at most ${MAX_BUTTONS} buttons`);
                }
                const key = `${extension.manifest.id}/${id}`;
                this.buttons.set(key, { key, extensionId: extension.manifest.id, extensionName: name, label });
                this.buttonListeners.forEach((listener) => listener());
                return true;
            }
            case 'ui.removeButton': {
                this.buttons.delete(`${extension.manifest.id}/${String(args[0])}`);
                this.buttonListeners.forEach((listener) => listener());
                return true;
            }
            case 'subtitles.add': {
                const track = (args[0] ?? {}) as { url?: unknown, lang?: unknown, label?: unknown };
                let url: URL;
                try {
                    url = new URL(String(track.url));
                } catch {
                    throw new Error('subtitles.add: invalid url');
                }
                if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('subtitles.add: url must be http(s)');
                const lang = String(track.lang ?? 'und').slice(0, 12);
                const label = String(track.label ?? lang).slice(0, 60);
                return this.need('subtitles').add({ url: url.href, lang, label }, name);
            }
            default:
                throw new Error(`unknown method: ${method}`);
        }
    }

    private need<K extends keyof Providers>(name: K): NonNullable<Providers[K]> {
        const provider = this.providers[name];
        if (!provider) throw new Error(name === 'player' || name === 'subtitles' ? 'nothing is playing' : `${name} unavailable`);
        return provider as NonNullable<Providers[K]>;
    }
}

export const extensionHost = new ExtensionHost();
