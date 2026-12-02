// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { companionServiceUrl } = require('../companionService');
const { streamMediaUrl } = require('../streamMediaUrl');
const { parseEpisodeId, mergeSegments, localMarks, saveLocalMark, fromSkipDb, skipDbUrl } = require('./skipSegments');

const POLL_MS = 15000;
const MAX_POLLS = 40;

const fetchJson = async (url, options) => {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
};

// Segments for the playing episode. Asks the companion to detect them by
// audio fingerprint when no source knows the intro yet.
const useSkipSegments = ({ episodeId, duration, stream, streamingServerUrl }) => {
    const episode = React.useMemo(() => parseEpisodeId(episodeId), [episodeId]);
    const companionUrl = React.useMemo(() => companionServiceUrl(streamingServerUrl), [streamingServerUrl]);
    const mediaUrl = React.useMemo(() => streamMediaUrl(stream, streamingServerUrl), [stream, streamingServerUrl]);
    const [remote, setRemote] = React.useState([]);
    const [marks, setMarks] = React.useState([]);
    const [detection, setDetection] = React.useState('none');
    const [companionAvailable, setCompanionAvailable] = React.useState(false);
    const durationKnown = Number.isFinite(duration) && duration > 0;

    React.useEffect(() => {
        setMarks(episode ? localMarks(episodeId) : []);
    }, [episodeId]);

    React.useEffect(() => {
        setRemote([]);
        setDetection('none');
        setCompanionAvailable(false);
        if (!episode || !durationKnown) return undefined;
        let cancelled = false;
        let timer = null;
        let polls = 0;
        let detectRequested = false;

        const fromCompanion = async () => {
            const data = await fetchJson(`${companionUrl}/segments/${episodeId}?duration=${Math.round(duration)}`);
            if (cancelled) return;
            setCompanionAvailable(true);
            setRemote(Array.isArray(data.segments) ? data.segments : []);
            setDetection(data.detection);
            const hasIntro = (data.segments || []).some((segment) => segment.type === 'intro');
            const busy = data.detection === 'queued' || data.detection === 'running';
            if (!hasIntro && !busy && !detectRequested && mediaUrl !== null) {
                detectRequested = true;
                await fetchJson(`${companionUrl}/segments/${episodeId}/detect`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: mediaUrl, duration: Math.round(duration) }),
                }).catch(() => null);
                setDetection('queued');
                schedule();
            } else if (busy) {
                schedule();
            }
        };
        const schedule = () => {
            if (cancelled || polls++ >= MAX_POLLS) return;
            timer = setTimeout(() => fromCompanion().catch(() => null), POLL_MS);
        };

        (async () => {
            if (companionUrl !== null) {
                try {
                    await fromCompanion();
                    return;
                } catch {
                    // companion not running
                }
            }
            try {
                const data = await fetchJson(skipDbUrl(episode, duration));
                if (!cancelled) setRemote(fromSkipDb(data));
            } catch {
                // no data
            }
        })();

        return () => {
            cancelled = true;
            if (timer !== null) clearTimeout(timer);
        };
    // Duration only matters once (TheIntroDB adjusts times to the release length).
    }, [episodeId, durationKnown, companionUrl, mediaUrl]);

    const mark = React.useCallback((type, start, end) => {
        if (!episode) return;
        saveLocalMark(episodeId, type, start, end);
        setMarks(localMarks(episodeId));
        if (companionAvailable) {
            fetch(`${companionUrl}/segments/${episodeId}/mark`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type, start: start === null ? null : Math.round(start), end: end === null ? null : Math.round(end) }),
            }).catch(() => null);
        }
    }, [episode, episodeId, companionAvailable, companionUrl]);

    const segments = React.useMemo(() => mergeSegments(marks, remote), [marks, remote]);

    return { available: episode !== null, segments, detection, mark };
};

module.exports = useSkipSegments;
