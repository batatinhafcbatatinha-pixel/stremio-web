// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useRef } from 'react';
import { extensionHost } from 'stremio/common/extensions';

// What the player shows to Stremio Extensions (each part only with its
// permission, checked in the host). Times go out in seconds.

type Args = {
    time: number | null, // ms
    duration: number | null, // ms
    paused: boolean | null,
    meta: { id: string, type: string, name: string } | null,
    videoId: string | null,
    seriesInfo: { season: number, episode: number } | null,
    play: () => void,
    pause: () => void,
    seek: (ms: number) => void,
    addExtraSubtitlesTracks: (tracks: unknown[]) => void,
};

const seconds = (ms: number | null) => ms === null || !Number.isFinite(ms) ? null : Math.round(ms) / 1000;

const TIME_EVENT_MS = 1000;

// Season and episode: from the core, or from an id like "tt0903747:1:3".
const episodeOf = (videoId: string | null, seriesInfo: Args['seriesInfo']) => {
    if (seriesInfo) return { season: seriesInfo.season, episode: seriesInfo.episode };
    const match = videoId ? /:(\d+):(\d+)$/.exec(videoId) : null;
    return match ? { season: Number(match[1]), episode: Number(match[2]) } : { season: null, episode: null };
};

const describe = ({ meta, videoId, seriesInfo }: Args) => meta === null ? null : {
    id: meta.id,
    type: meta.type,
    name: meta.name,
    videoId,
    ...episodeOf(videoId, seriesInfo),
};

const useExtensionsBridge = (args: Args) => {
    const latest = useRef(args);
    latest.current = args;

    useEffect(() => {
        const current = () => describe(latest.current);
        const unprovide = [
            extensionHost.provide('player', {
                getState: () => ({
                    time: seconds(latest.current.time),
                    duration: seconds(latest.current.duration),
                    paused: latest.current.paused,
                }),
                play: () => latest.current.play(),
                pause: () => latest.current.pause(),
                seek: (value) => latest.current.seek(value * 1000),
            }),
            extensionHost.provide('meta', { current }),
            extensionHost.provide('subtitles', {
                add: (track, extensionName) => latest.current.addExtraSubtitlesTracks([{
                    id: `EXT_${track.url}`,
                    lang: track.lang,
                    label: track.label,
                    origin: extensionName,
                    url: track.url,
                    embedded: false,
                }]),
            }),
        ];
        return () => unprovide.forEach((fn) => fn());
    }, []);

    // Time once per second (not per frame).
    const lastTime = useRef(0);
    useEffect(() => {
        if (args.time === null) return;
        const now = Date.now();
        if (now - lastTime.current < TIME_EVENT_MS) return;
        lastTime.current = now;
        extensionHost.emit('player.time', { time: seconds(args.time), duration: seconds(args.duration) });
    }, [args.time, args.duration]);

    useEffect(() => {
        if (args.paused !== null) extensionHost.emit('player.state', { paused: args.paused });
    }, [args.paused]);

    const metaKey = args.meta ? `${args.meta.id}|${args.videoId ?? ''}` : null;
    useEffect(() => {
        if (metaKey !== null) extensionHost.emit('meta.change', describe(latest.current));
    }, [metaKey]);
};

export const emitPlayerEnded = () => extensionHost.emit('player.ended', null);

export default useExtensionsBridge;
