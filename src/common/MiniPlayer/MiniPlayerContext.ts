// Copyright (C) 2017-2026 Smart code 203358507

// The mini player: leaving the player through its mini player button (or
// while the browser's picture-in-picture is open) keeps it playing in a small
// box in a corner while the rest of the app is used. The router keeps the
// player mounted (the same component, so the video never restarts); the
// player learns here whether it is the box and how to leave it.

import React from 'react';

export type MiniPlayer = {
    // The player is the box over another screen.
    minimized: boolean,
    // Asks the router to keep the player as the box on the next navigation
    // away from it (the caller then goes back).
    requestMinimize: () => void,
    // Back to the full player.
    expand: () => void,
    // Stops and removes the box.
    close: () => void,
    // The box moves to another video (next episode, next source) without
    // touching the screen in use. path: a route path, like /player/...
    replace: (path: string) => void,
};

const noop = () => undefined;

const MiniPlayerContext = React.createContext<MiniPlayer>({
    minimized: false,
    requestMinimize: noop,
    expand: noop,
    close: noop,
    replace: noop,
});

export const useMiniPlayer = () => React.useContext(MiniPlayerContext);

export default MiniPlayerContext;
