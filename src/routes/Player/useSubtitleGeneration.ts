// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const { streamMediaUrl } = require('./streamMediaUrl');
const { companionServiceUrl } = require('./companionService');

// AI subtitles from the local stremio-subgen service (Whisper + local LLM).

type Track = {
    id: string,
    lang: string,
    label: string,
    origin: string,
    url: string,
    embedded: boolean,
};

type Job = {
    id: string,
    status: 'queued' | 'running' | 'done' | 'failed',
    stage: string,
    progress: number,
    error: string | null,
    outputs: string[],
    subtitles: { lang: string, label: string, url: string }[],
};

type Args = {
    stream: any,
    streamingServerUrl: string | null,
    stremioId: string | null,
    subtitlesLanguage: string | null,
    interfaceLanguage: string | null,
    addExtraSubtitlesTracks: (tracks: Track[]) => void,
    onTrackSelected: (track: Track) => void,
    // The next episode's stream, when the core already knows it (same source
    // group): its subtitles are generated in the background once this one's
    // are done, so they are ready when it starts.
    nextStream?: any,
    nextStremioId?: string | null,
};

const POLL_MS = 3000;

// Stremio subtitle languages are ISO 639-2.
const TO_STREMIO_LANG: Record<string, string> = { 'en': 'eng', 'pt-BR': 'por', 'pt': 'por', 'es': 'spa', 'fr': 'fre', 'de': 'ger', 'it': 'ita', 'ja': 'jpn' };
const FROM_STREMIO_LANG: Record<string, string> = { 'por': 'pt-BR', 'pob': 'pt-BR', 'pt': 'pt-BR', 'pt-BR': 'pt-BR', 'pt-PT': 'pt-BR', 'eng': 'en', 'en': 'en', 'en-US': 'en', 'spa': 'es', 'es': 'es', 'es-ES': 'es' };

// Languages to produce: the subtitle language first (it gets selected), then the interface language.
const targetsFor = (subtitlesLanguage: string | null, interfaceLanguage: string | null): string[] => {
    const targets = [subtitlesLanguage, interfaceLanguage]
        .map((language) => FROM_STREMIO_LANG[language ?? ''])
        .filter((language): language is string => typeof language === 'string');
    return targets.length > 0 ? Array.from(new Set(targets)) : ['pt-BR'];
};

const serviceUrlFor = (streamingServerUrl: string | null): string | null => companionServiceUrl(streamingServerUrl);

// Stable identity of the media, so each file is processed once.
const mediaKey = (stream: any, stremioId: string | null, mediaUrl: string | null): string | null => {
    if (!stream) {
        return null;
    }
    if (typeof stream.infoHash === 'string') {
        return `bt:${stream.infoHash.toLowerCase()}:${typeof stream.fileIdx === 'number' ? stream.fileIdx : -1}`;
    }
    const filename = stream.behaviorHints?.filename;
    if (typeof filename === 'string' && filename.length > 0) {
        return `file:${stremioId ?? ''}:${filename}`;
    }
    return mediaUrl !== null ? `url:${mediaUrl.split('?')[0]}` : null;
};

