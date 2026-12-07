// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useMemo, useState } from 'react';
import { loadCast, type CastMember } from './cast';
import { loadDubbing, withDubbing } from './dubbing';
import { namedInScene, parseCues, type Cue } from './scene';

export type { CastMember } from './cast';
export { parseCues, namedInScene, nameWords } from './scene';

// Animation: the X-Ray shows who voices each character, the Brazilian dub too.
export const isAnimation = (genres: unknown) => Array.isArray(genres) && genres.some((genre) => /^(animation|anima[cç][aã]o)$/i.test(String(genre)));

export type Xray = {
    scene: CastMember[], // named in the last minutes of dialogue
    cast: CastMember[], // the rest, in billing order
    voices: boolean, // animation: actors are voices
};

const MAX_SUBTITLE = 2 * 1024 * 1024;
const subtitleCache = new Map<string, Promise<Cue[]>>();

const loadCues = (url: string) => {
    const cached = subtitleCache.get(url);
    if (cached) return cached;
    const request = fetch(url)
        .then((response) => response.ok ? response.text() : '')
        .then((text) => text.length > MAX_SUBTITLE ? [] : parseCues(text))
        .catch(() => [] as Cue[]);
    subtitleCache.set(url, request);
    if (subtitleCache.size > 8) subtitleCache.delete(subtitleCache.keys().next().value as string);
    return request;
};

type Meta = { type?: string, id?: string, name?: string, genres?: string[], links?: { name: string, category: string }[] } | null;

// Only runs while `active` (the pause screen is up): nothing is fetched
// for people who never pause.
export const useXray = (active: boolean, meta: Meta, videoId: string | null, subtitlesUrl: string | null, timeMs: number | null): Xray | null => {
    const [cast, setCast] = useState<CastMember[] | null>(null);
    const [cues, setCues] = useState<Cue[]>([]);
    const imdbId = meta?.id ?? '';
    const type = meta?.type ?? '';
    const billing = useMemo(() => (meta?.links ?? []).filter((link) => link.category === 'Cast').map((link) => link.name), [meta]);
    // The core keeps the genres in the links (category "Genres").
    const animation = isAnimation(meta?.genres ?? (meta?.links ?? []).filter((link) => link.category === 'Genres').map((link) => link.name));
    const name = meta?.name ?? '';

    useEffect(() => {
        setCast(null);
    }, [imdbId, videoId]);

    useEffect(() => {
        if (!active || cast !== null || (type !== 'series' && type !== 'movie')) return undefined;
        let cancelled = false;
        const castRequest = loadCast(type, imdbId, videoId, billing).catch(() => [] as CastMember[]);
        const dubRequest = animation ? loadDubbing(imdbId, name, type).catch(() => []) : Promise.resolve([]);
        Promise.all([castRequest, dubRequest]).then(([loaded, roles]) => {
            if (!cancelled) setCast(roles.length > 0 ? withDubbing(loaded, roles) : loaded);
        });
        return () => {
            cancelled = true;
        };
    }, [active, cast, type, imdbId, videoId, billing, animation, name]);

    useEffect(() => {
        if (!active || !subtitlesUrl) {
            if (!subtitlesUrl) setCues([]);
            return undefined;
        }
        let cancelled = false;
        loadCues(subtitlesUrl).then((loaded) => !cancelled && setCues(loaded));
        return () => {
            cancelled = true;
        };
    }, [active, subtitlesUrl]);

    return useMemo(() => {
        if (cast === null || cast.length === 0) return null;
        const time = timeMs !== null ? timeMs / 1000 : null;
        const named = time !== null ? namedInScene(cues, time, cast.map((member) => member.character)) : [];
        const scene = named.map((index) => cast[index]);
        return { scene, cast: cast.filter((_, index) => !named.includes(index)), voices: animation };
    }, [cast, cues, timeMs, animation]);
};
