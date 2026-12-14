// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');

// The first screens (home, intro, profiles) come with the app; the others are
// downloaded when opened, and in the background once the home is on screen
// (preloadRoutes). Loading all of them up front left the page blank for seconds.
const Board = require('./Board');
const Intro = require('./Intro');
const NotFound = require('./NotFound');
const { default: UserProfiles } = require('./UserProfiles');

const loaders = {
    Addons: () => import(/* webpackChunkName: "route-addons" */ './Addons'),
    Discover: () => import(/* webpackChunkName: "route-discover" */ './Discover'),
    Library: () => import(/* webpackChunkName: "route-library" */ './Library'),
    Calendar: () => import(/* webpackChunkName: "route-calendar" */ './Calendar'),
    Details: () => import(/* webpackChunkName: "route-details" */ './Details'),
    Search: () => import(/* webpackChunkName: "route-search" */ './Search'),
    Settings: () => import(/* webpackChunkName: "route-settings" */ './Settings'),
    Player: () => import(/* webpackChunkName: "route-player" */ './Player'),
    ManageProfiles: () => import(/* webpackChunkName: "route-manage-profiles" */ './ManageProfiles'),
    Downloads: () => import(/* webpackChunkName: "route-downloads" */ './Downloads'),
};

// CommonJS modules (module.exports = Component) and ES ones (export default).
const component = (module) => module && typeof module === 'object' && 'default' in module ? module.default && module.default.default ? module.default.default : module.default : module;

const lazyRoute = (load) => React.lazy(() => load().then((module) => ({ default: component(module) })));

let preloaded = false;
const preloadRoutes = () => {
    if (preloaded) return;
    preloaded = true;
    // Most used first; one at a time so they do not compete with the home.
    const order = ['Details', 'Player', 'Search', 'Discover', 'Library', 'Settings', 'Addons', 'Calendar', 'Downloads', 'ManageProfiles'];
    order.reduce((chain, name) => chain.then(() => loaders[name]().catch(() => undefined)), Promise.resolve());
};

module.exports = {
    Addons: lazyRoute(loaders.Addons),
    Discover: lazyRoute(loaders.Discover),
    Library: lazyRoute(loaders.Library),
    Calendar: lazyRoute(loaders.Calendar),
    Details: lazyRoute(loaders.Details),
    Search: lazyRoute(loaders.Search),
    Settings: lazyRoute(loaders.Settings),
    Player: lazyRoute(loaders.Player),
    ManageProfiles: lazyRoute(loaders.ManageProfiles),
    Downloads: lazyRoute(loaders.Downloads),
    Board,
    NotFound,
    Intro,
    UserProfiles,
    preloadRoutes,
};
