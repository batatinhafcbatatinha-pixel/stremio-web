// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

const { companionServiceUrl } = require('../../companionService') as { companionServiceUrl: (streamingServerUrl: string | null) => string | null };
const { buildThumbnailUrlFactory, toBucket, BUCKET_MS } = require('./seekPreviewUrl') as {
    buildThumbnailUrlFactory: (stream: object | null, streamingServerUrl: string | null) => ((seconds: number) => string) | null,
    toBucket: (time: number) => number,
    BUCKET_MS: number,
};

// Seek preview thumbnails ("Netflix style").
//
// Frames are extracted on demand by the streaming server endpoint
// `GET /thumb.jpg?from=<mediaURL>&at=<seconds>` (ffmpeg, one frame), or the
// path form `GET /<infoHash>/<fileIdx>/thumb.jpg?at=<seconds>` for torrents.
// Nothing is pre-generated: for torrents every thumbnail forces the engine to
// download pieces at that position, so requests are debounced, serialized
// (one in flight, latest wins) and cached.
//
// The server returns full resolution JPEGs (up to 4K). They are downscaled to
// THUMBNAIL_WIDTH before caching, so the cache stays small on TVs.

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
};

type Preview = {
    src: string | null,
    time: number,
    exact: boolean,
};

const DEBOUNCE_MS = 120;
const REQUEST_TIMEOUT_MS = 20000;
const MAX_CACHE_ENTRIES = 150;
const MAX_CONSECUTIVE_FAILURES = 3;
const NEAREST_MAX_DISTANCE_MS = 60000;
const PREFETCH_AHEAD = 2;
const THUMBNAIL_WIDTH = 384;
const THUMBNAIL_QUALITY = 0.8;

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to decode thumbnail'));
    image.src = src;
});

const downscale = async (blob: Blob): Promise<Blob> => {
    const objectUrl = URL.createObjectURL(blob);
    try {
        const image = await loadImage(objectUrl);
        if (!image.naturalWidth || image.naturalWidth <= THUMBNAIL_WIDTH) {
            return blob;
        }

        const canvas = document.createElement('canvas');
        canvas.width = THUMBNAIL_WIDTH;
        canvas.height = Math.max(1, Math.round(image.naturalHeight * THUMBNAIL_WIDTH / image.naturalWidth));
        const context = canvas.getContext('2d');
        if (context === null) {
            return blob;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return await new Promise<Blob>((resolve) => {
            canvas.toBlob((result) => resolve(result ?? blob), 'image/jpeg', THUMBNAIL_QUALITY);
        });
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
};

// The companion service on the server's PC can return the frame already
// small (a few dozen KB instead of up to 2 MB): far less for a TV to download
// and decode. Used when it answers; otherwise the frame comes straight from
// the streaming server, as before.
let companionThumbs: 'unknown' | 'on' | 'off' = 'unknown';

const smallThumbnailUrl = (url: string, companion: string | null) => companion !== null && companionThumbs !== 'off' ?
    `${companion}/thumb?w=${THUMBNAIL_WIDTH}&src=${encodeURIComponent(url)}`
    :
    null;

const fetchThumbnail = async (url: string, signal: AbortSignal | undefined, companion: string | null = null): Promise<string> => {
    const small = smallThumbnailUrl(url, companion);
    if (small !== null) {
        try {
            const response = await fetch(small, { signal });
            if (response.ok) {
                companionThumbs = 'on';
                return URL.createObjectURL(await response.blob());
            }
            // The service is there but could not read this frame: the
            // streaming server's answer below says why.
        } catch (error) {
            if (signal?.aborted) throw error;
            if (companionThumbs === 'unknown') companionThumbs = 'off';
        }
    }
    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`Thumbnail request failed: ${response.status}`);
    }

    const blob = await response.blob();
    if (blob.size === 0 || !/^image\//.test(blob.type || 'image/jpeg')) {
        throw new Error('Thumbnail response is not an image');
    }

    return URL.createObjectURL(await downscale(blob));
};

