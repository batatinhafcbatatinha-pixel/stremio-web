// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const { parseSubtitles, toVtt } = require('./subtitleSync/cues');
const { referenceFromCues, referenceFromSpeech, alignCues, applyAlignment, constantDelay } = require('./subtitleSync/align');
const { sampleSpeech } = require('./subtitleSync/audioReference');
const { streamMediaUrl } = require('./streamMediaUrl');

// Auto-sync of the selected external subtitle, against the audio of the file
// (needs the streaming server) or against another subtitle known to be in sync
// with this file (e.g. an auto-generated one: bad text, good timing).

type Cue = { start: number, end: number, text: string };

type Track = {
    id: string,
    lang: string,
    label?: string | null,
    origin?: string,
    url?: string | null,
    fallbackUrl?: string | null,
    embedded?: boolean,
    buffer?: ArrayBuffer,
};

type Status = 'idle' | 'running' | 'done' | 'failed';

type Outcome = {
    kind: 'delay' | 'rewritten' | 'unchanged',
    delay: number | null,
    scale: number,
    piecewise: boolean,
    confidence: number,
} | null;

type Args = {
    stream: object | null,
    streamingServerUrl: string | null,
    durationMs: number | null,
    tracks: Track[],
    selectedTrackId: string | null,
    addExtraSubtitlesTracks: (tracks: Track[]) => void,
    onTrackSelected: (track: Track) => void,
    onDelayChanged: (delay: number) => void,
};

const AUDIO = 'audio';
const MIN_CUES = 10;
const MIN_CONFIDENCE = 0.25;
const MIN_MATCH = 0.5;
const SYNCED_ID_PREFIX = 'SUBSYNC_';

const loadTrackText = async (track: Track, signal: AbortSignal): Promise<string> => {
    if (track.buffer instanceof ArrayBuffer) {
        return new TextDecoder('utf-8').decode(track.buffer);
    }
    const urls = [track.url, track.fallbackUrl].filter((url, index, all): url is string => typeof url === 'string' && all.indexOf(url) === index);
    let lastError: unknown = new Error('Subtitle has no url');
    for (const url of urls) {
        try {
            const response = await fetch(url, { signal });
            if (response.ok) {
                return await response.text();
            }
            lastError = new Error(`Subtitle request failed: ${response.status}`);
        } catch (error) {
            if (signal.aborted) {
                throw error;
            }
            lastError = error;
        }
    }
    throw lastError;
};

const loadCues = async (track: Track, signal: AbortSignal): Promise<Cue[]> => {
    const cues = parseSubtitles(await loadTrackText(track, signal)) as Cue[];
    if (cues.length < MIN_CUES) {
        throw new Error('SUBTITLES_SYNC_ERROR_EMPTY');
    }
    return cues;
};

