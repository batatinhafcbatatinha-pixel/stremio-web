// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { streamMediaUrl } = require('../streamMediaUrl');
const { companionServiceUrl } = require('../companionService');
const { fetchMediaInfo, readRuntime, decodingSupport } = require('./mediaInfo');

const RUNTIME_INTERVAL = 1000;

// Static info is fetched once per stream (when the panel is first opened);
// runtime values are sampled every second while the panel is open.
const useMediaInfo = ({ stream, streamingServerUrl, active }) => {
    const mediaUrl = React.useMemo(() => streamMediaUrl(stream, streamingServerUrl), [stream, streamingServerUrl]);
    const [info, setInfo] = React.useState(null);
    const [loading, setLoading] = React.useState(false);
    const [runtime, setRuntime] = React.useState(null);
    const [decoding, setDecoding] = React.useState(null);
    const requestedRef = React.useRef(null);

    React.useEffect(() => {
        setInfo(null);
        setDecoding(null);
        setRuntime(null);
        requestedRef.current = null;
    }, [mediaUrl]);

    React.useEffect(() => {
        if (!active || mediaUrl === null || requestedRef.current === mediaUrl) {
            return undefined;
        }
        requestedRef.current = mediaUrl;
        let cancelled = false;
        setLoading(true);
        fetchMediaInfo({ mediaUrl, streamingServerUrl, companionUrl: companionServiceUrl(streamingServerUrl) })
            .then(async (result) => {
                if (cancelled) return;
                setInfo(result);
                const support = result && result.video ? await decodingSupport(result.video) : null;
                if (!cancelled) setDecoding(support);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
            if (requestedRef.current === mediaUrl) requestedRef.current = null;
        };
    }, [active, mediaUrl, streamingServerUrl]);

    React.useEffect(() => {
        if (!active) {
            return undefined;
        }
        let previous = readRuntime(null);
        setRuntime(previous);
        const interval = setInterval(() => {
            previous = readRuntime(previous);
            setRuntime(previous);
        }, RUNTIME_INTERVAL);
        return () => clearInterval(interval);
    }, [active]);

    return { info, loading, runtime, decoding };
};

module.exports = useMediaInfo;
