// Copyright (C) 2017-2026 Smart code 203358507

import { Anime4kRenderer, RendererError } from './renderer';
import { loadModePasses } from './modes';

const { loadAnime4kMode } = require('stremio/common/anime4k');

// Anime4K in the browser: the official mpv shaders on the <video> frames
// with WebGL2, drawn on a canvas over the video. The desktop app keeps using
// mpv; TVs play through their own players (no frames to read).

export type Anime4kWebStatus = 'off' | 'loading' | 'on' | 'cors' | 'unsupported' | 'slow';

// WebGL can only read a video loaded with CORS: the patched HTMLVideo asks
// this before setting the source. Only the local streaming server (which
// answers with CORS) and the app's own origin are asked for it, and only with
// Anime4K on, so no other stream can break.
let corsServer: string | null = null;
export const setAnime4kStreamingServer = (url: string | null) => {
    try {
        corsServer = url ? new URL(url).origin : null;
    } catch {
        corsServer = null;
    }
};
if (typeof globalThis !== 'undefined') {
    (globalThis as Record<string, unknown>).stremioVideoCrossOrigin = (url: string) => {
        if (loadAnime4kMode() === 'off') return false;
        try {
            const origin = new URL(url, globalThis.location?.href).origin;
            return origin === corsServer || origin === globalThis.location?.origin;
        } catch {
            return false;
        }
    };
}

export const anime4kWebSupported = () => {
    try {
        return typeof document !== 'undefined' && document.createElement('canvas').getContext('webgl2') !== null;
    } catch {
        return false;
    }
};

const MAX_OUTPUT_WIDTH = 3840;
const SPEED_WINDOW_MS = 3000;
const SLOW_DROP_RATIO = 0.25;
const SLOW_WINDOWS = 2;

// Starts Anime4K on the <video> inside `container`; returns stop().
// (the <video> may only appear after the stream starts loading: waited for)
export const startAnime4kWeb = (container: HTMLElement, mode: string, onStatus: (status: Anime4kWebStatus, detail?: string) => void) => {
    const report = (status: Anime4kWebStatus, detail?: string) => {
        // For diagnosis in the console: the last state and why.
        (globalThis as Record<string, unknown>).anime4kWebStatus = detail ? `${status}: ${detail}` : status;
        onStatus(status, detail);
    };
    if (mode === 'off') {
        report('off');
        return () => undefined;
    }
    const found = container.querySelector('video');
    if (found) return startOn(found, container, mode, report);
    let stop: () => void = () => observer.disconnect();
    const observer = new MutationObserver(() => {
        const video = container.querySelector('video');
        if (!video) return;
        observer.disconnect();
        stop = startOn(video, container, mode, report);
    });
    observer.observe(container, { childList: true, subtree: true });
    report('loading', 'waiting for the video');
    return () => stop();
};

const startOn = (video: HTMLVideoElement, container: HTMLElement, mode: string, onStatus: (status: Anime4kWebStatus, detail?: string) => void) => {
    // The canvas sits right over the video, in the same box.
    const host = video.parentElement ?? container;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    let stopped = false;
    let renderer: Anime4kRenderer | null = null;
    let frameRequest: number | null = null;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });

    const restore = () => {
        canvas.remove();
        video.style.opacity = '';
    };

    const fail = (error: unknown) => {
        console.warn('[anime4k]', error);
        stop();
        if (error instanceof RendererError) onStatus(error.reason === 'cors' ? 'cors' : 'unsupported', error.message);
        else onStatus('unsupported', String((error as Error)?.message || error));
    };

    const draw = () => {
        if (stopped || !renderer || video.videoWidth === 0) return;
        const ratio = Math.min(window.devicePixelRatio || 1, MAX_OUTPUT_WIDTH / Math.max(1, host.clientWidth));
        const width = Math.max(1, Math.round(host.clientWidth * ratio));
        const height = Math.max(1, Math.round(host.clientHeight * ratio));
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        // object-fit: contain
        const scale = Math.min(width / video.videoWidth, height / video.videoHeight);
        const w = Math.round(video.videoWidth * scale);
        const h = Math.round(video.videoHeight * scale);
        try {
            renderer.render(video, { x: Math.round((width - w) / 2), y: Math.round((height - h) / 2), w, h });
        } catch (error) {
            fail(error);
        }
    };

    const schedule = () => {
        if (stopped) return;
        const withFrames = video as HTMLVideoElement & { requestVideoFrameCallback?: (callback: () => void) => number };
        if (typeof withFrames.requestVideoFrameCallback === 'function') {
            frameRequest = withFrames.requestVideoFrameCallback(() => {
                draw();
                schedule();
            });
        } else {
            frameRequest = window.requestAnimationFrame(() => {
                draw();
                schedule();
            });
        }
    };

    // A GPU that cannot keep up makes the video stutter: worse than no
    // Anime4K. Two windows in a row losing over a quarter of the frames
    // while playing turn it off for this video.
    let lastQuality: { dropped: number, total: number } | null = null;
    let slowWindows = 0;
    const checkSpeed = () => {
        if (stopped || typeof video.getVideoPlaybackQuality !== 'function') return;
        const quality = video.getVideoPlaybackQuality();
        const current = { dropped: quality.droppedVideoFrames, total: quality.totalVideoFrames };
        const previous = lastQuality;
        lastQuality = current;
        if (previous === null || video.paused || video.seeking) return;
        const total = current.total - previous.total;
        const dropped = current.dropped - previous.dropped;
        if (total < 10) return;
        slowWindows = dropped / total > SLOW_DROP_RATIO ? slowWindows + 1 : 0;
        if (slowWindows >= SLOW_WINDOWS) {
            stop();
            onStatus('slow');
        }
    };
    const speedTimer = window.setInterval(checkSpeed, SPEED_WINDOW_MS);

    // Paused: new pictures come from seeking, and the size can change.
    const redraw = () => window.requestAnimationFrame(draw);
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(redraw) : null;

    const stop = () => {
        if (stopped) return;
        stopped = true;
        window.clearInterval(speedTimer);
        const withFrames = video as HTMLVideoElement & { cancelVideoFrameCallback?: (id: number) => void };
        if (frameRequest !== null) {
            if (typeof withFrames.cancelVideoFrameCallback === 'function') withFrames.cancelVideoFrameCallback(frameRequest);
            window.cancelAnimationFrame(frameRequest);
        }
        video.removeEventListener('seeked', redraw);
        video.removeEventListener('loadeddata', redraw);
        resize?.disconnect();
        renderer?.dispose();
        renderer = null;
        restore();
    };

    onStatus('loading');
    loadModePasses(mode).then((passes) => {
        if (stopped) return;
        try {
            renderer = new Anime4kRenderer(canvas);
            renderer.setPasses(passes);
        } catch (error) {
            fail(error);
            return;
        }
        video.insertAdjacentElement('afterend', canvas);
        video.style.opacity = '0';
        video.addEventListener('seeked', redraw);
        video.addEventListener('loadeddata', redraw);
        resize?.observe(host);
        draw();
        if (!stopped) {
            onStatus('on');
            schedule();
        }
    }, fail);

    return stop;
};
