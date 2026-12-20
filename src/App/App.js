// Copyright (C) 2017-2023 Smart code 203358507

require('spatial-navigation-polyfill');
const { installFocusMemory, installFocusRecovery, watchInitialFocus } = require('stremio/common/tvFocus');
const { installTvRowNav } = require('stremio/common/tvRowNav');
const { installTvScrollReveal } = require('stremio/common/tvScrollReveal');
const { languageToApply } = require('stremio/common/deviceLanguage');
const { onHomeBack } = require('stremio/common/tvHomeBack');
const { installTvExternalLinks } = require('stremio/common/Platform/tvOpenExternal');
const { loadAnimations, applyAnimations } = require('stremio/common/animations');
const { registerVoice } = require('stremio/common/tvVoice');
const React = require('react');
const PropTypes = require('prop-types');
const { useTranslation } = require('react-i18next');
const { useNavigate, useLocation, createPath } = require('react-router');
const { applyTheme, resolveThemeId } = require('stremio/themes');
const { default: useNow } = require('stremio/common/useNow');
const ThemeScene = require('stremio/themes/ThemeScene');
const { savePendingParty } = require('stremio/routes/Player/watchParty');
const { useCore } = require('stremio/core');
const { Routes, useGoBack } = require('stremio-router');
const { Chromecast, ServicesProvider, GamepadProvider } = require('stremio/services');
const { default: ExtensionsRuntime } = require('./ExtensionsRuntime');
const DeviceSyncRuntime = require('./DeviceSyncRuntime');
const LiveTvAddonRuntime = require('./LiveTvAddonRuntime');
const { FullscreenProvider, ToastProvider, TooltipProvider, ShortcutsProvider, DiscordProvider, CONSTANTS, useBinaryState, useProfile, withCoreSuspender, usePlatform } = require('stremio/common');
const SearchParamsHandler = require('./SearchParamsHandler');
const DeepLinkHandler = require('./DeepLinkHandler');
const { default: ShellOpenHandler } = require('./ShellOpenHandler');
const { default: UpdaterBanner } = require('./UpdaterBanner');
const { default: ShortcutsModal } = require('./ShortcutsModal');
const { default: GamepadModal } = require('./GamepadModal');
const { default: ProfileSessionGate } = require('./ProfileSessionGate');
const { default: useInterfaceScale } = require('./useInterfaceScale');
const { TIZEN_REMOTE_KEYS, isRemoteBack } = require('stremio/common/Shortcuts/keyboard');
const isModalOpen = require('stremio/common/isModalOpen');
const { isTV } = require('stremio/common/Platform/device');

// Tizen only delivers media, color and number keys to apps that register them.
const registerTizenRemoteKeys = () => {
    const inputDevice = globalThis.tizen?.tvinputdevice;
    if (!inputDevice) return;
    const supported = new Set(inputDevice.getSupportedKeys().map(({ name }) => name));
    const keys = TIZEN_REMOTE_KEYS.filter((name) => supported.has(name));
    try {
        inputDevice.registerKeyBatch(keys);
    } catch (_error) {
        keys.forEach((name) => {
            try {
                inputDevice.registerKey(name);
            } catch (e) {
                console.warn('Tizen key not registered', name, e);
            }
        });
    }
};
const styles = require('./styles');

const ProtectedRoutes = withCoreSuspender(Routes);
const NAVIGATE_TABS_ROUTES = ['/', '/discover', '/library', '/calendar', '/addons', '/settings'];

const ThemeSync = React.memo(({ interfaceTheme, hasPremium }) => {
    const now = useNow(true, 60000);
    const appliedTheme = React.useRef();

    React.useEffect(() => {
        const date = new Date(now);
        const id = resolveThemeId(interfaceTheme, hasPremium, date);
        if (id === appliedTheme.current) return;
        applyTheme(id, date);
        appliedTheme.current = id;
    }, [interfaceTheme, hasPremium, now]);

    return null;
});