const useSeekPreview = ({ stream, streamingServerUrl, time, duration = null, enabled, prefetch = false, stripStep = null }: Props) => {
    const buildUrl = useMemo(() => buildThumbnailUrlFactory(stream, streamingServerUrl), [stream, streamingServerUrl]);
    const [failed, setFailed] = useState(false);
    const [version, setVersion] = useState(0);
    const cacheRef = useRef(new Map<number, string>());
    const wantedRef = useRef<number | null>(null);
    const inFlightRef = useRef<{ bucket: number, prefetch: boolean, abort: () => void } | null>(null);
    const timeRef = useRef<number | null>(null);
    const deltaRef = useRef(0);
    const prefetchRef = useRef(prefetch);
    prefetchRef.current = prefetch;
    const stripStepRef = useRef(stripStep);
    stripStepRef.current = stripStep;
    const durationRef = useRef(duration);
    durationRef.current = duration;
    const failuresRef = useRef(0);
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
            const oldest = cache.keys().next().value as number;
            const oldestSrc = cache.get(oldest);
            if (typeof oldestSrc === 'string') {
                URL.revokeObjectURL(oldestSrc);
            }
            cache.delete(oldest);
        }
    }, []);

    const nextTarget = useCallback((): { bucket: number, prefetch: boolean } | null => {
        const wanted = wantedRef.current;
        const cache = cacheRef.current;
        if (wanted === null) {
            return null;
        }
        if (!cache.has(wanted)) {
            return { bucket: wanted, prefetch: false };
        }
        const time = timeRef.current;
        const delta = deltaRef.current;
        const duration = durationRef.current;
        const step = stripStepRef.current;
        if (time !== null && step !== null && step > 0) {
            for (const target of [time - step, time + step]) {
                if (target < 0 || duration !== null && Number.isFinite(duration) && target >= duration) {
                    continue;
                }
                const bucket = toBucket(target);
                if (!cache.has(bucket)) {
                    return { bucket, prefetch: true };
                }
            }
        }
        if (!prefetchRef.current || time === null || delta === 0) {
            return null;
        }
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
        return null;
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
        const timeout = setTimeout(() => controller?.abort(), REQUEST_TIMEOUT_MS);
        const request = { bucket, prefetch: target.prefetch, abort: () => controller?.abort() };
        inFlightRef.current = request;
        const atSeconds = Math.round((bucket + BUCKET_MS / 2) / 1000);
        fetchThumbnail(build(atSeconds), controller?.signal, companionRef.current)
            .then((src) => {
                if (inFlightRef.current !== request) {
                    URL.revokeObjectURL(src);
                    return;
                }
                failuresRef.current = 0;
                store(bucket, src);
                setVersion((value) => value + 1);
            })
            .catch(() => {
                if (inFlightRef.current !== request) {
                    return;
                }
                failuresRef.current += 1;
                if (failuresRef.current >= MAX_CONSECUTIVE_FAILURES) {
                    setFailed(true);
                }
            })
            .finally(() => {
                clearTimeout(timeout);
                if (inFlightRef.current === request) {
                    inFlightRef.current = null;
                    if (failuresRef.current < MAX_CONSECUTIVE_FAILURES) {
                        pump();
                    }
                }
            });
    }, []);

    // New stream / server: drop everything.
    useLayoutEffect(() => {
        inFlightRef.current?.abort();
        inFlightRef.current = null;
        wantedRef.current = null;
        failuresRef.current = 0;
        clearCache();
        setFailed(false);
        setVersion((value) => value + 1);
    }, [buildUrl]);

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
            return;
        }
        // A prefetch must not delay the frame the user is looking at now.
        const inFlight = inFlightRef.current;
        if (inFlight !== null && inFlight.prefetch && inFlight.bucket !== bucket && !cacheRef.current.has(bucket)) {
            inFlightRef.current = null;
            inFlight.abort();
        }

        debounceRef.current = setTimeout(() => {
            debounceRef.current = null;
            pump();
        }, DEBOUNCE_MS);
    }, [bucket]);

    useEffect(() => {
        return () => {
            if (debounceRef.current !== null) {
                clearTimeout(debounceRef.current);
            }
            inFlightRef.current?.abort();
            inFlightRef.current = null;
            clearCache();
        };
    }, []);

    const preview = useMemo<Preview | null>(() => {
        if (bucket === null || time === null) {
            return null;
        }

        const cache = cacheRef.current;
        const exactSrc = cache.get(bucket);
        if (typeof exactSrc === 'string') {
            return { src: exactSrc, time, exact: true };
        }

        // While the exact frame loads, show the nearest cached one.
        let nearest: string | null = null;
        let distance = Infinity;
        cache.forEach((src, key) => {
            const current = Math.abs(key - bucket);
            if (current < distance && current <= NEAREST_MAX_DISTANCE_MS) {
                distance = current;
                nearest = src;
            }
        });
        return { src: nearest, time, exact: false };
    }, [bucket, time, version]);

    // Scenes before and after the current one (exact frames only).
    const strip = useMemo<(Preview | null)[] | null>(() => {
        if (bucket === null || time === null || stripStep === null || !(stripStep > 0)) {
            return null;
        }
        return [time - stripStep, time + stripStep].map((target) => {
            if (target < 0 || duration !== null && Number.isFinite(duration) && target >= (duration as number)) {
                return null;
            }
            const src = cacheRef.current.get(toBucket(target));
            return { src: typeof src === 'string' ? src : null, time: target, exact: typeof src === 'string' };
        });
    }, [bucket, time, stripStep, duration, version]);

    return {
        available: buildUrl !== null && !failed,
        preview,
        strip,
    };
};

export default useSeekPreview;
