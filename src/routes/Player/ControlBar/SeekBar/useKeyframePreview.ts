// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STRIP_OFFSETS } from './stripOffsets';

const { buildThumbnailUrlFactory } = require('./seekPreviewUrl') as {
    buildThumbnailUrlFactory: (stream: object | null, streamingServerUrl: string | null) => ((seconds: number) => string) | null,
};
const { createIndex, addKeyframe, cover, keyframeFor, firstGap } = require('./keyframeIndex') as {
    createIndex: () => KeyframeIndex,
    addKeyframe: (index: KeyframeIndex, at: number) => void,
    cover: (index: KeyframeIndex, from: number, to: number) => void,
    keyframeFor: (index: KeyframeIndex, t: number) => number | null,
    firstGap: (index: KeyframeIndex, from: number, to: number) => number | null,
};
const { storeKeyframe, storeJson, readJson, readEntries } = require('./thumbnailStore') as {
    storeKeyframe: (video: string, entryUrl: string, blob: Blob) => Promise<void>,
    storeJson: (video: string, entryUrl: string, value: unknown) => Promise<void>,
    readJson: (video: string, entryUrl: string) => Promise<unknown>,
    readEntries: (video: string, filter: (url: string) => boolean) => Promise<{ url: string, blob: Blob }[]>,
};

// Seek preview from the video's key frames, where the app decodes frames
// itself (the Android app answers `thumb.jpg` with `X-Frame-At`, the time of
// the frame it returns). Encoders start a key frame at each cut, so the key
// frame at or before a time shows the same shot: the preview shows it once no
// other key frame can lie between them. While the video plays, two walkers go
// through the whole video key frame by key frame, nearest the playhead first,
// so most of the bar is ready before the finger gets there; a frame not ready
// yet takes ~0.1-0.3 s. Frames (~4-10 KB each) and the map of known key frames
// are kept on the device, so a video opened again is ready at once.
//
// Where the server answers without `X-Frame-At` (the desktop and web apps),
// `available` stays false and the per-frame preview (useSeekPreview) is used.

type KeyframeIndex = { times: number[], covered: [number, number][] };

type Props = {
    stream: object | null,
    streamingServerUrl: string | null,
    time: number | null,
    playhead: number | null,
    duration?: number | null,
    enabled: boolean,
    warm?: boolean,
    stripStep?: number | null,
};

type Preview = {
    src: string | null,
    time: number,
    exact: boolean,
};

type Answer = { kind: 'unsupported' } | { kind: 'end' } | { kind: 'stop' } | { kind: 'busy' } | { kind: 'frame', at: number, blob: Blob };

const DEBOUNCE_MS = 40;
const SEGMENT_MS = 60000;
const WALKERS = 2;
const MAX_WALK_FAILURES = 5;
const RETRY_MS = 150;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const SAVE_EVERY = 20;
// Version 1 could hold stretches wrongly marked as having no key frame.
const INDEX_ENTRY = '&kfindex=2';
// Key frames are never farther apart: an answer beyond this is not trusted
// for the stretch between it and the time asked.
const MAX_GOP_MS = 20000;
const before = (at: number, t: number) => at <= t + 25 && t - at <= MAX_GOP_MS;
const FRAME_ENTRY = '&kf=1';

const ask = async (url: string, signal?: AbortSignal): Promise<Answer> => {
    const response = await fetch(url, { signal });
    const header = response.headers.get('X-Frame-At');
    if (header === null) return { kind: 'unsupported' };
    if (header === 'end') return { kind: 'end' };
    if (header === 'stop') return { kind: 'stop' };
    if (header === 'busy') return { kind: 'busy' };
    const at = Math.round(parseFloat(header) * 1000);
    const blob = await response.blob();
    if (!Number.isFinite(at) || blob.size === 0) throw new Error('Bad key frame');
    return { kind: 'frame', at, blob };
};

const atOf = (url: string) => {
    const match = /[?&]at=([0-9.]+)/.exec(url);
    return match ? Math.round(parseFloat(match[1]) * 1000) : NaN;
};

