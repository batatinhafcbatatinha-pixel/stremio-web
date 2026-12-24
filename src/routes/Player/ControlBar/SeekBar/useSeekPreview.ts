// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { STRIP_OFFSETS, STRIP_PREFETCH_OFFSETS } from './stripOffsets';

const { fetchThumbnail, storedThumbnail, frameTime } = require('./fetchThumbnail') as {
    fetchThumbnail: (url: string, signal: AbortSignal | undefined, companion: string | null, grid?: boolean) => Promise<string>,
    storedThumbnail: (url: string) => Promise<string | null>,
    frameTime: (src: string | undefined) => number | null,
};
const { companionServiceUrl } = require('../../companionService') as { companionServiceUrl: (streamingServerUrl: string | null) => string | null };
const { buildThumbnailUrlFactory, toBucket, warmupBuckets, BUCKET_MS } = require('./seekPreviewUrl') as {
    buildThumbnailUrlFactory: (stream: object | null, streamingServerUrl: string | null) => ((seconds: number) => string) | null,
    toBucket: (time: number) => number,
    warmupBuckets: (durationMs: number, maxCount: number) => number[],
    BUCKET_MS: number,
};

// Seek preview thumbnails ("Netflix style").
//
// Frames are extracted on demand by the streaming server endpoint
// `GET /thumb.jpg?from=<mediaURL>&at=<seconds>` (ffmpeg, one frame), or the
// path form `GET /<infoHash>/<fileIdx>/thumb.jpg?at=<seconds>` for torrents.
// While the video plays, a grid of frames over the whole timeline loads in the
// background (warm-up), so hovering shows the nearest one at once while the
// exact frame loads. Torrents get a smaller grid, later: every frame makes the
// engine download pieces at that position. Requests are debounced, serialized
// (one in flight, the frame under the pointer first) and cached.
//
// The server returns full resolution JPEGs (up to 4K). They are downscaled to
// 384 px before caching (fetchThumbnail.js), so the cache stays small on TVs.

type Props = {
    stream: object | null,
    streamingServerUrl: string | null,
    time: number | null,
    duration?: number | null,
    enabled: boolean,
    // Keyboard / remote seeking moves in one direction: fetch the next frames ahead of time.
    prefetch?: boolean,
    // Keyboard / remote: also load the scenes one step before and after
    // (milliseconds), shown beside the current one.
    stripStep?: number | null,
    // The video is playing smoothly: load the background grid.
    warm?: boolean,
    // Playback position and arrow step (milliseconds): the grid loads the
    // scenes the remote reaches first, around the playhead, before the rest.
    playhead?: number | null,
    nearStep?: number | null,
};

type Preview = {
    src: string | null,
    time: number,
    exact: boolean,
};

const DEBOUNCE_MS = 60;
const REQUEST_TIMEOUT_MS = 20000;
// A source that is just slow (≈9 s a frame from abroad) is not broken: a
// request that runs out of time is not a failure; the next one waits longer.
const MAX_REQUEST_TIMEOUT_MS = 60000;
const MAX_CACHE_ENTRIES = 700;
const MAX_CONSECUTIVE_FAILURES = 3;
// A stand-in frame farther than this is usually another scene: show none.
const NEAREST_MAX_DISTANCE_MS = 10000;
const PREFETCH_AHEAD = 2;
// One frame every 10 s (warmupBuckets' spacing) up to this many, so a frame
// of the same scene is there wherever the finger lands.
const WARMUP_FRAMES = 600;
const WARMUP_FRAMES_TORRENT = 600;
const WARMUP_DELAY_MS = 3000;
const WARMUP_DELAY_TORRENT_MS = 5000;
// Background frames that fail are skipped; a few in a row stop the grid
// without turning off the preview under the pointer.
const MAX_WARMUP_FAILURES = 3;
// Grid requests in parallel for direct links (each frame takes ~1-3 s on the
// server). Torrents get none beside the main slot: every frame downloads
// pieces at its position, and parallel ones share the same bandwidth.
const WARMUP_SLOTS = 3;
const WARMUP_SLOTS_TORRENT = 0;
// Once a torrent's frames come back fast (its pieces are on disk), it gets
// the parallel slots too; when they slow down again, it goes back to one.
const FAST_FRAME_MS = 1500;
const RECENT_FRAMES = 6;
// Remote strip: once the current scene is in, its neighbours load in
// parallel, torrents included. One by one, a torrent took ~12 s to fill the
// strip on a Samsung TV (each frame ~1.5-2 s, mostly fixed cost per request).
const STRIP_SLOTS = 2;
// Arrow steps around the playhead loaded before the grid: ahead, then behind.
const NEAR_AHEAD = 12;
const NEAR_BEHIND = 6;

