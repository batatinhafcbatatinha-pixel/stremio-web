// Copyright (C) 2017-2025 Smart code 203358507

import React from 'react';
import { flushSync } from 'react-dom';
import { Routes as RRoutes, Route as RRoute, useLocation, useNavigate, useNavigationType, matchPath, parsePath } from 'react-router';
import type { Location } from 'react-router';
import classnames from 'classnames';
import { useProfile, usePlatform } from 'stremio/common';
import { supportsViewTransitions } from 'stremio/common/Platform/device';
import { ShortcutsMuted } from 'stremio/common/Shortcuts';
import MiniPlayerContext, { type MiniPlayer } from 'stremio/common/MiniPlayer/MiniPlayerContext';
import routerPaths from './routerPaths';
import Route from './Route';
import RouteErrorBoundary from './RouteErrorBoundary';
import routes from 'stremio/routes';

type RouterPath = typeof routerPaths[number];
type CachedView = {
    key: string,
    location: Location,
    route: RouterPath,
};

const VIEW_COUNT = Math.max(...routerPaths.map((route) => route.view)) + 1;

const isPlayerView = (view: CachedView | null): view is CachedView => view !== null && view.route.id === 'player';

const getRouteForLocation = (location: Location) => {
    return routerPaths.find((route) => matchPath({ path: route.path, end: true }, location.pathname));
};

const getNextViews = (currentViews: (CachedView | null)[], location: Location) => {
    const route = getRouteForLocation(location);
    if (!route) {
        return currentViews;
    }

    return Array.from({ length: VIEW_COUNT }, (_, index) => {
        if (index < route.view) {
            return currentViews[index] || null;
        }

        if (index === route.view) {
            return {
                key: `${route.view}:${route.path}`,
                location,
                route,
            };
        }

        return null;
    });
};

const noop = () => undefined;