const useSubtitleSync = ({ stream, streamingServerUrl, durationMs, tracks, selectedTrackId, addExtraSubtitlesTracks, onTrackSelected, onDelayChanged }: Args) => {
    const [status, setStatus] = useState<Status>('idle');
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [outcome, setOutcome] = useState<Outcome>(null);
    const [reference, setReference] = useState<string>(AUDIO);
    const controllerRef = useRef<AbortController | null>(null);
    const syncedCount = useRef(0);
    // The track the last result applies to (the synced copy, or the same track for a delay).
    const resultTrackIdRef = useRef<string | null>(null);

    const mediaUrl = useMemo(() => streamMediaUrl(stream, streamingServerUrl) as string | null, [stream, streamingServerUrl]);
    const audioAvailable = streamingServerUrl !== null && mediaUrl !== null;
    const selectedTrack = tracks.find((track) => track.id === selectedTrackId) ?? null;

    // Any other external subtitle can be the reference, whatever its language.
    const referenceTracks = useMemo(() => {
        return tracks.filter((track) => track.id !== selectedTrackId && !track.embedded && (typeof track.url === 'string' || track.buffer instanceof ArrayBuffer));
    }, [tracks, selectedTrackId]);

    const references = useMemo(() => {
        return (audioAvailable ? [{ id: AUDIO, label: null as string | null }] : [])
            .concat(referenceTracks.map((track) => ({ id: track.id, label: `${track.lang} · ${track.label || track.origin}` })));
    }, [audioAvailable, referenceTracks]);

    const effectiveReference = references.some((option) => option.id === reference) ?
        reference
        :
        references.length > 0 ? references[0].id : null;

    const cycleReference = useCallback(() => {
        if (references.length === 0) {
            return;
        }
        const index = references.findIndex((option) => option.id === effectiveReference);
        setReference(references[(index + 1) % references.length].id);
    }, [references, effectiveReference]);

    const cancel = useCallback(() => {
        controllerRef.current?.abort();
        controllerRef.current = null;
    }, []);

    // New stream: forget everything.
    useEffect(() => {
        cancel();
        setStatus('idle');
        setOutcome(null);
        setError(null);
        setProgress(0);
    }, [stream]);

    useEffect(() => cancel, []);

    // Another subtitle selected: the shown result no longer applies.
    useEffect(() => {
        if (status !== 'running' && selectedTrackId !== resultTrackIdRef.current) {
            setStatus('idle');
            setOutcome(null);
            setError(null);
        }
    }, [selectedTrackId]);

    const run = useCallback(async () => {
        if (selectedTrack === null || effectiveReference === null || status === 'running') {
            return;
        }
        cancel();
        const controller = new AbortController();
        controllerRef.current = controller;
        setStatus('running');
        setProgress(0);
        setError(null);
        setOutcome(null);
        try {
            const cues = await loadCues(selectedTrack, controller.signal);
            let alignmentReference;
            if (effectiveReference === AUDIO) {
                const sample = await sampleSpeech({
                    streamingServerUrl: streamingServerUrl as string,
                    mediaUrl: mediaUrl as string,
                    durationMs,
                    signal: controller.signal,
                    onProgress: (value: number) => setProgress(Math.round(value * 90)),
                });
                if (sample.windows.length === 0) {
                    throw new Error('SUBTITLES_SYNC_ERROR_AUDIO');
                }
                alignmentReference = referenceFromSpeech(sample.windows, { durationMs: sample.durationMs });
            } else {
                const referenceTrack = referenceTracks.find((track) => track.id === effectiveReference);
                if (!referenceTrack) {
                    throw new Error('SUBTITLES_SYNC_ERROR_EMPTY');
                }
                alignmentReference = referenceFromCues(await loadCues(referenceTrack, controller.signal), { durationMs });
            }
            if (controller.signal.aborted) {
                return;
            }
            setProgress(95);
            // Let the progress render before the (short) synchronous search.
            await new Promise((resolve) => setTimeout(resolve, 0));
            const alignment = alignCues(alignmentReference, cues);
            if (alignment === null || alignment.confidence < MIN_CONFIDENCE || alignment.match < MIN_MATCH) {
                throw new Error('SUBTITLES_SYNC_ERROR_UNSURE');
            }
            const delay = constantDelay(alignment);
            if (delay !== null) {
                resultTrackIdRef.current = selectedTrack.id;
                onDelayChanged(delay);
                setOutcome({ kind: Math.abs(delay) < 100 ? 'unchanged' : 'delay', delay, scale: 1, piecewise: false, confidence: alignment.confidence });
            } else {
                const vtt = toVtt(applyAlignment(cues, alignment));
                syncedCount.current += 1;
                const baseLabel = (selectedTrack.label || selectedTrack.lang).replace(/ · sync( \d+)?$/, '');
                const track: Track = {
                    id: `${SYNCED_ID_PREFIX}${syncedCount.current}_${selectedTrack.id}`,
                    lang: selectedTrack.lang,
                    label: `${baseLabel} · sync${syncedCount.current > 1 ? ` ${syncedCount.current}` : ''}`,
                    origin: selectedTrack.origin ?? 'SUBSYNC',
                    url: URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' })),
                    embedded: false,
                };
                resultTrackIdRef.current = track.id;
                addExtraSubtitlesTracks([track]);
                onTrackSelected(track);
                onDelayChanged(0);
                setOutcome({ kind: 'rewritten', delay: null, scale: alignment.scale, piecewise: alignment.piecewise, confidence: alignment.confidence });
            }
            setProgress(100);
            setStatus('done');
        } catch (caught) {
            if (controller.signal.aborted) {
                return;
            }
            const message = caught instanceof Error && /^SUBTITLES_SYNC_/.test(caught.message) ? caught.message : 'SUBTITLES_SYNC_ERROR_GENERIC';
            console.warn('Subtitle sync failed', caught);
            setError(message);
            setStatus('failed');
        } finally {
            if (controllerRef.current === controller) {
                controllerRef.current = null;
            }
        }
    }, [selectedTrack, effectiveReference, status, streamingServerUrl, mediaUrl, durationMs, referenceTracks, addExtraSubtitlesTracks, onTrackSelected, onDelayChanged]);

    return {
        available: selectedTrack !== null && effectiveReference !== null,
        status,
        progress,
        error,
        outcome,
        reference: effectiveReference,
        referenceLabel: references.find((option) => option.id === effectiveReference)?.label ?? null,
        referenceCount: references.length,
        cycleReference,
        run,
        cancel,
    };
};

export default useSubtitleSync;
