// Copyright (C) 2017-2026 Smart code 203358507

// Draws the animated scene of the current theme (if it has one) behind the
// app. Hidden in the player, where the video covers it anyway.

const React = require('react');
const { SCENE_ATTRIBUTE } = require('./themeSpec');
const LeafVillage = require('./scenes/LeafVillage');
const { isTV } = require('stremio/common/Platform/device');

const SCENES = { 'vila-da-folha': LeafVillage };

const readScene = () => document.documentElement.getAttribute(SCENE_ATTRIBUTE);
const inPlayer = () => window.location.hash.startsWith('#/player');

const ThemeScene = () => {
    const [scene, setScene] = React.useState(readScene);
    const [hidden, setHidden] = React.useState(inPlayer);

    React.useEffect(() => {
        const observer = new MutationObserver(() => setScene(readScene()));
        observer.observe(document.documentElement, { attributes: true, attributeFilter: [SCENE_ATTRIBUTE] });
        const onHashChange = () => setHidden(inPlayer());
        window.addEventListener('hashchange', onHashChange);
        return () => {
            observer.disconnect();
            window.removeEventListener('hashchange', onHashChange);
        };
    }, []);

    const Scene = scene !== null ? SCENES[scene] : undefined;
    if (!Scene || hidden) return null;
    return <Scene tv={isTV} />;
};

module.exports = ThemeScene;