const useKeyframePreview = ({ stream, streamingServerUrl, time, playhead, duration = null, enabled, warm = false, stripStep = null }: Props) => {
    const buildUrl = useMemo(() => buildThumbnailUrlFactory(stream, streamingServerUrl), [stream, streamingServerUrl]);
    const [mode, setMode] = useState<'unknown' | 'on' | 'off'>('unknown');
    const [version, setVersion] = useState(0);
    const indexRef = useRef<KeyframeIndex>(createIndex());
    const framesRef = useRef(new Map<number, string>());
    const generationRef = useRef(0);
    const playheadRef = useRef(playhead);
    playheadRef.current = playhead;
    const durationRef = useRef(duration);
    durationRef.current = duration;
    const warmRef = useRef(warm);
    warmRef.current = warm;
    // The finger is on the bar: the walkers wait, so its frame has the network and decoder.
    const touchingRef = useRef(enabled);
    touchingRef.current = enabled;
    const modeRef = useRef(mode);
    modeRef.current = mode;
    const userRef = useRef<AbortController | null>(null);
    const userTargetRef = useRef<number | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const walkersRef = useRef(0);
    const claimedRef = useRef(new Set<number>());
    const unsavedRef = useRef(0);

    const video = buildUrl !== null ? buildUrl(0) : null;
    const frameUrl = useCallback((at: number) => `${buildUrl!(at / 1000)}${FRAME_ENTRY}`, [buildUrl]);

    const save = useCallback(() => {
        if (video === null) return;
        unsavedRef.current = 0;
        storeJson(video, `${video}${INDEX_ENTRY}`, indexRef.current);
    }, [video]);

    const addFrame = useCallback((generation: number, at: number, blob: Blob, persist: boolean) => {
        if (generation !== generationRef.current || framesRef.current.has(at)) return;
        framesRef.current.set(at, URL.createObjectURL(blob));
        addKeyframe(indexRef.current, at);
        if (persist && video !== null) {
            storeKeyframe(video, frameUrl(at), blob);
        }
    }, [video, frameUrl]);

    const changed = useCallback(() => {
        setVersion((value) => value + 1);
        unsavedRef.current += 1;
        if (unsavedRef.current >= SAVE_EVERY) save();
    }, [save]);

    // New video: forget the last one, restore what this device kept of this one.
    useEffect(() => {
        generationRef.current += 1;
        const generation = generationRef.current;
        framesRef.current.forEach((src) => URL.revokeObjectURL(src));
        framesRef.current.clear();
        indexRef.current = createIndex();
        claimedRef.current.clear();
        userRef.current?.abort();
        setMode('unknown');
        setVersion((value) => value + 1);
        if (video === null) return undefined;
        (async () => {
            const [saved, entries] = await Promise.all([
                readJson(video, `${video}${INDEX_ENTRY}`) as Promise<KeyframeIndex | null>,
                readEntries(video, (url) => url.includes(FRAME_ENTRY)),
            ]);
            if (generation !== generationRef.current || entries.length === 0) return;
            entries.forEach(({ url, blob }) => {
                const at = atOf(url);
                if (Number.isFinite(at)) addFrame(generation, at, blob, false);
            });
            // Covered stretches count only where their frames were kept.
            if (saved && Array.isArray(saved.covered)) {
                saved.covered.forEach(([a, b]) => {
                    const inside = (saved.times ?? []).filter((at) => at >= a && at <= b);
                    if (inside.every((at) => framesRef.current.has(at))) cover(indexRef.current, a, b);
                });
            }
            setMode('on');
            setVersion((value) => value + 1);
        })().catch(() => null);
        return () => {
            generationRef.current += 1;
            save();
        };
    }, [video]);

    // Does this app decode key frames? Asked once per video, also when the
    // grid came from the device: the answer opens the decoder for the finger,
    // so the first touch does not pay for reading the video's index.
    const probedRef = useRef<string | null>(null);
    useEffect(() => {
        if (buildUrl === null || video === null || probedRef.current === video || mode === 'off' || !(enabled || warm)) return;
        probedRef.current = video;
        const generation = generationRef.current;
        const at = Math.max(0, playheadRef.current ?? 0);
        ask(`${buildUrl(at / 1000)}&key=1`)
            .then((answer) => {
                if (generation !== generationRef.current) return;
                if (answer.kind === 'busy') {
                    sleep(RETRY_MS * 3).then(() => {
                        probedRef.current = null;
                        setVersion((value) => value + 1);
                    });
                    return;
                }
                if (answer.kind !== 'frame') {
                    setMode(answer.kind === 'unsupported' ? 'off' : 'on');
                    return;
                }
                if (framesRef.current.has(answer.at) && modeRef.current === 'on') return;
                addFrame(generation, answer.at, answer.blob, true);
                if (before(answer.at, at)) cover(indexRef.current, Math.min(answer.at, at), at);
                setMode('on');
                changed();
            })
            .catch(() => {
                if (generation === generationRef.current && modeRef.current !== 'on') setMode('off');
            });
    }, [buildUrl, video, mode, enabled, warm, version]);

    // The frame under the finger, when it is not certain yet.
    const target = enabled && time !== null && Number.isFinite(time) ? Math.max(0, time) : null;
    const debounceTargetRef = useRef<number | null>(null);
    useEffect(() => {
        // Grid frames re-run this effect: a wait for the same point goes on.
        if (debounceRef.current !== null && debounceTargetRef.current === target) return;
        if (debounceRef.current !== null) {
            clearTimeout(debounceRef.current);
            debounceRef.current = null;
        }
        if (mode !== 'on' || buildUrl === null || target === null || keyframeFor(indexRef.current, target) !== null) return;
        // Already asked for this point: a grid frame arriving meanwhile must not restart it.
        if (userTargetRef.current === target && userRef.current !== null && !userRef.current.signal.aborted) return;
        const generation = generationRef.current;
        debounceTargetRef.current = target;
        debounceRef.current = setTimeout(() => {
            debounceRef.current = null;
            userRef.current?.abort();
            const controller = new AbortController();
            userRef.current = controller;
            userTargetRef.current = target;
            ask(`${buildUrl(target / 1000)}&key=1`, controller.signal)
                .then(async (answer) => {
                    if (generation !== generationRef.current) return;
                    if (answer.kind === 'busy') {
                        await sleep(RETRY_MS);
                        return;
                    }
                    // The app stopped decoding this video: the server's previews take over.
                    if (answer.kind === 'unsupported') setMode('off');
                    if (answer.kind !== 'frame') return;
                    addFrame(generation, answer.at, answer.blob, true);
                    if (before(answer.at, target)) cover(indexRef.current, Math.min(answer.at, target), target);
                    changed();
                })
                .catch(() => null)
                .finally(() => {
                    if (userRef.current === controller) {
                        userRef.current = null;
                        userTargetRef.current = null;
                        // Still not there (busy): this effect asks again.
                        setVersion((value) => value + 1);
                    }
                });
        }, DEBOUNCE_MS);
    }, [mode, buildUrl, target, version]);

    // Background walkers: every key frame of the video, nearest the playhead first.
    const walk = useCallback(async (generation: number) => {
        const build = buildUrl;
        let failures = 0;
        while (generation === generationRef.current && warmRef.current && modeRef.current === 'on' && build !== null && failures < MAX_WALK_FAILURES) {
            const end = durationRef.current;
            if (end === null || end === undefined || !Number.isFinite(end) || end <= 0) return;
            const head = Math.min(Math.max(0, playheadRef.current ?? 0), end);
            const segments = Array.from({ length: Math.ceil(end / SEGMENT_MS) }, (_, i) => i)
                // Ahead of the playhead counts a little nearer than behind it.
                .sort((a, b) => {
                    const distance = (i: number) => {
                        const start = i * SEGMENT_MS;
                        return start + SEGMENT_MS <= head ? (head - start - SEGMENT_MS) * 1.5 : Math.max(0, start - head);
                    };
                    return distance(a) - distance(b);
                });
            const segment = segments.find((i) => !claimedRef.current.has(i) && firstGap(indexRef.current, i * SEGMENT_MS, Math.min(end, (i + 1) * SEGMENT_MS)) !== null);
            if (segment === undefined) {
                save();
                return;
            }
            claimedRef.current.add(segment);
            try {
                const from = segment * SEGMENT_MS;
                const to = Math.min(end, from + SEGMENT_MS);
                let gap = firstGap(indexRef.current, from, to);
                // The same odd answer three times for one gap is the truth
                // (a video with key frames far apart), not a failed read.
                let doubt = { gap: -1, answer: '', count: 0 };
                const confirmed = (point: number, answer: string) => {
                    doubt = doubt.gap === point && doubt.answer === answer ? { ...doubt, count: doubt.count + 1 } : { gap: point, answer, count: 1 };
                    return doubt.count >= 3;
                };
                while (gap !== null && generation === generationRef.current && warmRef.current) {
                    while (touchingRef.current && generation === generationRef.current) {
                        await new Promise((resolve) => setTimeout(resolve, 100));
                    }
                    const answer = await ask(`${build(gap / 1000)}&grid=1&next=1`);
                    if (generation !== generationRef.current) return;
                    if (answer.kind === 'stop') return;
                    if (answer.kind === 'busy' || answer.kind === 'unsupported') {
                        failures += answer.kind === 'unsupported' ? 1 : 0;
                        if (failures >= MAX_WALK_FAILURES) {
                            setMode('off');
                            return;
                        }
                        await sleep(RETRY_MS * 3);
                        continue;
                    }
                    if (answer.kind === 'end') {
                        // Only near the real end: elsewhere "end" is a failed read.
                        if (end - gap > MAX_GOP_MS && !confirmed(gap, 'end')) {
                            await sleep(RETRY_MS * 3);
                            continue;
                        }
                        cover(indexRef.current, gap, Math.max(end, gap) + 1);
                    } else {
                        addFrame(generation, answer.at, answer.blob, true);
                        // No key frame in [gap, at): the next one after gap is at.
                        if (answer.at >= gap - 25 && (answer.at - gap <= MAX_GOP_MS || confirmed(gap, String(answer.at)))) {
                            cover(indexRef.current, gap, Math.max(answer.at, gap + 1));
                        } else {
                            // Not the next key frame after gap: keep the frame, mark nothing.
                            await sleep(RETRY_MS * 3);
                        }
                    }
                    failures = 0;
                    changed();
                    gap = firstGap(indexRef.current, from, to);
                }
            } catch {
                failures += 1;
            } finally {
                claimedRef.current.delete(segment);
            }
        }
    }, [buildUrl, save, addFrame, changed]);

    useEffect(() => {
        if (mode !== 'on' || !warm || buildUrl === null) return;
        const generation = generationRef.current;
        while (walkersRef.current < WALKERS) {
            walkersRef.current += 1;
            walk(generation).finally(() => {
                walkersRef.current -= 1;
            });
        }
    }, [mode, warm, buildUrl, walk]);

    const frameFor = useCallback((t: number): Preview => {
        const at = keyframeFor(indexRef.current, t);
        const src = at !== null ? framesRef.current.get(at) ?? null : null;
        return { src, time: t, exact: src !== null };
    }, []);

    const preview = useMemo<Preview | null>(() => target === null || mode !== 'on' ? null : frameFor(target), [target, mode, version]);

    const strip = useMemo<(Preview | null)[] | null>(() => {
        if (target === null || mode !== 'on' || stripStep === null || !(stripStep > 0)) return null;
        return STRIP_OFFSETS.map((offset) => target + offset * stripStep).map((t) => {
            if (t < 0 || duration !== null && Number.isFinite(duration) && t >= (duration as number)) return null;
            return frameFor(t);
        });
    }, [target, mode, version, stripStep, duration]);

    // The moment the picture for `t` shows; null while another stands in.
    const momentAt = useCallback((t: number): number | null => frameFor(t).exact ? keyframeFor(indexRef.current, t) : null, [frameFor]);

    return {
        momentAt,
        available: buildUrl !== null && mode === 'on',
        preview,
        strip,
    };
};

export default useKeyframePreview;
