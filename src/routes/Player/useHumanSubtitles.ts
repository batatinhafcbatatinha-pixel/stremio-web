// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useMemo, useRef } from 'react';

const { companionServiceUrl } = require('./companionService');
const { humanTrackId } = require('./subtitleLanguage');

// Subtitles made by people (English and Portuguese) from the local service
// (stremio-subgen /human): already "installed", nothing for the user to add.
// The ones made for this exact file (OpenSubtitles hash, from the streaming
// server) come first; then the closest release name. Sources: OpenSubtitles,
// SubDL, SubSource, Addic7ed, YIFY, TVsubtitles, Subtitulamos (no AI).

type VideoParams = { hash: string | null, size: number | null, filename: string | null } | null;

type HumanSubtitle = { id: string, url: string, lang: string, label: string, source: string, release: string, exact: boolean };

type Args = {
    stremioId: string | null,
    streamingServerUrl: string | null,
    videoParams: VideoParams,
    addExtraSubtitlesTracks: (tracks: any[]) => void,
};

// Without the file's hash (a direct link), ask anyway after a while.
const HASH_WAIT_MS = 6000;

const useHumanSubtitles = ({ stremioId, streamingServerUrl, videoParams, addExtraSubtitlesTracks }: Args) => {
    const serviceUrl = useMemo(() => companionServiceUrl(streamingServerUrl), [streamingServerUrl]);
    const askedRef = useRef<string | null>(null);
    const hash = videoParams?.hash ?? null;
    const size = videoParams?.size ?? null;
    const filename = videoParams?.filename ?? null;

    useEffect(() => {
        if (serviceUrl === null || typeof stremioId !== 'string' || !stremioId.startsWith('tt')) return undefined;
        let cancelled = false;
        const ask = async () => {
            const key = `${stremioId}|${hash ?? ''}`;
            if (askedRef.current === key) return;
            askedRef.current = key;
            const query = new URLSearchParams({ id: stremioId });
            if (hash) query.set('hash', hash);
            if (size) query.set('size', String(size));
            if (filename) query.set('filename', filename);
            try {
                const response = await fetch(`${serviceUrl}/human/list?${query}`);
                if (!response.ok || cancelled) return;
                const { subtitles } = await response.json() as { subtitles: HumanSubtitle[] };
                if (cancelled || !Array.isArray(subtitles) || subtitles.length === 0) return;
                addExtraSubtitlesTracks(subtitles.map((subtitle) => ({
                    id: humanTrackId(subtitle.id, subtitle.exact),
                    lang: subtitle.lang,
                    label: `${subtitle.label}${subtitle.exact ? ' · feita para este arquivo' : ''}`,
                    origin: 'Legendas (feitas por pessoas)',
                    url: subtitle.url,
                    embedded: false,
                })));
            } catch {
                askedRef.current = null; // service unreachable: try again on the next change
            }
        };
        if (hash !== null) {
            ask();
            return () => { cancelled = true; };
        }
        const timer = setTimeout(ask, HASH_WAIT_MS);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [serviceUrl, stremioId, hash, size, filename, addExtraSubtitlesTracks]);
};

export default useHumanSubtitles;
