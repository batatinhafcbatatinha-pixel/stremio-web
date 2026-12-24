// Copyright (C) 2017-2026 Smart code 203358507

// Previews from sprite sheets the local companion service makes once for the
// whole video (stremio-subgen /sprites): no request per frame, so they show at
// once even on slow sources. Used when the sheets cover the whole video.

import { useEffect, useMemo, useRef, useState } from 'react';
import { STRIP_OFFSETS } from './stripOffsets';

const { parseSpriteVtt, cueAt } = require('./spriteVtt') as {
    parseSpriteVtt: (text: string) => Cue[],
    cueAt: (cues: Cue[], t: number) => Cue | null,
};
const { companionServiceUrl } = require('stremio/routes/Player/companionService');
const { streamMediaUrl } = require('stremio/routes/Player/streamMediaUrl');

type Cue = { start: number, end: number, sheet: string, x: number, y: number, w: number, h: number };
type Preview = { src: string | null, time: number, exact: boolean };
type Args = {
    stream: any,
    streamingServerUrl: string | null,
    time: number | null,
    duration?: number | null,
    enabled: boolean,
    stripStep?: number | null,
};

const POLL_MS = 6000;

const useSpritePreview = ({ stream, streamingServerUrl, time, duration = null, enabled, stripStep = null }: Args) => {
    const serviceUrl = useMemo(() => companionServiceUrl(streamingServerUrl) as string | null, [streamingServerUrl]);
    const mediaUrl = useMemo(() => streamMediaUrl(stream, streamingServerUrl) as string | null, [stream, streamingServerUrl]);
    const [cues, setCues] = useState<Cue[]>([]);
    const [complete, setComplete] = useState(false);
    const [version, setVersion] = useState(0);
    const baseRef = useRef<string | null>(null);
    const sheetsRef = useRef(new Map<string, HTMLImageElement>());
    const cropsRef = useRef(new Map<string, string>());

    // Ask for the sheets once per video, then follow the job until it is done.
    // The player counts in milliseconds; the service and the index in seconds.
    const validDuration = typeof duration === 'number' && Number.isFinite(duration) && duration > 0 ? Math.round(duration / 1000) : null;
    useEffect(() => {
        setCues([]);
        setComplete(false);
        baseRef.current = null;
        sheetsRef.current = new Map();
        cropsRef.current = new Map();
        if (!enabled || serviceUrl === null || mediaUrl === null || validDuration === null) return undefined;
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | null = null;
        const key = `url:${mediaUrl.split('?')[0]}`;
        const refresh = async () => {
            try {
                const started = await fetch(`${serviceUrl}/sprites`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ mediaUrl, key, duration: validDuration }),
                }).then((response) => response.ok ? response.json() : null);
                if (cancelled || started === null) return;
                const base = `${serviceUrl}/sprites/${started.id}/`;
                baseRef.current = base;
                const text = await fetch(`${base}sprites.vtt`, { cache: 'no-store' }).then((response) => response.ok ? response.text() : '');
                if (cancelled) return;
                setCues(parseSpriteVtt(text));
                const done = started.status === 'done';
                setComplete(done);
                if (!done && started.status === 'running') timer = setTimeout(refresh, POLL_MS);
            } catch {
                // service not running: the other preview sources are used
            }
        };
        refresh();
        return () => {
            cancelled = true;
            if (timer !== null) clearTimeout(timer);
        };
    }, [enabled, serviceUrl, mediaUrl, validDuration]);

    const crop = (cue: Cue): string | null => {
        const id = `${cue.sheet}#${cue.x},${cue.y}`;
        const cached = cropsRef.current.get(id);
        if (cached !== undefined) return cached;
        const base = baseRef.current;
        if (base === null) return null;
        let sheet = sheetsRef.current.get(cue.sheet);
        if (sheet === undefined) {
            sheet = new Image();
            sheet.crossOrigin = 'anonymous';
            sheet.onload = () => setVersion((value) => value + 1);
            // The sheet changes while it is made; the job number keeps it fresh.
            sheet.src = `${base}${cue.sheet}${complete ? '' : `?v=${cues.length}`}`;
            sheetsRef.current.set(cue.sheet, sheet);
        }
        if (!sheet.complete || sheet.naturalWidth === 0) return null;
        const canvas = document.createElement('canvas');
        canvas.width = cue.w;
        canvas.height = cue.h;
        const context = canvas.getContext('2d');
        if (context === null) return null;
        try {
            context.drawImage(sheet, cue.x, cue.y, cue.w, cue.h, 0, 0, cue.w, cue.h);
            const url = canvas.toDataURL('image/jpeg', 0.85);
            cropsRef.current.set(id, url);
            return url;
        } catch {
            return null;
        }
    };

    const frameFor = (t: number): Preview => {
        const cue = cueAt(cues, t / 1000);
        const src = cue !== null ? crop(cue) : null;
        return { src, time: t, exact: src !== null };
    };

    const available = enabled && complete && cues.length > 0;
    const preview = useMemo<Preview | null>(() => available && time !== null ? frameFor(time) : null, [available, time, cues, version]);
    const strip = useMemo<(Preview | null)[] | null>(() => {
        if (!available || time === null || stripStep === null || !(stripStep > 0)) return null;
        return STRIP_OFFSETS.map((offset) => time + offset * stripStep).map((t) => {
            if (t < 0 || validDuration !== null && t >= validDuration * 1000) return null;
            return frameFor(t);
        });
    }, [available, time, cues, version, stripStep, validDuration]);

    // The moment the picture for `t` shows: the service takes each a second
    // into its stretch, or halfway through a shorter one.
    const momentAt = (t: number): number | null => {
        const cue = cueAt(cues, t / 1000);
        return cue !== null && crop(cue) !== null ? (cue.start + Math.min(1, (cue.end - cue.start) / 2)) * 1000 : null;
    };

    return { available, preview, strip, momentAt };
};

export default useSpritePreview;
