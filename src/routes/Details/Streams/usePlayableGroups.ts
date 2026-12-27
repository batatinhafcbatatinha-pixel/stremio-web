// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useMemo, useState } from 'react';
import useStreamingServer from 'stremio/common/useStreamingServer';
import type { StreamGroup } from './useStreamsByAddon';

const { analyzeAll, detectCapabilities, runtimeMs } = require('stremio/common/sourceIntelligence');
const { playableOnly } = require('stremio/common/sourceIntelligence/playable');
const { countSeeders, withLiveSeeders } = require('stremio/common/sourceIntelligence/liveSeeders');
const { audioLanguages } = require('stremio/common/sourceIntelligence/audioLanguages');
const { originalLanguage } = require('stremio/common/sourceIntelligence/originalLanguage');
const { serverTranscodes } = require('stremio/common/sourceIntelligence/serverProfile');
const { companionServiceUrl } = require('stremio/routes/Player/companionService');

type Facts = { seeders: number | null, languages?: string[] };
type Item = { stream: Stream, index: number, facts: Facts, issues: string[], audio: string[] };

type PlayableGroups = {
    groups: StreamGroup[],
    total: number,
    // What is known of each source listed (Source Intelligence).
    items: Map<Stream, Item>,
};

// The addons' sources without those that would only end in an error: a format
// this device and its server do not play, too few seeders right now.
const usePlayableGroups = (groups: StreamGroup[], preferredLanguages: string[], runtime?: string | null, titleId?: string): PlayableGroups => {
    const streamingServer = useStreamingServer();
    const transcodes: boolean = serverTranscodes(streamingServer);
    const serviceUrl: string | null = companionServiceUrl(streamingServer?.selected?.transportUrl);
    const [counted, setCounted] = useState<Record<string, number>>({});

    useEffect(() => {
        const hashes = groups.flatMap(({ streams }) => streams.map(({ infoHash }) => infoHash)).filter((hash) => typeof hash === 'string');
        if (hashes.length === 0 || serviceUrl === null) return undefined;
        let cancelled = false;
        countSeeders(serviceUrl, hashes).then((seeders: Record<string, number>) => {
            if (!cancelled) setCounted(seeders);
        });
        return () => {
            cancelled = true;
        };
    }, [groups, serviceUrl]);

    // A release that names no language is heard in the title's own.
    const [original, setOriginal] = useState<string | null>(null);
    useEffect(() => {
        let cancelled = false;
        setOriginal(null);
        originalLanguage(titleId).then((language: string | null) => {
            if (!cancelled) setOriginal(language);
        });
        return () => {
            cancelled = true;
        };
    }, [titleId]);

    const analyzed: Item[] = useMemo(() => (
        analyzeAll(groups.flatMap(({ streams }) => streams), detectCapabilities(), preferredLanguages, { runtimeMs: runtimeMs(runtime) })
    ), [groups, preferredLanguages, runtime]);

    return useMemo(() => {
        const listed: Item[] = playableOnly(withLiveSeeders(analyzed, counted), { transcodes, counted, runtimeMs: runtimeMs(runtime) });
        const items = new Map(listed.map((item) => [item.stream, { ...item, audio: audioLanguages(item.stream, original) }]));
        return {
            groups: groups
                .map((group) => ({ ...group, streams: group.streams.filter((stream) => items.has(stream)) }))
                .filter(({ streams }) => streams.length > 0),
            total: listed.length,
            items,
        };
    }, [groups, analyzed, counted, transcodes, runtime, original]);
};

export type { Item };
export default usePlayableGroups;
