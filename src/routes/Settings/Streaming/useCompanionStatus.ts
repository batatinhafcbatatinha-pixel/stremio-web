// Copyright (C) 2017-2026 Smart code 203358507

// Whether the local companion service (stremio-subgen) answers. The fork runs
// with the official streaming server; only the extras that need this service
// (AI subtitles, skip detection, sprite sheets, small thumbnails, watch party)
// switch off without it.

import { useEffect, useState } from 'react';

const { companionServiceUrl } = require('stremio/routes/Player/companionService');

type Status = { state: 'checking' } | { state: 'off' } | { state: 'on', version: string | null };

const TIMEOUT_MS = 3000;

const useCompanionStatus = (streamingServerUrl: string | null): Status => {
    const [status, setStatus] = useState<Status>({ state: 'checking' });
    useEffect(() => {
        const serviceUrl = companionServiceUrl(streamingServerUrl) as string | null;
        if (serviceUrl === null) {
            setStatus({ state: 'off' });
            return undefined;
        }
        setStatus({ state: 'checking' });
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = setTimeout(() => controller?.abort(), TIMEOUT_MS);
        fetch(`${serviceUrl}/health`, { signal: controller?.signal })
            .then((response) => response.ok ? response.json() : Promise.reject())
            .then((health) => setStatus({ state: 'on', version: typeof health?.version === 'string' ? health.version : null }))
            .catch(() => setStatus({ state: 'off' }))
            .finally(() => clearTimeout(timer));
        return () => {
            clearTimeout(timer);
            controller?.abort();
        };
    }, [streamingServerUrl]);
    return status;
};

export default useCompanionStatus;
