const { useEffect, useRef } = require('react');
const { streamMediaUrl } = require('./streamMediaUrl');
const { sampleSpeech } = require('./subtitleSync/audioReference');
const { companionSpeech } = require('./subtitleSync/companionSpeech');
const { evaluate, evaluateBeside } = require('./subtitleSync/auto');
const { findAnchor } = require('./subtitleSync/anchor');
const { parseSubtitles } = require('./subtitleSync/cues');

const { trackLanguage, preferredLanguage } = require('./subtitleMenu');

const language = (track) => trackLanguage(track);
// Shown per language at most, best timing first; more is noise in the menu.
const MAX_PER_LANGUAGE = 6;
// Addons may return hundreds of releases: bound the work per language.
const MAX_ATTEMPTS = 16;
// Subtitles compared to find a first one sure of its place (anchor.js).
const ANCHOR_TEXTS = 6;
// Speech sampling that failed (torrent still starting) is tried again.
const SAMPLE_RETRIES = 3;
const SAMPLE_RETRY_MS = 30000;
// Lining subtitles up needs the speech of the video, which a torrent can take
// minutes to give (12 stretches spread over the file). Meanwhile, or when it
// never comes, the addon's own subtitles are shown as they are, at once,
// marked as not checked; the lined-up ones join them as they are ready.
const FALLBACK_MS = 0;
const FALLBACK_PER_LANGUAGE = 3;
const UNVERIFIED_PREFIX = 'UNVERIFIED_';

const readText = async (track, signal) => {
    if (typeof track.content === 'string') return track.content;
    for (const url of [track.url, track.fallbackUrl]) {
        if (!url || signal.aborted) continue;
        try {
            const timeout = typeof AbortSignal !== 'undefined' && AbortSignal.any && AbortSignal.timeout;
            const requestSignal = timeout ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : signal;
            const response = await fetch(url, { signal: requestSignal });
            if (response.ok) return await response.text();
        } catch {
            // A failed mirror should not exclude the remaining candidates.
        }
    }
    return '';
};