const useSubtitleGeneration = ({ stream, streamingServerUrl, stremioId, subtitlesLanguage, interfaceLanguage, addExtraSubtitlesTracks, onTrackSelected, nextStream = null, nextStremioId = null }: Args) => {
    const serviceUrl = useMemo(() => serviceUrlFor(streamingServerUrl), [streamingServerUrl]);
    const mediaUrl = useMemo(() => streamMediaUrl(stream, streamingServerUrl) as string | null, [stream, streamingServerUrl]);
    const key = useMemo(() => mediaKey(stream, stremioId, mediaUrl), [stream, stremioId, mediaUrl]);
    const targets = useMemo(() => targetsFor(subtitlesLanguage, interfaceLanguage), [subtitlesLanguage, interfaceLanguage]);
    const target = targets[0];

    const [serviceAvailable, setServiceAvailable] = useState(false);
    const [job, setJob] = useState<Job | null>(null);
    const [requestError, setRequestError] = useState<string | null>(null);
    const addedRef = useRef(new Set<string>());
    const selectOnArrivalRef = useRef(false);
    const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const addTracks = useCallback((current: Job) => {
        const added: Track[] = [];
        current.subtitles.forEach((subtitle) => {
            const id = `SUBGEN_${current.id}_${subtitle.lang}`;
            if (addedRef.current.has(id)) {
                return;
            }
            addedRef.current.add(id);
            added.push({
                id,
                lang: TO_STREMIO_LANG[subtitle.lang] ?? subtitle.lang,
                label: `IA · ${subtitle.label}`,
                origin: 'Legendas IA',
                url: subtitle.url,
                embedded: false,
            });
        });
        if (added.length > 0) {
            addExtraSubtitlesTracks(added);
            const preferred = added.find((track) => track.id.endsWith(`_${target}`));
            if (preferred && selectOnArrivalRef.current) {
                selectOnArrivalRef.current = false;
                onTrackSelected(preferred);
            }
        }
    }, [addExtraSubtitlesTracks, onTrackSelected, target]);

    const stopPolling = useCallback(() => {
        if (pollRef.current !== null) {
            clearTimeout(pollRef.current);
            pollRef.current = null;
        }
    }, []);

    const poll = useCallback((jobId: string) => {
        stopPolling();
        pollRef.current = setTimeout(async () => {
            try {
                const response = await fetch(`${serviceUrl}/jobs/${jobId}`);
                const current: Job = await response.json();
                setJob(current);
                addTracks(current);
                if (current.status === 'queued' || current.status === 'running') {
                    poll(jobId);
                }
            } catch {
                poll(jobId);
            }
        }, POLL_MS);
    }, [serviceUrl, addTracks, stopPolling]);

    // New stream: is the service there, and was this file already processed?
    useEffect(() => {
        stopPolling();
        setJob(null);
        setRequestError(null);
        setServiceAvailable(false);
        addedRef.current = new Set();
        if (serviceUrl === null || key === null) {
            return undefined;
        }
        let cancelled = false;
        (async () => {
            try {
                const health = await fetch(`${serviceUrl}/health`);
                if (cancelled || !health.ok) {
                    return;
                }
                setServiceAvailable(true);
                const response = await fetch(`${serviceUrl}/jobs?${new URLSearchParams([['key', key]]).toString()}`);
                if (cancelled || !response.ok) {
                    return;
                }
                const existing: Job = await response.json();
                setJob(existing);
                addTracks(existing);
                if (existing.status === 'queued' || existing.status === 'running') {
                    poll(existing.id);
                }
            } catch {
                // service not running: the feature stays hidden
            }
        })();
        return () => {
            cancelled = true;
            stopPolling();
        };
    }, [serviceUrl, key]);

    const generate = useCallback(async () => {
        if (serviceUrl === null || key === null || mediaUrl === null) {
            return;
        }
        setRequestError(null);
        selectOnArrivalRef.current = true;
        try {
            const response = await fetch(`${serviceUrl}/jobs`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mediaUrl,
                    key,
                    targets,
                    stremioId,
                    filename: stream?.behaviorHints?.filename ?? null,
                    videoHash: stream?.behaviorHints?.videoHash ?? null,
                }),
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const created: Job = await response.json();
            setJob(created);
            addTracks(created);
            if (created.status === 'queued' || created.status === 'running') {
                poll(created.id);
            }
        } catch (error) {
            console.warn('Subtitle generation request failed', error);
            setRequestError('SUBTITLES_AI_ERROR_SERVICE');
        }
    }, [serviceUrl, key, mediaUrl, targets, stremioId, stream, addTracks, poll]);

    // Next episode, in the queue of the service (it works one job at a time).
    const queuedNextRef = useRef<string | null>(null);
    useEffect(() => {
        if (serviceUrl === null || job === null || job.status !== 'done' || nextStream === null) return;
        const nextUrl = streamMediaUrl(nextStream, streamingServerUrl) as string | null;
        const nextKey = mediaKey(nextStream, nextStremioId, nextUrl);
        if (nextUrl === null || nextKey === null || nextKey === key || queuedNextRef.current === nextKey) return;
        queuedNextRef.current = nextKey;
        fetch(`${serviceUrl}/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mediaUrl: nextUrl,
                key: nextKey,
                targets,
                stremioId: nextStremioId,
                filename: nextStream?.behaviorHints?.filename ?? null,
                videoHash: nextStream?.behaviorHints?.videoHash ?? null,
            }),
        }).catch((error) => console.warn('Next episode subtitles not queued', error));
    }, [serviceUrl, job, nextStream, nextStremioId, streamingServerUrl, key, targets]);

    // English is the source of most content: an English target is met by the transcription itself.
    const missingTarget = job === null || targets.some((language) => !job.outputs.includes(language));
    return {
        available: serviceAvailable && mediaUrl !== null && key !== null,
        status: job === null ? 'idle' : job.status,
        stage: job?.stage ?? null,
        progress: job !== null ? Math.round(job.progress * 100) : 0,
        error: requestError ?? (job?.status === 'failed' ? job.error : null),
        canGenerate: missingTarget && (job === null || job.status === 'done' || job.status === 'failed'),
        generate,
    };
};

export default useSubtitleGeneration;