const isTorrent = (stream: object | null) => stream !== null && typeof (stream as { infoHash?: unknown }).infoHash === 'string';

const useSeekPreview = ({ stream, streamingServerUrl, time, duration = null, enabled, prefetch = false, stripStep = null, warm = false, playhead = null, nearStep = null }: Props) => {
    const buildUrl = useMemo(() => buildThumbnailUrlFactory(stream, streamingServerUrl), [stream, streamingServerUrl]);
    const [failed, setFailed] = useState(false);
    const [version, setVersion] = useState(0);
    const cacheRef = useRef(new Map<number, string>());
    const wantedRef = useRef<number | null>(null);
    const inFlightRef = useRef<{ bucket: number, prefetch: boolean, abort: () => void, detached?: boolean } | null>(null);
    const detachedAbortRef = useRef<(() => void) | null>(null);
    const timeRef = useRef<number | null>(null);
    const deltaRef = useRef(0);
    const prefetchRef = useRef(prefetch);
    prefetchRef.current = prefetch;
    const stripStepRef = useRef(stripStep);
    stripStepRef.current = stripStep;
    const durationRef = useRef(duration);
    durationRef.current = duration;
    const playheadRef = useRef(playhead);
    playheadRef.current = playhead;
    const nearStepRef = useRef(nearStep);
    nearStepRef.current = nearStep;
    const torrent = useMemo(() => isTorrent(stream), [stream]);
    const warmupMax = torrent ? WARMUP_FRAMES_TORRENT : WARMUP_FRAMES;
    const torrentRef = useRef(torrent);
    torrentRef.current = torrent;
    const recentMsRef = useRef<number[]>([]);
    const slotsFor = () => {
        if (!torrentRef.current) return WARMUP_SLOTS;
        const recent = recentMsRef.current;
        if (recent.length < 3) return WARMUP_SLOTS_TORRENT;
        const sorted = recent.slice().sort((a, b) => a - b);
        return sorted[Math.floor(sorted.length / 2)] < FAST_FRAME_MS ? WARMUP_SLOTS : WARMUP_SLOTS_TORRENT;
    };
    const noteDuration = (ms: number) => {
        recentMsRef.current = recentMsRef.current.concat(ms).slice(-RECENT_FRAMES);
    };
    const warmup = useMemo(() => duration !== null && Number.isFinite(duration) ? warmupBuckets(duration as number, warmupMax) : [], [duration, warmupMax]);
    const [warming, setWarming] = useState(false);
    const warmupRef = useRef<number[]>([]);
    warmupRef.current = warming ? warmup : [];
    // Grid buckets stay cached: hover frames are evicted first.
    const warmupSetRef = useRef(new Set<number>());
    warmupSetRef.current = new Set(warmup);
    const warmupSkipRef = useRef(new Set<number>());
    const warmupFailuresRef = useRef(0);
    // Request slots just for the grid, beside the one for the frame under the pointer.
    const warmInFlightRef = useRef(new Map<number, () => void>());
    // Which of those slots hold a strip neighbour (not a grid frame).
    const stripInFlightRef = useRef(new Set<number>());
    const failuresRef = useRef(0);
    const timeoutMsRef = useRef(REQUEST_TIMEOUT_MS);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const buildUrlRef = useRef(buildUrl);
    buildUrlRef.current = buildUrl;
    const companionRef = useRef<string | null>(null);
    companionRef.current = useMemo(() => companionServiceUrl(streamingServerUrl), [streamingServerUrl]);

    const clearCache = useCallback(() => {
        cacheRef.current.forEach((src) => URL.revokeObjectURL(src));
        cacheRef.current.clear();
    }, []);

    const store = useCallback((bucket: number, src: string) => {
        const cache = cacheRef.current;
        cache.set(bucket, src);
        while (cache.size > MAX_CACHE_ENTRIES) {
            let oldest: number | undefined;
            for (const key of cache.keys()) {
                if (!warmupSetRef.current.has(key)) {
                    oldest = key;
                    break;
                }
            }
            if (oldest === undefined) {
                oldest = cache.keys().next().value as number;
            }
            const oldestSrc = cache.get(oldest);
            if (typeof oldestSrc === 'string') {
                URL.revokeObjectURL(oldestSrc);
            }
            cache.delete(oldest);
        }
    }, []);

    // Scenes the remote reaches first, on a grid of the arrow step (so the
    // set barely changes while the video plays): ahead first, then behind.
    const nearPlayhead = (): number[] => {
        const head = playheadRef.current;
        const step = nearStepRef.current;
        const duration = durationRef.current;
        if (head === null || !Number.isFinite(head) || step === null || !(step > 0)) {
            return [];
        }
        const anchor = Math.round(head / step) * step;
        const buckets: number[] = [];
        for (let k = 1; k <= NEAR_AHEAD; k++) {
            const targets = k <= NEAR_BEHIND ? [anchor + k * step, anchor - k * step] : [anchor + k * step];
            targets
                .filter((target) => target >= 0 && (duration === null || !Number.isFinite(duration) || target < duration))
                .forEach((target) => buckets.push(toBucket(target)));
        }
        return buckets;
    };
    // Background candidates in order: near the playhead, then the grid.
    const gridCandidates = (): number[] => warmupRef.current.length > 0 ? nearPlayhead().concat(warmupRef.current) : [];

    const nextTarget = useCallback((): { bucket: number, prefetch: boolean } | null => {
        const wanted = wantedRef.current;
        const cache = cacheRef.current;
        const nextWarmup = () => {
            if (warmupFailuresRef.current >= MAX_WARMUP_FAILURES) {
                return null;
            }
            const bucket = gridCandidates().find((item) => !cache.has(item) && !warmupSkipRef.current.has(item) && !warmInFlightRef.current.has(item));
            return bucket === undefined ? null : { bucket, prefetch: true };
        };
        if (wanted === null) {
            return nextWarmup();
        }
        if (!cache.has(wanted)) {
            return { bucket: wanted, prefetch: false };
        }
        const time = timeRef.current;
        const delta = deltaRef.current;
        const duration = durationRef.current;
        const step = stripStepRef.current;
        if (time !== null && step !== null && step > 0) {
            // Nearest scenes first: one step each side, then two.
            for (const target of STRIP_PREFETCH_OFFSETS.map((offset) => time + offset * step)) {
                if (target < 0 || duration !== null && Number.isFinite(duration) && target >= duration) {
                    continue;
                }
                const bucket = toBucket(target);
                if (!cache.has(bucket) && !warmInFlightRef.current.has(bucket)) {
                    return { bucket, prefetch: true };
                }
            }
        }
        if (prefetchRef.current && time !== null && delta !== 0) {
            for (let step = 1; step <= PREFETCH_AHEAD; step++) {
                const target = time + step * delta;
                if (target < 0 || duration !== null && Number.isFinite(duration) && target >= duration) {
                    break;
                }
                const bucket = toBucket(target);
                if (!cache.has(bucket)) {
                    return { bucket, prefetch: true };
                }
            }
        }
        return nextWarmup();
    }, []);

    const pump = useCallback(() => {
        const build = buildUrlRef.current;
        if (build === null || inFlightRef.current !== null) {
            return;
        }
        const target = nextTarget();
        if (target === null) {
            return;
        }
        const { bucket } = target;

        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        let timedOut = false;
        const timeout = setTimeout(() => {
            timedOut = true;
            controller?.abort();
        }, timeoutMsRef.current);
        const request: { bucket: number, prefetch: boolean, abort: () => void, detached?: boolean } = { bucket, prefetch: target.prefetch, abort: () => controller?.abort() };
        inFlightRef.current = request;
        const started = performance.now();
        const atSeconds = Math.round((bucket + BUCKET_MS / 2) / 1000);
        fetchThumbnail(build(atSeconds), controller?.signal, companionRef.current, target.prefetch)
            .then((src) => {
                if (request.detached && !cacheRef.current.has(bucket)) {
                    // Finished in the background after the user moved on.
                    store(bucket, src);
                    setVersion((value) => value + 1);
                    return;
                }
                if (inFlightRef.current !== request || cacheRef.current.has(bucket)) {
                    URL.revokeObjectURL(src);
                    return;
                }
                noteDuration(performance.now() - started);
                if (request.prefetch) {
                    warmupFailuresRef.current = 0;
                } else {
                    failuresRef.current = 0;
                }
                store(bucket, src);
                setVersion((value) => value + 1);
            })
            .catch(() => {
                if (inFlightRef.current !== request) {
                    return;
                }
                if (timedOut) {
                    // Still loading, not broken: ask again with more time.
                    timeoutMsRef.current = Math.min(timeoutMsRef.current * 1.5, MAX_REQUEST_TIMEOUT_MS);
                    return;
                }
                if (request.prefetch) {
                    warmupSkipRef.current.add(bucket);
                    warmupFailuresRef.current += 1;
                    return;
                }
                failuresRef.current += 1;
                if (failuresRef.current >= MAX_CONSECUTIVE_FAILURES) {
                    setFailed(true);
                }
            })
            .finally(() => {
                clearTimeout(timeout);
                if (request.detached) {
                    if (warmInFlightRef.current.get(bucket) === request.abort) warmInFlightRef.current.delete(bucket);
                    pump();
                    warmPump();
                    return;
                }
                if (inFlightRef.current === request) {
                    inFlightRef.current = null;
                    if (failuresRef.current < MAX_CONSECUTIVE_FAILURES) {
                        pump();
                        warmPump();
                    }
                }
            });
    }, []);

    // Strip neighbours still missing, nearest first; none until the current
    // scene is in, so it never shares the server with them.
    const stripNeighbours = (): number[] => {
        const wanted = wantedRef.current;
        const time = timeRef.current;
        const step = stripStepRef.current;
        const duration = durationRef.current;
        const cache = cacheRef.current;
        if (wanted === null || !cache.has(wanted) || time === null || step === null || !(step > 0)) {
            return [];
        }
        return STRIP_PREFETCH_OFFSETS
            .map((offset) => time + offset * step)
            .filter((target) => target >= 0 && (duration === null || !Number.isFinite(duration) || target < duration))
            .map(toBucket)
            .filter((bucket) => !cache.has(bucket));
    };

    const warmPump = useCallback(() => {
        const build = buildUrlRef.current;
        const slots = warmInFlightRef.current;
        const limit = () => stripNeighbours().length > 0 ? Math.max(slotsFor(), STRIP_SLOTS) : slotsFor();
        while (build !== null && slots.size < limit() && warmupFailuresRef.current < MAX_WARMUP_FAILURES) {
            const cache = cacheRef.current;
            const busy = inFlightRef.current?.bucket;
            const free = (item: number) => !slots.has(item) && item !== busy;
            const stripBucket = stripNeighbours().find(free);
            const bucket = stripBucket ?? gridCandidates().find((item) => !cache.has(item) && !warmupSkipRef.current.has(item) && free(item));
            if (bucket === undefined) {
                return;
            }
            const controller = typeof AbortController === 'function' ? new AbortController() : null;
            const timeout = setTimeout(() => controller?.abort(), timeoutMsRef.current);
            const abort = () => controller?.abort();
            slots.set(bucket, abort);
            if (stripBucket !== undefined) stripInFlightRef.current.add(bucket);
            const mine = () => slots.get(bucket) === abort;
            const started = performance.now();
            fetchThumbnail(build(Math.round((bucket + BUCKET_MS / 2) / 1000)), controller?.signal, companionRef.current, true)
                .then((src) => {
                    if (!mine() || cacheRef.current.has(bucket)) {
                        URL.revokeObjectURL(src);
                        return;
                    }
                    warmupFailuresRef.current = 0;
                    noteDuration(performance.now() - started);
                    store(bucket, src);
                    setVersion((value) => value + 1);
                })
                .catch(() => {
                    if (!mine()) {
                        return;
                    }
                    warmupSkipRef.current.add(bucket);
                    warmupFailuresRef.current += 1;
                })
                .finally(() => {
                    clearTimeout(timeout);
                    if (mine()) {
                        slots.delete(bucket);
                        stripInFlightRef.current.delete(bucket);
                        warmPump();
                    }
                });
        }
    }, []);

    // New stream / server: drop everything.
    useLayoutEffect(() => {
        inFlightRef.current?.abort();
        inFlightRef.current = null;
        recentMsRef.current = [];
        warmInFlightRef.current.forEach((abort) => abort());
        warmInFlightRef.current.clear();
        stripInFlightRef.current.clear();
        wantedRef.current = null;
        failuresRef.current = 0;
        timeoutMsRef.current = REQUEST_TIMEOUT_MS;
        warmupFailuresRef.current = 0;
        warmupSkipRef.current.clear();
        clearCache();
        setFailed(false);
        setVersion((value) => value + 1);
    }, [buildUrl]);

    // Frames of this video kept on the device from an earlier session: at once,
    // before playback starts.
    useEffect(() => {
        if (buildUrl === null || warmup.length === 0) {
            return undefined;
        }
        let cancelled = false;
        Promise.all(warmup.map(async (bucket) => {
            const src = await storedThumbnail(buildUrl(Math.round((bucket + BUCKET_MS / 2) / 1000)));
            if (src === null) return;
            if (cancelled || cacheRef.current.has(bucket)) {
                URL.revokeObjectURL(src);
                return;
            }
            store(bucket, src);
        })).then(() => {
            if (!cancelled) setVersion((value) => value + 1);
        });
        return () => {
            cancelled = true;
        };
    }, [buildUrl, warmup]);

    // Background grid: starts a moment after smooth playback, pauses while buffering.
    useEffect(() => {
        if (!warm || failed || buildUrl === null || warmup.length === 0) {
            setWarming(false);
            return undefined;
        }
        const timer = setTimeout(() => {
            setWarming(true);
        }, torrent ? WARMUP_DELAY_TORRENT_MS : WARMUP_DELAY_MS);
        return () => clearTimeout(timer);
    }, [warm, failed, buildUrl, warmup.length, torrent]);

    useEffect(() => {
        if (warming) {
            pump();
            warmPump();
        }
    }, [warming, warmup]);

    // The playhead moved one arrow step: new scenes near it to load.
    const nearAnchor = playhead !== null && Number.isFinite(playhead) && nearStep !== null && nearStep > 0 ? Math.round(playhead / nearStep) : null;
    useEffect(() => {
        if (warming && nearAnchor !== null) {
            pump();
            warmPump();
        }
    }, [warming, nearAnchor]);

    const active = enabled && !failed && buildUrl !== null && time !== null && Number.isFinite(time);
    const bucket = active ? toBucket(time as number) : null;

    useEffect(() => {
        const previous = timeRef.current;
        const current = active ? time : null;
        if (current !== null && previous !== null && current !== previous) {
            deltaRef.current = current - previous;
        } else if (current === null) {
            deltaRef.current = 0;
        }
        timeRef.current = current;
    }, [active, time]);

    useEffect(() => {
        if (debounceRef.current !== null) {
            clearTimeout(debounceRef.current);
            debounceRef.current = null;
        }
        wantedRef.current = bucket;
        if (bucket === null) {
            // The finger left the bar: a request cancelled on the way may have
            // left nothing in flight, so the grid starts again here.
            pump();
            warmPump();
            return;
        }
        // Nothing may delay the frame the user is looking at now: neither a
        // prefetch nor a frame they already slid past.
        // The frame on the way is not thrown away (it would be asked for again
        // later, from scratch): one may finish in the background, counted as a
        // warm-up request so it is not asked for twice; more are cancelled.
        const inFlight = inFlightRef.current;
        if (inFlight !== null && inFlight.bucket !== bucket && !cacheRef.current.has(bucket)) {
            inFlightRef.current = null;
            const detachedCount = Array.from(warmInFlightRef.current.values()).filter((abort) => abort === detachedAbortRef.current).length;
            if (detachedCount === 0 && !warmInFlightRef.current.has(inFlight.bucket)) {
                inFlight.detached = true;
                detachedAbortRef.current = inFlight.abort;
                warmInFlightRef.current.set(inFlight.bucket, inFlight.abort);
            } else {
                inFlight.abort();
            }
        }
        // Neighbours of the scene the user left: dropped (out of the slots
        // first, so the abort is not counted as a failure).
        if (!cacheRef.current.has(bucket)) {
            stripInFlightRef.current.forEach((item) => {
                const abort = warmInFlightRef.current.get(item);
                warmInFlightRef.current.delete(item);
                abort?.();
            });
            stripInFlightRef.current.clear();
        }

        debounceRef.current = setTimeout(() => {
            debounceRef.current = null;
            pump();
            warmPump();
        }, DEBOUNCE_MS);
    }, [bucket]);

    useEffect(() => {
        return () => {
            if (debounceRef.current !== null) {
                clearTimeout(debounceRef.current);
            }
            inFlightRef.current?.abort();
            inFlightRef.current = null;
            warmInFlightRef.current.forEach((abort) => abort());
            warmInFlightRef.current.clear();
            stripInFlightRef.current.clear();
            clearCache();
        };
    }, []);

    // The exact frame, or while it loads a cached one from the same scene.
    const frameAt = useCallback((target: number): Preview => {
        const cache = cacheRef.current;
        const wanted = toBucket(target);
        const exactSrc = cache.get(wanted);
        if (typeof exactSrc === 'string') {
            return { src: exactSrc, time: target, exact: true };
        }
        let nearest: string | null = null;
        let distance = Infinity;
        cache.forEach((src, key) => {
            const current = Math.abs(key - wanted);
            if (typeof src === 'string' && current < distance && current <= NEAREST_MAX_DISTANCE_MS) {
                distance = current;
                nearest = src;
            }
        });
        return { src: nearest, time: target, exact: false };
    }, []);

    const preview = useMemo<Preview | null>(() => {
        if (bucket === null || time === null) {
            return null;
        }
        return frameAt(time);
    }, [bucket, time, version, duration]);

    // Two scenes before and two after the current one (STRIP_OFFSETS order).
    const strip = useMemo<(Preview | null)[] | null>(() => {
        if (bucket === null || time === null || stripStep === null || !(stripStep > 0)) {
            return null;
        }
        return STRIP_OFFSETS.map((offset) => time + offset * stripStep).map((target) => {
            if (target < 0 || duration !== null && Number.isFinite(duration) && target >= (duration as number)) {
                return null;
            }
            return frameAt(target);
        });
    }, [bucket, time, stripStep, duration, version]);

    // The moment the picture for `t` shows; null while another stands in.
    const momentAt = useCallback((t: number): number | null => frameTime(cacheRef.current.get(toBucket(t))), []);

    return {
        momentAt,
        available: buildUrl !== null && !failed,
        preview,
        strip,
    };
};

export default useSeekPreview;