const Routes = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const navigationType = useNavigationType();
    const profile = useProfile();
    const { shell } = usePlatform();
    const previousAuthRef = React.useRef(profile.auth);
    const activeTransitionRef = React.useRef<ReturnType<Document['startViewTransition']> | null>(null);
    const [views, setViews] = React.useState<(CachedView | null)[]>(() => getNextViews([], location));
    // The player kept playing in a corner after leaving it (MiniPlayerContext).
    const [miniView, setMiniView] = React.useState<CachedView | null>(null);
    const viewsRef = React.useRef(views);
    viewsRef.current = views;
    const minimizeRequested = React.useRef(false);

    // The other screens download in the background once the first one is up.
    React.useEffect(() => {
        const start = () => routes.preloadRoutes();
        const timer = setTimeout(() => {
            if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(start, { timeout: 5000 });
            else start();
        }, 2500);
        return () => clearTimeout(timer);
    }, []);

    /**
     * Replaced onRouteChange with following useEffect:
     */
    React.useEffect(() => {
        // Handle redirect if user logs out
        if (previousAuthRef.current !== null && profile.auth === null) {
            previousAuthRef.current = profile.auth;
            setMiniView(null);
            navigate('/intro', { replace: true });
        }

        // Handle redirect if user is logged in on intro screen
        if (profile.auth !== null && location.pathname === '/intro') {
            navigate('/', { replace: true });
        }

        if (profile.auth === null && location.pathname === '/user-profiles') {
            navigate('/intro', { replace: true });
        }

        previousAuthRef.current = profile.auth;
    }, [location.pathname, profile.auth]);

    // Keyboard and remote: the element focused in each screen, given back when
    // returning to it (Back from a title went to nothing focused).
    const focusMemory = React.useRef(new Map<string, HTMLElement>());

    React.useLayoutEffect(() => {
        const topView = (list: (CachedView | null)[]) => list.filter((view): view is CachedView => view !== null).pop() ?? null;
        const updateViews = () => {
            const currentViews = viewsRef.current;
            const nextViews = getNextViews(currentViews, location);
            const leaving = topView(currentViews);
            const entering = topView(nextViews);
            const active = typeof document !== 'undefined' ? document.activeElement : null;
            if (leaving !== null && active instanceof HTMLElement && active !== document.body) {
                focusMemory.current.set(leaving.key, active);
            }
            if (entering !== null && leaving !== null && entering.key !== leaving.key) {
                const saved = focusMemory.current.get(entering.key);
                if (saved !== undefined) {
                    requestAnimationFrame(() => {
                        const now = document.activeElement;
                        if (saved.isConnected && (now === null || now === document.body)) {
                            saved.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
                        }
                    });
                }
            }
            const leavingPlayer = currentViews.find(isPlayerView) ?? null;
            if (nextViews.some(isPlayerView)) {
                // Back in a player (the box expanded, or another video opened):
                // the same view key, so the same mounted player.
                setMiniView(null);
            } else if (leavingPlayer !== null && nextViews !== currentViews &&
                (minimizeRequested.current || (typeof document !== 'undefined' && document.pictureInPictureElement))) {
                setMiniView(leavingPlayer);
            }
            minimizeRequested.current = false;
            setViews(nextViews);
        };

        if (
            navigationType === 'PUSH' &&
            supportsViewTransitions &&
            typeof document.startViewTransition === 'function' &&
            !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            document.documentElement.dataset.viewTransition = '';
            const transition = document.startViewTransition(() => flushSync(updateViews));
            activeTransitionRef.current = transition;
            // A newer navigation skips this one: that is expected, not an error.
            const ignore = () => undefined;
            transition.ready?.catch(ignore);
            transition.updateCallbackDone?.catch(ignore);
            transition.finished.catch(ignore).finally(() => {
                if (activeTransitionRef.current === transition) {
                    activeTransitionRef.current = null;
                    delete document.documentElement.dataset.viewTransition;
                }
            });
        } else {
            updateViews();
        }
    }, [location, navigationType]);

    const requestMinimize = React.useCallback(() => {
        minimizeRequested.current = true;
    }, []);

    const fullPlayer = React.useMemo<MiniPlayer>(() => ({
        minimized: false,
        requestMinimize,
        expand: noop,
        close: noop,
        replace: noop,
    }), [requestMinimize]);

    const miniLocation = miniView?.location ?? null;
    const miniPlayer = React.useMemo<MiniPlayer>(() => ({
        minimized: true,
        requestMinimize,
        expand: () => {
            if (miniLocation !== null) {
                navigate({ pathname: miniLocation.pathname, search: miniLocation.search });
            }
        },
        close: () => setMiniView(null),
        replace: (path: string) => {
            const { pathname = '/', search = '', hash = '' } = parsePath(path);
            setMiniView((view) => {
                if (view === null) return null;
                const nextLocation = { ...view.location, pathname, search, hash, key: `mini-${Date.now()}` };
                const route = getRouteForLocation(nextLocation);
                // Only another video fits in the box; anything else closes it.
                return route?.id === 'player' ? { ...view, location: nextLocation } : null;
            });
        },
    }), [requestMinimize, miniLocation, navigate]);

    const visibleViews = views.filter((view): view is CachedView => view !== null);
    const mini = miniView !== null && !visibleViews.some(isPlayerView) ? miniView : null;
    const rendered = visibleViews.map((view, index) => ({ view, focused: index === visibleViews.length - 1, minimized: false }));
    if (mini !== null) {
        // Last, like the full player, so it is the same element when it expands.
        rendered.push({ view: mini, focused: false, minimized: true });
    }

    return (
        <div className={classnames('routes-container', { 'mini-player-open': mini !== null, 'mini-player-native': mini !== null && shell.active })}>
            {
                rendered.map(({ view, focused, minimized }) => (
                    <RRoutes key={view.key} location={view.location}>
                        <RRoute
                            path={view.route.path}
                            element={
                                <MiniPlayerContext.Provider value={minimized ? miniPlayer : fullPlayer}>
                                    <ShortcutsMuted muted={minimized}>
                                        <RouteErrorBoundary resetKey={`${view.location.pathname}${view.location.search}`}>
                                            <Route component={view.route.element} focused={focused} minimized={minimized} />
                                        </RouteErrorBoundary>
                                    </ShortcutsMuted>
                                </MiniPlayerContext.Provider>
                            }
                        />
                    </RRoutes>
                ))
            }
        </div>
    );
};

export default Routes;
