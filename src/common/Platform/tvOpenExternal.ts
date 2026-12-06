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

const tvOpenExternal = (url: string): boolean => {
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
