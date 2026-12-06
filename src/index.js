// Copyright (C) 2017-2023 Smart code 203358507

if (typeof process.env.SENTRY_DSN === 'string') {
    const Sentry = require('@sentry/browser');
    Sentry.init({ dsn: process.env.SENTRY_DSN });
}

// TV apps run from file://: local files load through XHR (see fileFetch).
require('./common/fileFetch').installFileFetch(window);

// LG webOS build: theme colours for the CSS rewritten without color-mix().
if (process.env.LEGACY_CSS) {
    require('./common/legacyColors').default();
}

const Bowser = require('bowser');
const browser = Bowser.parse(window.navigator?.userAgent || '');
if (browser?.platform?.type === 'desktop') {
    document.querySelector('meta[name="viewport"]')?.setAttribute('content', '');
}

const React = require('react');
const ReactDOM = require('react-dom/client');
const { HashRouter } = require('react-router-dom');
const i18n = require('i18next');
const { initReactI18next } = require('react-i18next');
const englishTranslation = require('stremio-translations/en-US.json');
const App = require('./App');
const { default: WebUpdateScreen } = require('./App/WebUpdateScreen');
const { CoreProvider } = require('./core');
const { FileDropProvider, PlatformProvider } = require('./common');
const { WindowFocusedProvider } = require('./common/useRouteFocused');
const { name: os } = require('./common/Platform/device');

const forkTranslations = require('./forkTranslations');

const withFork = (language, strings) => ({ ...forkTranslations['en-US'], ...strings, ...forkTranslations[language] });

// Only English (the fallback) is in the main script; every other language is
// its own small file, read when it is chosen. All 51 together were ~7.5 MB of
// the main script, which a TV has to parse before showing anything.
const lazyTranslations = {
    type: 'backend',
    read(language, namespace, callback) {
        if (!/^[a-z]{2}-[A-Z]{2}$/.test(language)) {
            callback(null, {});
            return;
        }
        import(/* webpackChunkName: "i18n-[request]", webpackInclude: /[a-z]{2}-[A-Z]{2}\.json$/ */ `stremio-translations/${language}.json`)
            .then((module) => callback(null, withFork(language, module.default ?? module)))
            .catch((error) => callback(error, null));
    },
};

i18n
    .use(lazyTranslations)
    .use(initReactI18next)
    .init({
        resources: { 'en-US': { translation: withFork('en-US', englishTranslation) } },
        partialBundledLanguages: true,
        lng: 'en-US',
        fallbackLng: 'en-US',
        interpolation: {
            escapeValue: false
        }
    });

const appInfo = {
    appVersion: process.env.VERSION,
    shellVersion: null,
    platform: globalThis.chrome?.webview ? 'desktop' : 'web',
    os,
    notificationTemplates: ['prompt', 'spotlight-intro']
};

const root = ReactDOM.createRoot(document.getElementById('app'));
root.render(
    <React.StrictMode>
        <PlatformProvider>
            <CoreProvider appInfo={appInfo}>
                <FileDropProvider>
                    <HashRouter>
                        <WindowFocusedProvider>
                            <WebUpdateScreen />
                            <App />
                        </WindowFocusedProvider>
                    </HashRouter>
                </FileDropProvider>
            </CoreProvider>
        </PlatformProvider>
    </React.StrictMode>
);
