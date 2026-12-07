// Copyright (C) 2017-2026 Smart code 203358507

// TV: a link to a website opens in the TV's own browser. window.open in the
// TV app replaced the whole app with the page (seen with the supporter popup on
// the Samsung: stremio.com plans, no way back with the remote).
// Returns false when no browser could be asked: the app then stays put.

type Tizen = {
    application: {
        launchAppControl: (control: unknown, appId: null, onSuccess: () => void, onError: (error: unknown) => void) => void,
    },
    ApplicationControl: new (operation: string, uri: string) => unknown,
};

type WebOS = {
    service: {
        request: (uri: string, params: Record<string, unknown>) => unknown,
    },
};

// Leaving for the browser closes the app on the Samsung: a first OK only asks,
// a second one on the same link within a few seconds opens it.
const CONFIRM_MS = 6000;
let pending: { url: string, at: number, banner: HTMLElement | null } | null = null;

const ask = (url: string): boolean => {
    const now = Date.now();
    if (pending !== null && pending.url === url && now - pending.at < CONFIRM_MS) {
        pending.banner?.remove();
        pending = null;
        return true;
    }
    pending?.banner?.remove();
    let banner: HTMLElement | null = null;
    try {
        const portuguese = /^pt/i.test(document.documentElement.lang || navigator.language || '');
        banner = document.createElement('div');
        banner.setAttribute('role', 'alert');
        banner.textContent = portuguese ?
            'Isso abre o navegador da TV e sai do app. Aperte OK de novo para abrir.'
            :
            'This opens the TV browser and leaves the app. Press OK again to open it.';
        banner.style.cssText = 'position:fixed;left:50%;bottom:8vh;transform:translateX(-50%);z-index:2147483647;' +
            'padding:1.2rem 2rem;border-radius:1rem;background:rgba(20,20,30,0.95);color:#fff;font-size:1.6rem;' +
            'box-shadow:0 0.5rem 2rem rgba(0,0,0,0.6);max-width:80vw;text-align:center;pointer-events:none;';
        document.body.appendChild(banner);
        const shown = banner;
        setTimeout(() => shown.remove(), CONFIRM_MS);
    } catch {
        // no page to show it on: still asks for the second OK
    }
    pending = { url, at: now, banner };
    return false;
};

const tvOpenExternal = (url: string): boolean => {
    if (!ask(url)) return true;
    const { tizen, webOS } = window as unknown as { tizen?: Tizen, webOS?: WebOS };
    try {
        if (tizen?.application && tizen.ApplicationControl) {
            const control = new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', url);
            tizen.application.launchAppControl(control, null, () => undefined, (error) => console.warn('Browser not opened:', error));
            return true;
        }
        if (webOS?.service) {
            webOS.service.request('luna://com.webos.applicationManager', {
                method: 'launch',
                parameters: { id: 'com.webos.app.browser', params: { target: url } },
                onFailure: (error: unknown) => console.warn('Browser not opened:', error),
            });
            return true;
        }
    } catch (error) {
        console.warn('Browser not opened:', error);
    }
    return false;
};

export default tvOpenExternal;

// TV: every link to another site (target="_blank" or not) goes to the TV's
// browser instead of replacing the app. Returns the uninstall function.
export const installTvExternalLinks = (win: Window = window) => {
    const onClick = (event: MouseEvent) => {
        if (event.defaultPrevented) return;
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (!(link instanceof HTMLAnchorElement) || !/^https?:$/.test(link.protocol)) return;
        if (link.origin === win.location.origin) return;
        event.preventDefault();
        tvOpenExternal(link.href);
    };
    win.addEventListener('click', onClick, true);
    return () => win.removeEventListener('click', onClick, true);
};