// One sampler per playback. Every candidate is lined up against the speech
// of the video and only those that fit are shown, already moved into place:
// nobody has to touch the delay. Live streams cannot be sampled and keep
// one unverified subtitle per language.
const useAutoSubtitles = ({ stream, serverUrl, companionUrl, duration, primary, secondary, requestedLanguage, deferAudio, positionMs, tracks, streamTracks, addTracks, active, unverifiedLabel = 'unverified'}) => {
    const mediaUrl = streamMediaUrl(stream, serverUrl);
    const seconds = Number.isFinite(duration) && duration > 0 ? Math.round(duration / 1000) : 0;
    const durationRef = useRef(duration);
    durationRef.current = duration;
    const add = useRef(addTracks);
    add.current = addTracks;
    const playback = useRef({});
    playback.current = { requestedLanguage, deferAudio, positionMs };
    const torrent = Boolean(stream?.infoHash);
    const queue = useRef(() => undefined);
    useEffect(() => {
        if (!active) return undefined;
        const controller = typeof AbortController === 'function' ? new AbortController() :
            { signal: { aborted: false }, abort() { this.signal.aborted = true; } };
        const { signal } = controller;
        const live = seconds < 90;
        const seen = new Set();
        const contents = new Set();
        const shown = new Map(); // language -> subtitles published
        const attempts = new Map();
        const pending = [];
        const candidates = [];
        let selected = null;
        const unverified = new Map(); // language -> unverified subtitles published
        let fallbackOpen = false;
        let timer;
        let sample;
        let sampleTries = 0;
        let anchor = null;
        let running = false;
        const blobs = [];

        const schedule = (ms) => {
            if (!timer && !signal.aborted) timer = setTimeout(run, ms);
        };

        const priority = (track) => String(track.id).startsWith('HUMAN_EXACT_') ? 2 :
            String(track.id).startsWith('HUMAN_') ? 1 : 0;

        // The addon's order (best match first), people-made ones ahead, for
        // each language that has nothing lined up yet.
        const showUnverified = () => {
            if (!fallbackOpen || signal.aborted) return;
            const output = [];
            candidates.slice().sort((a, b) => priority(b.track) - priority(a.track)).forEach((entry) => {
                const { track } = entry;
                const lang = language(track);
                const count = unverified.get(lang) || 0;
                if ((shown.get(lang) || 0) > 0 || count >= FALLBACK_PER_LANGUAGE || entry.shown) return;
                entry.shown = true;
                unverified.set(lang, count + 1);
                output.push({ ...track, id: UNVERIFIED_PREFIX + track.id, label: `${track.label || track.lang} · ${unverifiedLabel}` });
            });
            if (output.length) add.current(output);
        };
        const openFallback = () => {
            fallbackOpen = true;
            showUnverified();
        };
        const canSample = !live && Boolean(mediaUrl && serverUrl);
        const fallbackTimer = live ? null : setTimeout(openFallback, canSample ? FALLBACK_MS : 0);

        const run = async () => {
            if (running || signal.aborted) return;
            timer = null;
            if (!pending.length) return;
            if (torrent && canSample && !sample && playback.current.deferAudio) {
                schedule(750);
                return;
            }
            running = true;
            if (canSample && !sample) {
                sampleTries += 1;
                // Speech found by Subgen on the PC when it runs; else here.
                sample = await companionSpeech({ companionUrl, mediaUrl, durationMs: durationRef.current, positionMs: playback.current.positionMs, signal });
                if (sample === null && !signal.aborted) {
                    sample = await sampleSpeech({ mediaUrl, streamingServerUrl: serverUrl, durationMs: durationRef.current,
                        signal, windowCount: torrent ? 5 : 12, windowMs: 30000 })
                        .then(({ windows, durationMs }) => ({ windows, durationMs }))
                        .catch(() => null);
                }
            }
            if (signal.aborted) return;
            if (!live && !sample) {
                // Keep them for another try; meanwhile they show as they are.
                running = false;
                if (canSample && sampleTries < SAMPLE_RETRIES) schedule(SAMPLE_RETRY_MS);
                else openFallback();
                return;
            }
            pending.sort((a, b) => priority(b) - priority(a));
            const accepted = [];
            const misfits = [];
            const read = [];
            const accept = (track, result) => {
                // Mirrors of one file end up identical once in place.
                const key = `${language(track)}\n${result.content}`;
                if (contents.has(key)) return;
                contents.add(key);
                accepted.push({ track, ...result });
            };
            const checkTrack = async (track) => {
                const lang = language(track);
                if ((shown.get(lang) || 0) >= MAX_PER_LANGUAGE) return;
                if (live) {
                    if (!shown.has(lang)) {
                        shown.set(lang, 1);
                        accepted.push({ track, score: 0 });
                    }
                    return;
                }
                const count = attempts.get(lang) || 0;
                if (!priority(track)) {
                    if (count >= MAX_ATTEMPTS) return;
                    attempts.set(lang, count + 1);
                }
                try {
                    const text = await readText(track, signal);
                    if (signal.aborted) return;
                    if (!text) return;
                    const result = evaluate(text, sample) || (anchor && evaluateBeside(text, anchor, sample.durationMs));
                    if (result) accept(track, result);
                    else misfits.push({ track, text });
                    if (result) read.unshift(text);
                    else read.push(text);
                } catch {
                    // Ignore malformed captions.
                }
                await new Promise((resolve) => setTimeout(resolve, 0));
            };
            const worker = async () => {
                while (pending.length && !signal.aborted) await checkTrack(pending.shift());
            };
            await Promise.all([worker(), worker(), worker()]);
            // Those that did not fit on their own: beside the first one sure of
            // its place, which then also serves the other languages.
            if (misfits.length && !anchor && !signal.aborted) {
                anchor = findAnchor(read.slice(0, ANCHOR_TEXTS).map(parseSubtitles), sample.windows, sample.durationMs);
                for (const { track, text } of anchor ? misfits : []) {
                    const result = evaluateBeside(text, anchor, sample.durationMs);
                    if (result) accept(track, result);
                    await new Promise((resolve) => setTimeout(resolve, 0));
                }
            }
            running = false;
            if (signal.aborted) return;
            const output = [];
            accepted.sort((a, b) => b.score - a.score).forEach(({ track, content }) => {
                const lang = language(track);
                if (content === undefined) {
                    output.push(track);
                    return;
                }
                if ((shown.get(lang) || 0) >= MAX_PER_LANGUAGE) return;
                shown.set(lang, (shown.get(lang) || 0) + 1);
                const url = URL.createObjectURL(new Blob([content], { type: 'text/vtt' }));
                blobs.push(url);
                output.push({ ...track, subGroupOffset: 0, id: 'AUTOSYNC_' + track.id, url, fallbackUrl: null,
                    label: (track.label || track.lang) + ' · sync' });
            });
            if (output.length) add.current(output);
            if (pending.length) schedule(350);
            // Everything checked: languages where nothing fit show a few as they are.
            else if (!live) openFallback();
        };

        queue.current = (batch) => {
            for (const track of batch) {
                const key = track.url || track.id;
                if (seen.has(key)) continue;
                seen.add(key);
                if (selected && language(track) === selected) pending.push(track);
                candidates.push({ track, shown: false });
            }
            const requested = playback.current.requestedLanguage;
            const next = requested === 'off' ? null : requested || [preferredLanguage(primary), preferredLanguage(secondary)]
                .find((key) => key && candidates.some(({ track }) => language(track) === key)) || null;
            if (next !== selected) {
                selected = next;
                pending.length = 0;
                if (selected && !shown.has(selected)) {
                    pending.push(...candidates.map(({ track }) => track).filter((track) => language(track) === selected));
                }
            }
            showUnverified();
            // Without a duration yet (a torrent still starting) this may be a
            // film: the duration restarts the work verified; only a stream that
            // never gets one is treated as live.
            if (pending.length && !running) schedule(seconds ? 350 : 60000);
        };
        return () => {
            clearTimeout(timer);
            clearTimeout(fallbackTimer);
            controller.abort();
            blobs.forEach((url) => URL.revokeObjectURL(url));
            queue.current = () => undefined;
        };
    }, [active, mediaUrl, serverUrl, companionUrl, seconds, unverifiedLabel, primary, secondary, torrent]);

    useEffect(() => {
        if (Array.isArray(streamTracks)) queue.current(streamTracks);
        if (Array.isArray(tracks)) queue.current(tracks);
        queue.current([]);
    }, [active, mediaUrl, serverUrl, companionUrl, seconds, tracks, streamTracks, unverifiedLabel, primary, secondary, requestedLanguage, torrent]);
    return (batch) => queue.current(batch);
};

module.exports = useAutoSubtitles;
module.exports.UNVERIFIED_PREFIX = UNVERIFIED_PREFIX;