ThemeSync.propTypes = {
    interfaceTheme: PropTypes.string,
    hasPremium: PropTypes.bool.isRequired,
};

const App = () => {
    const core = useCore();
    const profile = useProfile();
    const changeInterfaceScale = useInterfaceScale(profile);
    const { i18n } = useTranslation();
    const { shell } = usePlatform();
    const location = useLocation();
    const navigate = useNavigate();
    const goBack = useGoBack();
    const locationPath = createPath(location);
    const previousPathRef = React.useRef(locationPath);
    const [gamepadSupportEnabled, setGamepadSupportEnabled] = React.useState(false);
    const services = React.useMemo(() => {
        return {
            chromecast: new Chromecast(),
        };
    }, []);
    const [shortcutModalOpen,, closeShortcutsModal, toggleShortcutModal] = useBinaryState(false);
    const [gamepadModalOpen,, closeGamepadModal, toggleGamepadModal] = useBinaryState(false);

    const inPlayer = locationPath.startsWith('/player');
    const onShortcut = React.useCallback((name, combo, key) => {
        // In the player, number keys jump through the video (TV remotes).
        if (inPlayer && (name === 'navigateTabs' || name === 'navigateSearch')) {
            return;
        }
        switch (name) {
            case 'interfaceScale':
                changeInterfaceScale(['decrease', 'increase', 'reset'][combo]);
                break;
            case 'shortcuts':
                toggleShortcutModal();
                break;
            case 'gamepadGuide':
                toggleGamepadModal();
                break;
            case 'navigateSearch':
                navigate('/search');
                break;
            case 'navigateTabs': {
                const index = Number(key) - 1;
                if (index >= 0 && index < NAVIGATE_TABS_ROUTES.length)
                    navigate(NAVIGATE_TABS_ROUTES[index]);
                break;
            }
            case 'navigateHistory':
                if (combo === 0) {
                    goBack();
                } else {
                    navigate(1);
                }
                break;
        }
    }, [toggleShortcutModal, toggleGamepadModal, changeInterfaceScale, navigate, goBack, inPlayer]);

    React.useEffect(() => {
        registerTizenRemoteKeys();
        registerVoice();
        // 10-foot UI: styles read this class to grow text and focus rings.
        document.documentElement.classList.toggle('tv', isTV);
        applyAnimations(loadAnimations(isTV));
        if (!isTV) return undefined;
        const uninstall = [installTvRowNav(), installTvScrollReveal(), installTvExternalLinks(), installFocusMemory(), installFocusRecovery()];
        return () => uninstall.forEach((fn) => fn());
    }, []);

    // A watch party invite opened on a title page: the next video joins the room.
    React.useEffect(() => {
        try {
            savePendingParty(window.location.hash, window.sessionStorage);
        } catch {
            // sessionStorage unavailable
        }
    }, [locationPath]);

    // TV: each screen opens with something focused (retries while content loads).
    React.useEffect(() => {
        if (!isTV || inPlayer) return undefined;
        return watchInitialFocus();
    }, [locationPath, inPlayer]);

    // Remote Back outside the player goes back (the player handles it as Escape).
    React.useEffect(() => {
        if (inPlayer) return undefined;
        const onKeyDown = (event) => {
            if (isRemoteBack(event) && !event.defaultPrevented && !isModalOpen()) {
                event.preventDefault();
                // The Home has nothing before it: to its top, then exit.
                if (isTV && (location.pathname === '/' || location.pathname === '/board')) {
                    onHomeBack();
                    return;
                }
                goBack();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [inPlayer, goBack, location.pathname]);

    React.useEffect(() => {
        const prevPath = previousPathRef.current;
        previousPathRef.current = locationPath;
        if (prevPath !== locationPath) {
            core.transport.analytics({
                event: 'LocationPathChanged',
                args: { prevPath }
            });
        }
    }, [locationPath, core.transport]);

    React.useEffect(() => {
        const onChromecastStateChange = () => {
            if (services.chromecast.active) {
                services.chromecast.transport.setOptions({
                    receiverApplicationId: CONSTANTS.CHROMECAST_RECEIVER_APP_ID,
                    autoJoinPolicy: chrome.cast.AutoJoinPolicy.PAGE_SCOPED,
                    resumeSavedSession: false,
                    language: null,
                    androidReceiverCompatible: true
                });
            }
        };
        services.chromecast.on('stateChanged', onChromecastStateChange);
        services.chromecast.start();

        window.services = services;
        return () => {
            services.chromecast.stop();
            services.chromecast.off('stateChanged', onChromecastStateChange);
        };
    }, [services]);

    // First run on a device: its own language instead of the default English.
    React.useEffect(() => {
        if (typeof profile.settings?.interfaceLanguage !== 'string') return;
        const language = languageToApply(profile.settings.interfaceLanguage, navigator.language);
        if (language === null) return;
        core.transport.dispatch({
            action: 'Ctx',
            args: { action: 'UpdateSettings', args: { ...profile.settings, interfaceLanguage: language } },
        });
    }, [typeof profile.settings?.interfaceLanguage === 'string']);

    React.useEffect(() => {
        if (typeof profile.settings?.interfaceLanguage === 'string') {
            i18n.changeLanguage(profile.settings.interfaceLanguage);
        }

        if (typeof profile.settings?.gamepadSupport === 'boolean') {
            setGamepadSupportEnabled(profile.settings.gamepadSupport);
        }

        if (profile.settings?.quitOnClose && shell.state.windowClosed) {
            shell.send('quit');
        }
    }, [profile.settings, i18n, shell]);

    React.useEffect(() => {
        const syncWithAPI = () => {
            if (!navigator.onLine) return;

            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'PullAddonsFromAPI'
                }
            });
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'PullUserFromAPI',
                    args: {}
                }
            });
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'SyncLibraryWithAPI'
                }
            });
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'PullNotifications'
                }
            });
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'RemoteConfig',
                    args: {
                        action: 'Pull'
                    }
                }
            });
        };

        if (window.stremio_server_ipc_key) {
            core.transport.dispatch({
                action: 'StreamingServer',
                args: {
                    action: 'SetIpcKey',
                    args: window.stremio_server_ipc_key,
                },
            });
        }

        syncWithAPI();
        window.addEventListener('focus', syncWithAPI);
        window.addEventListener('online', syncWithAPI);

        return () => {
            window.removeEventListener('focus', syncWithAPI);
            window.removeEventListener('online', syncWithAPI);
        };
    }, [core.transport]);

    return (
        <ServicesProvider services={services}>
            <ThemeScene />
            <ToastProvider className={styles['toasts-container']}>
                <TooltipProvider className={styles['tooltip-container']}>
                    <GamepadProvider enabled={gamepadSupportEnabled} onGuide={toggleGamepadModal}>
                        <ShortcutsProvider onShortcut={onShortcut}>
                            <FullscreenProvider>
                                <DiscordProvider>
                                    {
                                        shortcutModalOpen && <ShortcutsModal onClose={closeShortcutsModal}/>
                                    }
                                    {
                                        gamepadModalOpen && <GamepadModal onClose={closeGamepadModal}/>
                                    }
                                    <ExtensionsRuntime />
                                    <DeviceSyncRuntime />
                                    <LiveTvAddonRuntime />
                                    <ThemeSync interfaceTheme={profile.settings?.interfaceTheme} hasPremium={profile.hasPremium} />
                                    <SearchParamsHandler />
                                    <DeepLinkHandler />
                                    <ShellOpenHandler />
                                    <UpdaterBanner className={styles['updater-banner-container']} />
                                    <ProfileSessionGate>
                                        <ProtectedRoutes />
                                    </ProfileSessionGate>
                                </DiscordProvider>
                            </FullscreenProvider>
                        </ShortcutsProvider>
                    </GamepadProvider>
                </TooltipProvider>
            </ToastProvider>
        </ServicesProvider>
    );
};

module.exports = withCoreSuspender(App);
